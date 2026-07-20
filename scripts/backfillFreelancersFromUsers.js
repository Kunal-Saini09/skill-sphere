/**
 * scripts/backfillFreelancersFromUsers.js
 *
 * Goal:
 *  - Ensure every teacher user has a corresponding Freelancer document.
 *  - Remove clearly-empty/mismatched Freelancer documents.
 *  - Enforce rating default = 2.5.
 *
 * Usage:
 *  node scripts/backfillFreelancersFromUsers.js
 */

import 'dotenv/config';
import mongoose from 'mongoose';

import Freelancer from '../models/Freelancer.js';
import User from '../models/User.js';
import Profile from '../models/Profile.js';

const MONGODB_URI = process.env.MONGODB_URI;

function safeTrim(s) {
    return typeof s === 'string' ? s.trim() : '';
}

function isDocEmpty(f) {
    const name = safeTrim(f?.name);
    const bio = safeTrim(f?.bio);
    const title = safeTrim(f?.title);
    const skills = Array.isArray(f?.skills) ? f.skills.filter(Boolean) : [];
    return (!name || name.length === 0) && (!bio || bio.length === 0) && (!title || title.length === 0) && skills.length === 0;
}

async function run() {
    if (!MONGODB_URI) {
        throw new Error('Missing MONGODB_URI env var');
    }

    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Role mapping:
    // Only "student" users are treated as freelancers in this app.
    const teacherUsers = await User.find({ role: 'student' }).lean();
    console.log(`Freelancer-role users found: ${teacherUsers.length}`);



    // We don’t currently have a freelancer->userId link in the Freelancer schema.
    // So we match by name (best-effort) and also use avatarColor/bio if needed.
    const existingFreelancers = await Freelancer.find({}).lean();

    const byName = new Map();
    for (const f of existingFreelancers) {
        if (f?.name) byName.set(String(f.name).toLowerCase(), f);
    }

    let upserted = 0;
    let updatedRating = 0;
    let deletedEmpty = 0;

    // Preload profiles for teachers (if Profile.username matches User.name or some username field).
    // Because schema shows Profile has { username, fullName, ... } but we don’t know linkage.
    // We’ll attempt 2 common matches:
    //  1) Profile.username == User.name (lowercase)
    //  2) Profile.username == email prefix (part before '@') if username wasn't set correctly
    const teacherNames = teacherUsers.map((u) => safeTrim(u.name)).filter(Boolean);

    const emailPrefixes = teacherUsers
        .map((u) => (typeof u.email === 'string' ? u.email.split('@')[0] : ''))
        .map((s) => safeTrim(s))
        .filter(Boolean);

    const profileUsernames = Array.from(
        new Set([...teacherNames.map((n) => n.toLowerCase()), ...emailPrefixes.map((n) => n.toLowerCase())])
    );

    // Also ensure we can attach teacher user email to Freelancer docs
    // (ownership checks for deliverable uploads use Freelancer.email)

    const profiles = await Profile.find({ username: { $in: profileUsernames } });
    const profileByUsername = new Map(
        profiles.map((p) => [String(p.username).toLowerCase(), p])
    );

    // 1) Backfill email into Profile records by matching Profile.username
    //    to the prefix of User.email (part before '@').
    //    This updates Profile.email if the schema has it; otherwise it will be ignored by mongoose.
    //    We'll only set email when it is missing.
    const userByEmailPrefix = new Map(
        teacherUsers
            .map((u) => {
                const emailPrefix = typeof u.email === 'string' ? u.email.split('@')[0] : '';
                const prefix = safeTrim(emailPrefix).toLowerCase();
                return [prefix, u.email];
            })
            .filter(([prefix]) => !!prefix)
    );

    for (const [usernameLower, profileDoc] of profileByUsername.entries()) {
        const emailToSet = userByEmailPrefix.get(usernameLower);
        if (!emailToSet) continue;

        const currentProfileEmail = profileDoc.email;
        if (!currentProfileEmail) {
            profileDoc.email = emailToSet;
            await profileDoc.save();
        }
    }


    for (const u of teacherUsers) {
        const name = safeTrim(u.name);
        if (!name) continue;

        const key = name.toLowerCase();
        const profile = profileByUsername.get(key);


        const existing = byName.get(key);
        const base = {
            name,
            title: profile?.title ? safeTrim(profile.title) : undefined,
            bio: profile?.bio ? safeTrim(profile.bio) : undefined,
            avatarColor: '#1B2430',
            hourlyRate:
                typeof profile?.pricing?.hourlyRate === 'number'
                    ? profile.pricing.hourlyRate
                    : typeof profile?.pricing?.hourlyRate === 'string'
                        ? Number(profile.pricing.hourlyRate)
                        : 25,
            // Keep as string array; derive from profile.skills if available
            skills: Array.isArray(profile?.skills)
                ? profile.skills.map((s) => safeTrim(s?.name)).filter(Boolean)
                : [],
            // Also store level info if available (Profile.skills has { name, level })
            skillLevels: Array.isArray(profile?.skills)
                ? profile.skills
                    .map((s) => ({
                        name: safeTrim(s?.name),
                        level: typeof s?.level === 'number' ? s.level : Number(s?.level ?? 0),
                        category: safeTrim(s?.category) || 'General',
                        order: 0,
                    }))
                    .filter((s) => s.name)
                : [],
        };


        if (!existing) {
            await Freelancer.create({
                ...base,
                email: u.email,
                rating: 2.5,
                role: u.role,
            });
            upserted++;
            continue;
        }



        // Ensure required fields are not empty
        const updates = {};

        // Attach email for ownership enforcement
        if (!existing.email && u.email) {
            updates.email = u.email;
        }

        // Keep role in sync
        if (!existing.role && u.role) {
            updates.role = u.role;
        }

        if (!safeTrim(existing.bio) && base.bio) updates.bio = base.bio;
        if (!safeTrim(existing.title) && base.title) updates.title = base.title;

        if ((!Array.isArray(existing.skills) || existing.skills.length === 0) && Array.isArray(base.skills) && base.skills.length > 0) {
            updates.skills = base.skills;
        }

        if ((!Array.isArray(existing.skillLevels) || existing.skillLevels.length === 0) && Array.isArray(base.skillLevels) && base.skillLevels.length > 0) {
            updates.skillLevels = base.skillLevels;
        }

        if ((!existing.hourlyRate || Number.isNaN(existing.hourlyRate)) && base.hourlyRate) {
            updates.hourlyRate = base.hourlyRate;
        }

        // Enforce rating default = 2.5 if missing/null

        if (typeof existing.rating !== 'number' || Number.isNaN(existing.rating) || existing.rating === null) {
            updates.rating = 2.5;
            updatedRating++;
        }

        if (Object.keys(updates).length > 0) {
            await Freelancer.updateOne({ _id: existing._id }, { $set: updates });
        }
    }

    // Delete clearly-empty freelancer docs that likely cause the “extra empty freelancer” problem.
    // Also delete those that don’t match any teacher by name.
    const teacherNameSet = new Set(teacherNames.map((n) => n.toLowerCase()));

    let scanned = 0;
    for (const f of existingFreelancers) {
        scanned++;
        const fName = safeTrim(f?.name);
        const matchesTeacher = fName ? teacherNameSet.has(fName.toLowerCase()) : false;

        const empty = isDocEmpty(f);
        if (empty || !matchesTeacher) {
            await Freelancer.deleteOne({ _id: f._id });
            deletedEmpty++;
        }
    }

    console.log('Done');
    console.log({
        teacherUsers: teacherUsers.length,
        freelancersExistingBefore: existingFreelancers.length,
        scanned,
        upserted,
        updatedRating,
        deletedEmpty,
    });

    await mongoose.disconnect();
}

run().catch((err) => {
    console.error('backfillFreelancersFromUsers failed:', err);
    process.exit(1);
});

