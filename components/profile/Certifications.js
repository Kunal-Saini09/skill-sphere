'use client';

import ReorderControls from './ReorderControls';
import { moveItem, withOrder, tempId } from '@/lib/reorder';

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function toInputDate(d) {
  if (!d) return '';
  return new Date(d).toISOString().slice(0, 10);
}

export default function Certifications({ items = [], editMode, onChange }) {
  const ordered = [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  function update(id, patch) {
    onChange(ordered.map((c) => (c._id === id ? { ...c, ...patch } : c)));
  }

  function remove(id) {
    onChange(withOrder(ordered.filter((c) => c._id !== id)));
  }

  function move(index, direction) {
    onChange(moveItem(ordered, index, direction));
  }

  function add() {
    onChange(
      withOrder([
        ...ordered,
        { _id: tempId(), title: '', issuer: '', issueDate: new Date(), verified: false }
      ])
    );
  }

  if (editMode) {
    return (
      <section aria-labelledby="certifications-heading">
        <p className="section-eyebrow">Certifications</p>
        <h2 id="certifications-heading" className="font-display text-2xl font-medium text-ink mb-6">
          Credentials
        </h2>

        <ul className="space-y-3">
          {ordered.map((cert, index) => (
            <li key={cert._id} className="ledger-card flex gap-3 p-3">
              <ReorderControls
                index={index}
                count={ordered.length}
                onMoveUp={() => move(index, -1)}
                onMoveDown={() => move(index, 1)}
                onRemove={() => remove(cert._id)}
              />
              <div className="flex-1 grid gap-2 sm:grid-cols-2">
                <input
                  value={cert.title}
                  onChange={(e) => update(cert._id, { title: e.target.value })}
                  placeholder="Certification title"
                  className="border border-rule bg-paper px-3 py-2 text-sm font-body"
                />
                <input
                  value={cert.issuer}
                  onChange={(e) => update(cert._id, { issuer: e.target.value })}
                  placeholder="Issuer"
                  className="border border-rule bg-paper px-3 py-2 text-sm font-body"
                />
                <label className="flex flex-col gap-1 font-mono text-[10px] uppercase text-ink/40">
                  Issue date
                  <input
                    type="date"
                    value={toInputDate(cert.issueDate)}
                    onChange={(e) => update(cert._id, { issueDate: e.target.value })}
                    className="border border-rule bg-paper px-3 py-2 text-sm font-body normal-case"
                  />
                </label>
                <label className="flex flex-col gap-1 font-mono text-[10px] uppercase text-ink/40">
                  Expiry date (optional)
                  <input
                    type="date"
                    value={toInputDate(cert.expiryDate)}
                    onChange={(e) => update(cert._id, { expiryDate: e.target.value })}
                    className="border border-rule bg-paper px-3 py-2 text-sm font-body normal-case"
                  />
                </label>
                <input
                  value={cert.credentialUrl || ''}
                  onChange={(e) => update(cert._id, { credentialUrl: e.target.value })}
                  placeholder="Credential URL"
                  className="border border-rule bg-paper px-3 py-2 text-sm font-body sm:col-span-2"
                />
                <label className="flex items-center gap-2 font-mono text-xs text-ink/60 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={!!cert.verified}
                    onChange={(e) => update(cert._id, { verified: e.target.checked })}
                  />
                  Mark as verified
                </label>
              </div>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={add}
          className="mt-4 font-mono text-xs uppercase tracking-wide border border-rule px-4 py-2 hover:bg-parchment"
        >
          + Add certification
        </button>
      </section>
    );
  }

  return (
    <section className='max-w-full h-fit p-5 m-auto ' aria-labelledby="certifications-heading">
      <p className="section-eyebrow xl:text-3xl text-blue-500 w-fit text-bold mb-2">Certifications</p>
      <h2 id="certifications-heading" className="font-display text-2xl font-medium text-ink mb-6">
        Credentials
      </h2>

      {ordered.length === 0 && (
        <p className="font-body text-sm text-ink/50">No certifications added yet.</p>
      )}

      <ul className="space-y-3">
        {ordered.map((cert) => (
          <li key={cert._id} className="ledger-card flex items-center gap-4 p-4">
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-rule bg-parchment flex items-center justify-center">
              {cert.badgeImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cert.badgeImageUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="font-display text-lg text-ink/30">{cert.issuer?.[0]}</span>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-body text-sm font-semibold text-ink truncate">{cert.title}</p>
                {cert.verified && (
                  <span className="font-mono text-[10px] uppercase tracking-wide text-teal border border-teal rounded-full px-2 py-0.5">
                    Verified
                  </span>
                )}
              </div>
              <p className="font-body text-sm text-ink/60 truncate">{cert.issuer}</p>
              <p className="font-mono text-[11px] text-ink/40">
                {formatDate(cert.issueDate)}
                {cert.expiryDate ? ` – ${formatDate(cert.expiryDate)}` : ' – No expiry'}
              </p>
            </div>

            {cert.credentialUrl && (
              <a
                href={cert.credentialUrl}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-[11px] uppercase tracking-wide text-teal underline underline-offset-2 shrink-0"
              >
                View
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
