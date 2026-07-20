"use client";

import { useState } from "react";

const COMMON_SKILLS = [
  "React",
  "Next.js",
  "TypeScript",
  "Node.js",
  "UI Design",
  "Copywriting",
  "SEO",
  "Figma",
];

export default function SkillInput({ skills, onChange }) {
  const [skillInput, setSkillInput] = useState("");


  function addSkill(raw) {
    const value = raw.trim();
    if (!value) return;
    if (skills.some((s) => s.toLowerCase() === value.toLowerCase())) {
      setSkillInput("");
      return;
    }
    onChange([...skills, value]);
    setSkillInput("");
  }

  function removeSkill(target) {
    onChange(skills.filter((s) => s !== target));
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addSkill(skillInput);
    } else if (e.key === "Backspace" && skillInput === "" && skills.length > 0) {
      removeSkill(skills[skills.length - 1]);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2 rounded-md border border-[#D8D3C6] bg-white px-3 py-2 focus-within:shadow-[0_0_0_3px_rgba(201,161,90,0.35)]">
        {skills.map((skill) => (
          <span
            key={skill}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#EDF1EA] px-3 py-1 text-sm text-[#3F5A3D]"
          >
            {skill}
            <button
              type="button"
              onClick={() => removeSkill(skill)}
              aria-label={`Remove ${skill}`}
              className="opacity-60 hover:opacity-100"
            >
              ×
            </button>
          </span>
        ))}
        <input
          type="text"
          value={skillInput}
          onChange={(e) => setSkillInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => addSkill(skillInput)}
          placeholder={skills.length === 0 ? "Type a skill, press Enter" : ""}
          className="flex-1 min-w-[140px] bg-transparent py-1 text-base outline-none"
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {COMMON_SKILLS.filter((s) => !skills.includes(s)).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => addSkill(s)}
            className="rounded-full border border-[#D8D3C6] px-2.5 py-1 text-xs text-[#5B6472]"
          >
            + {s}
          </button>
        ))}
      </div>
    </div>
  );
}
