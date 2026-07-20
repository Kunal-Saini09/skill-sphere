import Navbar from "@/components/Navbar";

export default function AboutPage() {
    return (
        <>
            <Navbar />
            <div className="min-h-screen w-full bg-white text-black">
                <div className="mx-auto max-w-5xl px-6 py-14">
                    <h1 className="text-4xl font-bold mb-3">About Skill Sphere</h1>
                    <p className="text-[#5B6472] mb-10 max-w-2xl">
                        Skill Sphere is an intelligent freelance platform that connects clients with
                        the right professionals and helps freelancers showcase their skills, discover
                        opportunities, and grow their careers.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="rounded-2xl border border-[#E4E0D4] bg-white p-6 shadow-[0_20px_50px_rgba(0,0,0,0.06)]">
                            <h2 className="text-xl font-semibold mb-2">AI-powered matching</h2>
                            <p className="text-[#5B6472] text-sm leading-6">
                                We use AI to recommend the best matches based on skills and project context.
                            </p>
                        </div>
                        <div className="rounded-2xl border border-[#E4E0D4] bg-white p-6 shadow-[0_20px_50px_rgba(0,0,0,0.06)]">
                            <h2 className="text-xl font-semibold mb-2">Secure project workflow</h2>
                            <p className="text-[#5B6472] text-sm leading-6">
                                Clear deliverables, review cycles, and structured project updates.
                            </p>
                        </div>
                        <div className="rounded-2xl border border-[#E4E0D4] bg-white p-6 shadow-[0_20px_50px_rgba(0,0,0,0.06)]">
                            <h2 className="text-xl font-semibold mb-2">Real-time collaboration</h2>
                            <p className="text-[#5B6472] text-sm leading-6">
                                Seamless chat between clients and freelancers for faster decisions.
                            </p>
                        </div>
                    </div>

                    <div className="mt-10 rounded-2xl border border-[#E4E0D4] bg-white p-6">
                        <h2 className="text-2xl font-semibold mb-3">Why it matters</h2>
                        <p className="text-[#5B6472] leading-7">
                            Freelancing should be simple: find work, deliver confidently, and build a
                            trustworthy reputation. Skill Sphere focuses on making hiring faster for clients
                            and easier for freelancers—backed by structured reviews, ratings, and analytics.
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}

