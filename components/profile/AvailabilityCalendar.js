'use client';

import { useMemo, useState } from 'react';
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  parseISO,
  startOfDay
} from 'date-fns';

const STATUS_STYLES = {
  available: 'bg-green-500 text-teal border-teal/40',
  booked: 'bg-red-500 text-ink border-amber/50',
  unavailable: 'bg-ink/5 text-ink/30 border-transparent'
};

const NEXT_STATUS = {
  available: 'booked',
  booked: 'unavailable',
  unavailable: 'available'
};

function normalizeStatus(status) {
  const s = String(status || '').trim().toLowerCase();
  if (s === 'available') return 'available';
  if (s === 'booked') return 'booked';
  if (s === 'unavailable') return 'unavailable';
  // tolerate common variants
  if (s === 'free') return 'available';
  if (s === 'busy') return 'booked';
  return 'unavailable';
}

// Create a stable yyyy-MM-dd “day key” without timezone-shifting.
function toDayKey(value) {
  if (!value) return '1970-01-01';

  // If server sends a date-only string like "YYYY-MM-DD", parseISO keeps it consistent.
  // If server sends a full ISO string, parseISO + startOfDay keeps the local day.
  const d = typeof value === 'string' ? parseISO(value) : new Date(value);
  const local = startOfDay(d);
  return format(local, 'yyyy-MM-dd');
}

export default function AvailabilityCalendar({ slots = [], editMode, onChange }) {
  const [cursor, setCursor] = useState(new Date());

  const slotMap = useMemo(() => {
    const map = new Map();
    slots.forEach((s) => map.set(toDayKey(s.date), normalizeStatus(s.status)));
    return map;
  }, [slots]);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor));
    const end = endOfWeek(endOfMonth(cursor));
    return eachDayOfInterval({ start, end });
  }, [cursor]);

  function handleDayClick(day) {
    if (!editMode) return;

    const key = toDayKey(day);
    const current = slotMap.get(key) || 'unavailable';
    const next = NEXT_STATUS[current];

    const withoutDay = slots.filter((s) => toDayKey(s.date) !== key);
    onChange([...withoutDay, { date: day, status: next }]);
  }

  return (
    <section className='w-full h-fit p-5' aria-labelledby="availability-heading">
      <p className="section-eyebrow xl:text-3xl text-blue-500 w-fit text-bold mb-2">Availability</p>
      <div className="flex items-center justify-between mb-1">
        <h2 id="availability-heading" className="font-display text-2xl font-medium text-ink">
          Booking Calendar
        </h2>
        <div className="flex items-center gap-2 font-mono text-xs">
          <button
            onClick={() => setCursor((c) => subMonths(c, 1))}
            className="border border-rule px-2 py-1 hover:bg-parchment"
            aria-label="Previous month"
          >
            ←
          </button>
          <span className="min-w-[7rem] text-center">{format(cursor, 'MMMM yyyy')}</span>
          <button
            onClick={() => setCursor((c) => addMonths(c, 1))}
            className="border border-rule px-2 py-1 hover:bg-parchment"
            aria-label="Next month"
          >
            →
          </button>
        </div>
      </div>

      {editMode && (
        <p className="font-mono text-[11px] text-ink/40 mb-4">
          Click a day to cycle: available → booked → unavailable.
        </p>
      )}
      {!editMode && <div className="mb-4" />}

      <div className="grid grid-cols-7 gap-1 font-mono text-[10px] uppercase tracking-wide text-ink/60 mb-1">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <div key={d} className="text-center py-1">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const key = toDayKey(day);
          const status = slotMap.get(key) || 'unavailable';
          const dim = !isSameMonth(day, cursor);
          return (
            <button
              type="button"
              key={key}
              title={status}
              onClick={() => handleDayClick(day)}
              disabled={!editMode}
              className={`aspect-square flex items-center justify-center rounded-sm border font-mono text-xs
                          ${STATUS_STYLES[status]} ${dim ? 'opacity-30' : ''}
                          ${isSameDay(day, new Date()) ? 'ring-1 ring-ink' : ''}
                          ${editMode ? 'cursor-pointer hover:brightness-95' : 'cursor-default'}`}
            >
              {format(day, 'd')}
            </button>
          );
        })}
      </div>

      <div className="flex gap-4 mt-4 font-mono text-[11px] text-ink/60">
        <Legend swatch="bg-green-400 border-teal/60" label="Available" />
        <Legend swatch="bg-red-400 border-amber/60" label="Booked" />
        <Legend swatch="bg-ink/10 border-transparent" label="Unavailable" />
      </div>
    </section>
  );
}

function Legend({ swatch, label }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-3 w-3 rounded-sm border ${swatch}`} />
      {label}
    </span>
  );
}
