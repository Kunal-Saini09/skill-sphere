import Link from "next/link";
// Types removed: this is JS (Next/Turbopack can't parse TS-only syntax)

export default function ProjectCard({ project }) {
  const isAssigned = project.status === "assigned";

  return (
    <Link
      href={`/projects/${project._id}`}
      className="block rounded-lg border border-[#E4E0D4] bg-white p-6 transition-shadow hover:shadow-[0_10px_24px_-16px_rgba(27,36,48,0.35)]"
    >
      <div className="mb-2 flex items-start justify-between gap-4">
        <h2 className="text-xl" style={{ fontFamily: "Georgia, serif" }}>
          {project.title}
        </h2>
        <span
          className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium"
          style={{
            color: isAssigned ? "#3F5A3D" : "#8A6A2A",
            backgroundColor: isAssigned ? "#EDF1EA" : "#FBF3E4",
          }}
        >
          {isAssigned ? `Assigned · ${project.selectedFreelancer?.name}` : "Open"}
        </span>
      </div>

      <p className="mb-3 line-clamp-2 text-sm text-[#5B6472]">{project.description}</p>

      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {project.skills.map((s) => (
            <span key={s} className="rounded-full bg-[#F7F5F0] px-2.5 py-1 text-xs text-[#5B6472]">
              {s}
            </span>
          ))}
        </div>
        <p className="whitespace-nowrap text-sm font-medium text-[#8A6A2A]">
          ${project.budget}
          {project.budgetType === "hourly" ? "/hr" : ""}
        </p>
      </div>
    </Link>
  );
}
