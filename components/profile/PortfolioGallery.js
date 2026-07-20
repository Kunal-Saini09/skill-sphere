'use client';

import { useState } from 'react';
import ReorderControls from './ReorderControls';
import { moveItem, withOrder } from '@/lib/reorder';

export default function PortfolioGallery({ username, items = [], editMode, onChange, onUploaded }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const ordered = [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const form = e.currentTarget;
    const formData = new FormData(form);
    formData.set('username', username);

    setUploading(true);
    try {
      const res = await fetch('/api/upload/portfolio', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      onUploaded?.(data.profile);
      form.reset();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  function updateItem(id, patch) {
    onChange(ordered.map((item) => (item._id === id ? { ...item, ...patch } : item)));
  }

  function removeItem(id) {
    onChange(withOrder(ordered.filter((item) => item._id !== id)));
  }

  function move(index, direction) {
    onChange(moveItem(ordered, index, direction));
  }

  return (
    <section className='max-w-full h-fit p-5 m-auto ' aria-labelledby="portfolio-heading">
      <p className="section-eyebrow xl:text-3xl text-blue-500 w-fit text-bold mb-2">Portfolio</p>
      <h2 id="portfolio-heading" className="font-display text-2xl font-medium text-ink mb-6">
        Selected Work
      </h2>

      {ordered.length === 0 && !editMode && (
        <p className="font-body text-sm text-ink/50 mb-8">No portfolio pieces added yet.</p>
      )}

      {editMode ? (
        <ul className="space-y-3 mb-8">
          {ordered.map((item, index) => (
            <li key={item._id} className="ledger-card flex gap-3 p-3">
              <ReorderControls
                index={index}
                count={ordered.length}
                onMoveUp={() => move(index, -1)}
                onMoveDown={() => move(index, 1)}
                onRemove={() => removeItem(item._id)}
              />
              <div className="h-16 w-20 shrink-0 overflow-hidden rounded-sm border border-rule bg-parchment">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.imageUrl} alt="" className="h-full w-full object-cover" />
              </div>
              <div className="flex-1 grid gap-2 sm:grid-cols-2">
                <input
                  value={item.title}
                  onChange={(e) => updateItem(item._id, { title: e.target.value })}
                  placeholder="Project title"
                  className="border border-rule bg-paper px-3 py-2 text-sm font-body"
                />
                <input
                  value={item.projectUrl || ''}
                  onChange={(e) => updateItem(item._id, { projectUrl: e.target.value })}
                  placeholder="Live URL"
                  className="border border-rule bg-paper px-3 py-2 text-sm font-body"
                />
                <input
                  value={(item.tags || []).join(', ')}
                  onChange={(e) =>
                    updateItem(item._id, {
                      tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean)
                    })
                  }
                  placeholder="Tags, comma separated"
                  className="border border-rule bg-paper px-3 py-2 text-sm font-body sm:col-span-2"
                />
                <textarea
                  value={item.description || ''}
                  onChange={(e) => updateItem(item._id, { description: e.target.value })}
                  placeholder="Description"
                  rows={2}
                  className="border border-rule bg-paper px-3 py-2 text-sm font-body sm:col-span-2"
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        ordered.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 mb-8">
            {ordered.map((item) => (
              <a
                key={item._id}
                href={item.projectUrl || '#'}
                target={item.projectUrl ? '_blank' : undefined}
                rel="noreferrer"
                className="group block overflow-hidden rounded-sm border border-rule bg-parchment"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-3">
                  <p className="font-body text-sm font-medium text-ink truncate">{item.title}</p>
                  {item.tags?.length > 0 && (
                    <p className="font-mono text-[10px] uppercase tracking-wide text-ink/50 mt-1 truncate">
                      {item.tags.join(' · ')}
                    </p>
                  )}
                </div>
              </a>
            ))}
          </div>
        )
      )}

      {editMode && (
        <form onSubmit={handleSubmit} className="ledger-card p-4 space-y-3">
          <p className="font-mono text-xs uppercase tracking-wide text-ink/50">Add project</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <input name="title" placeholder="Project title" required
              className="border border-rule bg-paper px-3 py-2 text-sm font-body" />
            <input name="projectUrl" placeholder="Live URL (optional)"
              className="border border-rule bg-paper px-3 py-2 text-sm font-body" />
          </div>
          <textarea name="description" placeholder="Short description" rows={2}
            className="w-full border border-rule bg-paper px-3 py-2 text-sm font-body" />
          <input name="tags" placeholder="Tags, comma separated"
            className="w-full border border-rule bg-paper px-3 py-2 text-sm font-body" />
          <input type="file" name="file" accept="image/*" required
            className="w-full text-sm font-body" />
          {error && <p className="font-mono text-xs text-clay">{error}</p>}
          <button
            type="submit"
            disabled={uploading}
            className="bg-teal text-paper font-mono text-xs uppercase tracking-wide px-4 py-2 disabled:opacity-50"
          >
            {uploading ? 'Uploading…' : 'Add to gallery'}
          </button>
          Saves immediately — no need to press Save changes.
        </form>
      )}
    </section>

  );
}
