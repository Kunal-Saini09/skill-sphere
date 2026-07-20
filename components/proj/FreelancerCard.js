// JS file: removed TS-only type/interface declarations

export default function FreelancerCard({
  freelancer,
  projectSkills,
  isSelected,
  isSelecting,
  onSelect,
}) {
  const matched = freelancer.skills.filter((s) => projectSkills.includes(s));

  return (
    <div
      className="rounded-lg border bg-white p-6"
      style={{
        borderColor: isSelected ? "#C9A15A" : "#E4E0D4",
        boxShadow: isSelected ? "0 0 0 2px rgba(201,161,90,0.35)" : undefined,
      }}
    >
      <div className="mb-3 flex items-center gap-3">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-medium text-white"
          style={{ backgroundColor: freelancer.avatarColor }}
        >
          {freelancer.name.charAt(0)}
        </div>
        <div>
          <p className="font-medium">{freelancer.name}</p>
          <p className="text-xs text-[#8A8F98]">{freelancer.title}</p>
        </div>
        <span className="ml-auto text-sm text-[#8A6A2A]">★ {freelancer.rating.toFixed(1)}</span>
      </div>

      <p className="mb-3 text-sm text-[#5B6472]">{freelancer.bio}</p>

      <div className="mb-4 flex flex-wrap gap-1.5">
        {freelancer.skills.map((s) => (
          <span
            key={s}
            className="rounded-full px-2.5 py-1 text-xs"
            style={{
              backgroundColor: matched.includes(s) ? "#EDF1EA" : "#F7F5F0",
              color: matched.includes(s) ? "#3F5A3D" : "#8A8F98",
            }}
          >
            {s}
          </span>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-[#1B2430]">${freelancer.hourlyRate}/hr</span>
        <button
          onClick={() => onSelect(freelancer._id)}
          disabled={isSelecting}
          className="rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50"
          style={{
            backgroundColor: isSelected ? "#EDF1EA" : "#1B2430",
            color: isSelected ? "#3F5A3D" : "#F7F5F0",
          }}
        >
          {isSelecting ? "Selecting…" : isSelected ? "Selected ✓" : "Select"}
        </button>
      </div>
    </div>
  );
}
