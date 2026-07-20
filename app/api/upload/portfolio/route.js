import { NextResponse } from 'next/server';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import dbConnect from '@/lib/dbConnect';
import Profile from '@/models/Profile';

// POST /api/upload/portfolio
// FormData fields: username, file (image), title, description, projectUrl, tags (comma separated)
export async function POST(req) {
  const formData = await req.formData();
  const file = formData.get('file');
  const username = formData.get('username');
  const title = formData.get('title') || 'Untitled project';
  const description = formData.get('description') || '';
  const projectUrl = formData.get('projectUrl') || '';
  const tags = (formData.get('tags') || '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  if (!file || !username) {
    return NextResponse.json({ error: 'username and file are required' }, { status: 400 });
  }
  if (!file.type.startsWith('image/')) {
    return NextResponse.json({ error: 'Only image files are allowed' }, { status: 400 });
  }
  if (file.size > 8 * 1024 * 1024) {
    return NextResponse.json({ error: 'Image must be under 8MB' }, { status: 400 });
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const safeName = `${username}-${Date.now()}-${file.name.replace(/\s+/g, '_')}`;
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'portfolio');
  const filePath = path.join(uploadsDir, safeName);

  // Ensure directory exists to prevent ENOENT
  await mkdir(uploadsDir, { recursive: true });
  await writeFile(filePath, buffer);
  const imageUrl = `/uploads/portfolio/${safeName}`;

  await dbConnect();
  const existing = await Profile.findOne({ username: username.toLowerCase() }).lean();
  const nextOrder = existing?.portfolio?.length
    ? Math.max(...existing.portfolio.map((p) => p.order ?? 0)) + 1
    : 0;

  const profile = await Profile.findOneAndUpdate(
    { username: username.toLowerCase() },
    { $push: { portfolio: { title, description, imageUrl, projectUrl, tags, order: nextOrder } } },
    { returnDocument: 'after', upsert: true }
  );

  return NextResponse.json({ imageUrl, profile });
}
