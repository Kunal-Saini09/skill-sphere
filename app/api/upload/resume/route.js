import { NextResponse } from 'next/server';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import dbConnect from '@/lib/dbConnect';
import Profile from '@/models/Profile';

// POST /api/upload/resume
// FormData fields: username, file (PDF/DOC)
// NOTE: this saves to /public/uploads/resumes for demo purposes.
// In production, swap this for S3 / Cloudinary / Vercel Blob and store the
// returned URL instead of writing to the local filesystem.
export async function POST(req) {
  const formData = await req.formData();
  const file = formData.get('file');
  const username = formData.get('username');

  if (!file || !username) {
    return NextResponse.json({ error: 'username and file are required' }, { status: 400 });
  }

  const allowed = ['application/pdf', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
  if (!allowed.includes(file.type)) {
    return NextResponse.json({ error: 'Only PDF or Word documents are allowed' }, { status: 400 });
  }
  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: 'File must be under 5MB' }, { status: 400 });
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const safeName = `${username}-${Date.now()}-${file.name.replace(/\s+/g, '_')}`;
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'resumes');
  const filePath = path.join(uploadsDir, safeName);

  // Ensure directory exists to prevent ENOENT
  await mkdir(uploadsDir, { recursive: true });
  await writeFile(filePath, buffer);
  const fileUrl = `/uploads/resumes/${safeName}`;

  await dbConnect();
  const profile = await Profile.findOneAndUpdate(
    { username: username.toLowerCase() },
    {
      $set: {
        resume: { fileUrl, fileName: file.name, uploadedAt: new Date() }
      }
    },
    { returnDocument: 'after', upsert: true }
  );

  return NextResponse.json({ fileUrl, fileName: file.name, profile });
}
