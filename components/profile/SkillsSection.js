'use client';

import ReorderControls from './ReorderControls';
import { moveItem, withOrder, tempId } from '@/lib/reorder';

function proficiencyLabel(level) {
  if (level >= 90) return 'Expert';
  if (level >= 70) return 'Advanced';
  if (level >= 40) return 'Intermediate';
  return 'Beginner';
}

export default function SkillsSection({ skills = [], editMode, onChange }) {
  const ordered = [...skills].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  function updateSkill(id, patch) {
    onChange(ordered.map((s) => (s._id === id ? { ...s, ...patch } : s)));
  }

  function addSkill() {
    onChange(withOrder([...ordered, { _id: tempId(), name: '', level: 50, category: 'General' }]));
  }

  function removeSkill(id) {
    onChange(withOrder(ordered.filter((s) => s._id !== id)));
  }

  function move(index, direction) {
    onChange(moveItem(ordered, index, direction));
  }

  if (editMode) {
    return (
      <section aria-labelledby="skills-heading">
        <p className="section-eyebrow">Skills</p>
        <h2 id="skills-heading" className="font-display text-2xl font-medium text-ink mb-6">
          Proficiency
        </h2>

        <ul className="space-y-3">
          {ordered.map((skill, index) => (
            <li key={skill._id} className="ledger-card flex items-center gap-3 p-3">
              <ReorderControls
                index={index}
                count={ordered.length}
                onMoveUp={() => move(index, -1)}
                onMoveDown={() => move(index, 1)}
                onRemove={() => removeSkill(skill._id)}
              />
              <div className="grid flex-1 gap-2 sm:grid-cols-[1fr_9rem_8rem]">
                <input
                  value={skill.name}
                  onChange={(e) => updateSkill(skill._id, { name: e.target.value })}
                  placeholder="Skill name"
                  className="border border-rule bg-paper px-3 py-2 text-sm font-body"
                />
                <input
                  value={skill.category}
                  onChange={(e) => updateSkill(skill._id, { category: e.target.value })}
                  placeholder="Category"
                  className="border border-rule bg-paper px-3 py-2 text-sm font-body"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={skill.level}
                    onChange={(e) => updateSkill(skill._id, { level: Number(e.target.value) })}
                    className="flex-1 accent-teal"
                  />
                  <span className="font-mono text-xs text-ink/50 w-9 text-right">{skill.level}%</span>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={addSkill}
          className="mt-4 font-mono text-xs uppercase tracking-wide border border-rule px-4 py-2 hover:bg-parchment"
        >
          + Add skill
        </button>
      </section>
    );
  }

  const grouped = ordered.reduce((acc, skill) => {
    const cat = skill.category || 'General';
    acc[cat] = acc[cat] || [];
    acc[cat].push(skill);
    return acc;
  }, {});

  return (
    <section className='max-w-full h-fit p-5 m-auto ' aria-labelledby="skills-heading">
      <p className="section-eyebrow xl:text-3xl text-blue-500 w-fit text-bold mb-2">Skills</p>
      <h2 id="skills-heading" className="font-display text-2xl font-medium text-ink mb-6">
        Proficiency
      </h2>

      <div className="grid gap-8 sm:grid-cols-2">
        {Object.entries(grouped).map(([category, items]) => (
          <div key={category}>
            <h3 className="font-mono text-xs uppercase tracking-wide text-ink/50 mb-3">
              {category}
            </h3>
            <ul className="space-y-4">
              {items.map((skill) => (
                <li key={skill._id || skill.name}>
                  <div className="flex items-baseline justify-between mb-1">
                    <span className="font-body text-sm text-ink">{skill.name}</span>
                    <span className="font-mono text-[11px] text-ink/50">
                      {proficiencyLabel(skill.level)} · {skill.level}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-rule/50 overflow-hidden">
                    <div className="h-full rounded-full bg-teal" style={{ width: `${skill.level}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {skills.length === 0 && (
        <p className="font-body text-sm text-ink/50">No skills added yet.</p>
      )}
    </section>
  );
}
