'use client';

import ReorderControls from './ReorderControls';
import { moveItem, withOrder, tempId } from '@/lib/reorder';

function formatDate(d) {
  if (!d) return 'Present';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function toInputDate(d) {
  if (!d) return '';
  return new Date(d).toISOString().slice(0, 10);
}

export default function ExperienceTimeline({ items = [], editMode, onChange }) {
  const ordered = [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  function update(id, patch) {
    onChange(ordered.map((job) => (job._id === id ? { ...job, ...patch } : job)));
  }

  function remove(id) {
    onChange(withOrder(ordered.filter((job) => job._id !== id)));
  }

  function move(index, direction) {
    onChange(moveItem(ordered, index, direction));
  }

  function add() {
    onChange(
      withOrder([
        ...ordered,
        { _id: tempId(), role: '', company: '', startDate: new Date(), isCurrent: true, skillsUsed: [] }
      ])
    );
  }

  if (editMode) {
    return (
      <section aria-labelledby="experience-heading">
        <p className="section-eyebrow">Work History</p>
        <h2 id="experience-heading" className="font-display text-2xl font-medium text-ink mb-2">
          Experience Timeline
        </h2>
        <p className="font-mono text-[11px] text-ink/40 mb-6">
          Use ↑ / ↓ to set the order this timeline displays in — most recent role first is typical.
        </p>

        <ul className="space-y-3">
          {ordered.map((job, index) => (
            <li key={job._id} className="ledger-card flex gap-3 p-3">
              <ReorderControls
                index={index}
                count={ordered.length}
                onMoveUp={() => move(index, -1)}
                onMoveDown={() => move(index, 1)}
                onRemove={() => remove(job._id)}
              />
              <div className="flex-1 grid gap-2 sm:grid-cols-2">
                <input
                  value={job.role}
                  onChange={(e) => update(job._id, { role: e.target.value })}
                  placeholder="Role"
                  className="border border-rule bg-paper px-3 py-2 text-sm font-body"
                />
                <input
                  value={job.company}
                  onChange={(e) => update(job._id, { company: e.target.value })}
                  placeholder="Company"
                  className="border border-rule bg-paper px-3 py-2 text-sm font-body"
                />
                <label className="flex flex-col gap-1 font-mono text-[10px] uppercase text-ink/40">
                  Start date
                  <input
                    type="date"
                    value={toInputDate(job.startDate)}
                    onChange={(e) => update(job._id, { startDate: e.target.value })}
                    className="border border-rule bg-paper px-3 py-2 text-sm font-body normal-case"
                  />
                </label>
                <div className="flex flex-col gap-1">
                  <label className="flex flex-col gap-1 font-mono text-[10px] uppercase text-ink/40">
                    End date
                    <input
                      type="date"
                      value={toInputDate(job.endDate)}
                      disabled={job.isCurrent}
                      onChange={(e) => update(job._id, { endDate: e.target.value })}
                      className="border border-rule bg-paper px-3 py-2 text-sm font-body normal-case disabled:opacity-40"
                    />
                  </label>
                  <label className="flex items-center gap-2 font-mono text-[11px] text-ink/60">
                    <input
                      type="checkbox"
                      checked={!!job.isCurrent}
                      onChange={(e) => update(job._id, { isCurrent: e.target.checked, endDate: e.target.checked ? null : job.endDate })}
                    />
                    Current role
                  </label>
                </div>
                <textarea
                  value={job.description || ''}
                  onChange={(e) => update(job._id, { description: e.target.value })}
                  placeholder="What did you do here?"
                  rows={2}
                  className="border border-rule bg-paper px-3 py-2 text-sm font-body sm:col-span-2"
                />
                <input
                  value={(job.skillsUsed || []).join(', ')}
                  onChange={(e) =>
                    update(job._id, {
                      skillsUsed: e.target.value.split(',').map((t) => t.trim()).filter(Boolean)
                    })
                  }
                  placeholder="Skills used, comma separated"
                  className="border border-rule bg-paper px-3 py-2 text-sm font-body sm:col-span-2"
                />
              </div>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={add}
          className="mt-4 font-mono text-xs uppercase tracking-wide border border-rule px-4 py-2 hover:bg-parchment"
        >
          + Add role
        </button>
      </section>
    );
  }

  return (
    <section className='max-w-full h-fit p-5 m-auto ' aria-labelledby="experience-heading">
      <p className="section-eyebrow xl:text-3xl text-blue-500 w-fit text-bold mb-2">Work History</p>
      <h2 id="experience-heading" className="font-display text-2xl font-medium text-ink mb-6">
        Experience Timeline
      </h2>

      {ordered.length === 0 && (
        <p className="font-body text-sm text-ink/50">No experience added yet.</p>
      )}

      <ul className="relative pl-6 space-y-8">
        {ordered.map((job) => (
          <li key={job._id} className="relative ">
            <span className="absolute -left-[29px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-paper border-2 border-teal">
              <span className="h-1.5 w-1.5 rounded-full bg-teal" />
            </span>

            <div className="flex items-baseline justify-between gap-4 flex-wrap">
              <h3 className="font-body text-base font-semibold text-ink">
                {job.role} <span className="text-ink/50 font-normal">· {job.company}</span>
              </h3>
              <span className="font-mono text-[11px] text-ink/50 whitespace-nowrap">
                {formatDate(job.startDate)} – {job.isCurrent ? 'Present' : formatDate(job.endDate)}
              </span>
            </div>

            {job.description && (
              <p className="font-body text-sm text-ink/70 mt-1">{job.description}</p>
            )}

            {job.skillsUsed?.length > 0 && (
              <p className="font-mono text-[11px] uppercase tracking-wide text-ink/40 mt-2">
                {job.skillsUsed.join(' · ')}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
