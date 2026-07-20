import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import dbConnect from "@/lib/dbConnect";
import Profile from "@/models/Profile";
import ProfileView from "@/components/profile/ProfileView";
import SecuritySettings from "./security-settings";
import Link from "next/link";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

async function getOrCreateProfile(session) {
    await dbConnect();
    const username = session.user?.email?.split("@")[0]?.toLowerCase();

    if (!username) {
        return null;
    }

    const profile = await Profile.findOneAndUpdate(
        { username },
        {
            $setOnInsert: {
                username,
                fullName: session.user?.name || username,
                title: "",
                bio: "",
                avatarUrl: "",
                location: "",
                skills: [],
                portfolio: [],
                resume: {},
                certifications: [],
                experience: [],
                availability: [],
                pricing: {},
                verification: {},
            },
        },
        { returnDocument: 'after', upsert: true }
    ).lean();

    if (!profile) return null;
    return JSON.parse(JSON.stringify(profile));
}

export default async function ProfilePage({ params }) {
    const session = await getServerSession(authOptions);

    if (!session) {
        redirect("/login");
    }

    const profile = await getOrCreateProfile(session);
    if (!profile) notFound();

    return (
        <div className="bg-white text-black max-w-screen min-h-screen" >
            <ProfileView initialProfile={profile} />
            <hr />

            <Link href="/freelancer/profile/security-settings" className="w-fit h-fit m-auto p-5 flex justify-center items-center my-10 rounded-xl bg-linear-to-r from-blue-600 via-blue-400 to-blue-200 hover:bg-blue-400 shadow-[0_20px_50px_rgba(0,0,0,0.25),inset_0_2px_2px_rgba(255,255,255,0.8)]
                    hover:text-white border border-white/60
                    transition-all duration-300
                    hover:-translate-y-1
                    hover:shadow-[0_30px_60px_rgba(0,0,0,0.3),inset_0_2px_2px_rgba(255,255,255,0.9)]">Security settings</Link>

        </div>
    );
}