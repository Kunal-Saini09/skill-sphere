import ProjectForm from "@/components/proj/ProjectForm";

export default function NewProjectPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-14">
      <p className="mb-3 text-xs uppercase tracking-[0.25em] text-[#8FA686]">New Brief</p>
      <h1 className="mb-2 text-4xl" style={{ fontFamily: "Georgia, serif" }}>
        Post a project
      </h1>
      <p className="mb-10 text-base text-[#5B6472]">
        Describe the work, the skills you need, and what you&apos;re paying.
      </p>
      <ProjectForm />
    </div>
  );
}
