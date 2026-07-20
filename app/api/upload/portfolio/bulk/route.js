import { NextResponse } from 'next/server';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import dbConnect from '@/lib/dbConnect';
import Profile from '@/models/Profile';

// POST /api/upload/portfolio/bulk
// FormData fields:
// - username (string)
// - files (multiple images, input name should be "files")
// - title (string array items, aligned by index)
// - description (string array)
// - projectUrl (string array)
// - tags (string array, comma separated per item)
//
// Example (frontend should submit arrays):
// formData.set('username', 'john');
// formData.append('files', file1);
// formData.append('files', file2);
// formData.append('title', 'A'); // repeats => getAll('title')
// ... etc
export async function POST(req) {
    const formData = await req.formData();

    const username = formData.get('username');
    const files = formData.getAll('files');

    const titles = formData.getAll('title');
    const descriptions = formData.getAll('description');
    const projectUrls = formData.getAll('projectUrl');
    const tagsList = formData.getAll('tags');

    if (!username) {
        return NextResponse.json({ error: 'username is required' }, { status: 400 });
    }

    if (!files || files.length === 0) {
        return NextResponse.json({ error: 'At least one image file is required' }, { status: 400 });
    }

    // Filter out rows where no title was provided (common when a user adds/removes rows).
    // Also align titles/descriptions/projectUrl/tags with the files array by index.
    // The frontend ensures required file inputs, but this makes the API safer.
    const portfolioItems = [];
    const maxSizeBytes = 8 * 1024 * 1024;

    const count = Math.min(files.length, titles.length);
    if (count === 0) {
        return NextResponse.json({ error: 'No complete portfolio items found' }, { status: 400 });
    }

    for (let i = 0; i < count; i++) {
        const file = files[i];
        const title = titles[i] || 'Untitled project';
        const description = descriptions[i] || '';
        const projectUrl = projectUrls[i] || '';

        const tags = (tagsList[i] || '')
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);

        if (!file) {
            return NextResponse.json({ error: `Missing file at index ${i}` }, { status: 400 });
        }


        if (!file.type?.startsWith('image/')) {
            return NextResponse.json({ error: 'Only image files are allowed' }, { status: 400 });
        }

        if (file.size > maxSizeBytes) {
            return NextResponse.json({ error: 'Image must be under 8MB' }, { status: 400 });
        }

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        const safeName = `${username.toLowerCase()}-${Date.now()}-${file.name.replace(/\s+/g, '_')}-${i}`;

        const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'portfolio');
        const filePath = path.join(uploadsDir, safeName);

        // Ensure directory exists to prevent ENOENT
        await mkdir(uploadsDir, { recursive: true });
        await writeFile(filePath, buffer);
        const imageUrl = `/uploads/portfolio/${safeName}`;

        portfolioItems.push({
            title,
            description,
            imageUrl,
            projectUrl,
            tags,
        });
    }

    await dbConnect();

    const profile = await Profile.findOneAndUpdate(
        { username: username.toLowerCase() },
        { $push: { portfolio: { $each: portfolioItems } } },
        { returnDocument: 'after', upsert: true }
    );

    return NextResponse.json({ profile });
}


