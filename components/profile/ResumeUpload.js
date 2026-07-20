'use client';

import { useState } from 'react';

export default function ResumeUpload({ username, resume, onUploaded, editMode = false }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function handleChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    const formData = new FormData();
    formData.set('username', username);
    formData.set('file', file);

    setUploading(true);
    try {
      const res = await fetch('/api/upload/resume', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      onUploaded?.(data.profile);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  return (
    <section aria-labelledby="resume-heading" className="ledger-card max-w-full h-fit p-5 m-auto">

      <p className="section-eyebrow xl:text-3xl text-blue-500 w-fit text-bold mb-2">Resume</p>
      <h2 id="resume-heading" className="font-display text-xl font-medium text-ink mb-3">
        CV / Resume
      </h2>

      {resume?.fileUrl ? (
        <a
          href={resume.fileUrl}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 font-body text-sm text-teal underline underline-offset-2"
        >
          {resume.fileName}
        </a>
      ) : (
        <p className="font-body text-sm text-ink/50 mb-2">No resume uploaded.</p>
      )}

      {editMode && (
        <label className="mt-3 inline-block cursor-pointer font-mono text-xs uppercase tracking-wide text-paper bg-ink px-4 py-2">
          {uploading ? 'Uploading…' : resume?.fileUrl ? <p className='w-fit h-fit p-3 border-0 rounded-2xl bg-blue-200'>Replace file</p> : <p className='w-fit h-fit p-3 border-0 rounded-2xl bg-blue-200'>Upload PDF / DOC</p>}
          <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={handleChange} disabled={uploading} />
        </label>
      )}

      {error && <p className="font-mono text-xs text-clay mt-2">{error}</p>}
    </section>
  );
}
