"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import FreelancerCard from "@/components/proj/FreelancerCard";
import StartChatButton from "@/components/StartChatButton";
import ChatWindow from "@/components/ChatWindow";
import RatingBox from "./rating/RatingBox";
import PaymentButton from "@/components/PaymentButton";




export default function ProjectDetailPage() {

  const params = useParams();

  const [project, setProject] = useState(null);
  const [freelancers, setFreelancers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selecting, setSelecting] = useState(null);
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Chat conversation id (for in-place chat UI). If not set, user can use StartChatButton
  const [conversationId] = useState(null);

  async function load() {
    setLoading(true);

    try {
      const [projectRes, freelancersRes] = await Promise.all([
        fetch(`/api/projects/${params.id}`),
        fetch("/api/freelancers"),
      ]);

      const projectJson = await projectRes.json();
      const freelancersJson = await freelancersRes.json();

      const freelancersList = Array.isArray(freelancersJson)
        ? freelancersJson
        : freelancersJson?.freelancers || [];

      setProject(projectRes.ok ? projectJson : null);
      setFreelancers(freelancersRes.ok ? freelancersList : []);

      // Fetch AI suggested freelancers in parallel
      setAiLoading(true);
      fetch(`/api/projects/${params.id}/suggested-freelancers?topN=10`)
        .then((r) => r.json())
        .then((data) => {
          if (data.success && data.results) {
            setAiSuggestions(data.results);
          }
        })
        .catch(() => {
          // AI suggestions are non-critical
        })
        .finally(() => setAiLoading(false));
    } catch {
      setProject(null);
      setFreelancers([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setTimeout(() => {
      load();
    }, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  async function selectFreelancer(freelancerId) {
    if (!project) return;

    setSelecting(freelancerId);

    const res = await fetch(`/api/projects/${project._id}/select`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // required by /api/projects/:id/select to allow only clients
        "x-user-role": "client",
      },
      body: JSON.stringify({ freelancerId }),
    });


    const updated = await res.json();
    setProject(updated);
    setSelecting(null);
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-[#8A8F98]">Loading…</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-[#B4483C]">Project not found.</p>
      </div>
    );
  }

  // Merge AI suggestions into freelancer list for ranking
  // Build a map of freelancerId -> AI match score
  const aiScoreMap = useMemo(() => {
    if (!aiSuggestions) return {};
    const map = {};
    aiSuggestions.forEach((s) => {
      if (s.freelancer?.id) {
        map[s.freelancer.id] = s.matchScore;
      }
    });
    return map;
  }, [aiSuggestions]);

  // Sort freelancers: AI-scored ones first (by score desc), then by basic skill match
  const rankedFreelancers = [...freelancers].sort((a, b) => {
    const aAiScore = aiScoreMap[a._id] || 0;
    const bAiScore = aiScoreMap[b._id] || 0;
    if (aAiScore !== bAiScore) return bAiScore - aAiScore;
    // Fallback to basic skill match count
    const aMatch = a.skills.filter((s) => project.skills.includes(s)).length;
    const bMatch = b.skills.filter((s) => project.skills.includes(s)).length;
    return bMatch - aMatch;
  });

  const hasAiSuggestions = aiSuggestions && aiSuggestions.length > 0;

  return (
    <div className="min-h-screen w-full bg-linear-to-r from-blue-600 via-blue-400 to-blue-200">
      <div className="mx-auto max-w-5xl px-6 py-14">
        <div className="mb-12 rounded-lg border border-[#E4E0D4] bg-white p-7">
          <div className="mb-3 flex items-start justify-between gap-4">
            <h1 className="text-3xl" style={{ fontFamily: "Georgia, serif" }}>
              {project.title}
            </h1>

            <div className="flex items-center gap-3">
              <Link
                href={`/client/projects/${project._id}/edit`}
                className="rounded-md border border-[#C9A15A] bg-[#FBF3E4] px-4 py-2 text-sm font-medium text-[#8A6A2A]"
              >
                Edit
              </Link>

              <span
                className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium"
                style={{
                  color: project.status === "assigned" ? "#3F5A3D" : "#8A6A2A",
                  backgroundColor:
                    project.status === "assigned" ? "#EDF1EA" : "#FBF3E4",
                }}
              >
                {project.status === "assigned" ? "Assigned" : "Open"}
              </span>
            </div>
          </div>

          <p className="mb-4 text-sm text-[#5B6472]">{project.description}</p>

          <div className="mb-4 flex flex-wrap gap-1.5">
            {project.skills.map((s) => (
              <span
                key={s}
                className="rounded-full bg-[#EDF1EA] px-2.5 py-1 text-xs text-[#3F5A3D]"
              >
                {s}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-6 text-sm text-[#5B6472]">
            <span className="font-medium text-[#8A6A2A]">
              ${project.budget}
              {project.budgetType === "hourly" ? "/hr" : " fixed"}
            </span>
            {project.timeline && <span>{project.timeline}</span>}
          </div>

          {project.selectedFreelancer && (
            <div className="mt-5 border-t border-dashed border-[#D8D3C6] pt-5">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-medium text-white"
                  style={{ backgroundColor: project.selectedFreelancer.avatarColor }}
                >
                  {project.selectedFreelancer.name.charAt(0)}
                </div>
                <p className="text-sm">
                  Assigned to <strong>{project.selectedFreelancer.name}</strong>
                </p>
              </div>

              <div className="mt-5 flex items-center gap-6 text-sm text-[#5B6472]">
                <span className="font-medium text-[#8A6A2A]">
                  Payment: ${project.budget}
                  {project.budgetType === "hourly" ? "/hr" : ""}
                </span>
              </div>

              <div className="mt-5">
                <p className="mb-2 text-xs uppercase tracking-[0.25em] text-[#8FA686]">Freelancer result</p>

                {project.freelancerDeliverableUrl ? (
                  <a
                    href={project.freelancerDeliverableUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E4E0D4] bg-white px-4 py-2 text-sm font-medium text-[#1B2430] hover:shadow-[0_10px_24px_-16px_rgba(27,36,48,0.35)]"
                  >
                    View uploaded result
                  </a>
                ) : (
                  <p className="text-sm text-[#5B6472]">No delivery uploaded yet.</p>
                )}
              </div>

              <div className="mt-6 rounded-lg border border-[#E4E0D4] bg-[#FBF3E4] p-4">
                <p className="mb-3 text-xs uppercase tracking-[0.25em] text-[#8A6A2A]">Review & rate freelancer</p>

                {project.deliverableReviewStatus === "accepted" ? (
                  <>
                    <div className="mb-3">
                      <p className="text-sm text-[#3F5A3D]">Deliverable accepted. You can now rate.</p>
                    </div>

                    {project.freelancerClientRating != null ? (
                      <div className="flex items-center justify-between gap-4">
                        <p className="text-sm text-[#8A6A2A]">
                          Thanks! Your rating: <strong>{project.freelancerClientRating}</strong> / 5
                        </p>
                        <p className="text-sm text-[#1B2430]">
                          Current rating: <strong>{project.selectedFreelancer.rating?.toFixed?.(1) ?? project.selectedFreelancer.rating}</strong>
                        </p>
                      </div>
                    ) : (
                      <RatingBox
                        clientEmail={project.clientEmail}
                        projectId={project._id}
                        onRated={async () => {
                          await load();
                        }}
                      />
                    )}
                  </>
                ) : (
                  <>
                    {project.deliverableReviewStatus === "under_review" ? (
                      <p className="text-sm text-[#5B6472]">File submitted. Project is currently under review.</p>
                    ) : project.deliverableReviewStatus === "reupload_requested" ? (
                      <p className="text-sm text-[#8A6A2A]">Client asked for reupload. Review the updated file.</p>
                    ) : (
                      <p className="text-sm text-[#5B6472]">No review decision yet.</p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-3">
                      {project.freelancerDeliverableUrl &&
                        project.deliverableReviewStatus !== "accepted" &&
                        project.freelancerClientRating == null && (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const res = await fetch(`/api/projects/${project._id}/review`, {
                                    method: "POST",
                                    headers: {
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({ action: "accept" }),
                                  });

                                  const data = await res.json().catch(() => ({}));
                                  if (!res.ok) {
                                    alert(data?.error || `Failed to accept deliverable (HTTP ${res.status})`);
                                    return;
                                  }
                                  await load();
                                } catch (e) {
                                  alert(e?.message || "Network error while accepting deliverable.");
                                }
                              }}
                              className="rounded-md bg-[#1B2430] px-4 py-2 text-sm font-medium text-[#F7F5F0]"
                            >
                              Accept
                            </button>

                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const res = await fetch(`/api/projects/${project._id}/review`, {
                                    method: "POST",
                                    headers: {
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({ action: "reupload" }),
                                  });

                                  const data = await res.json().catch(() => ({}));
                                  if (!res.ok) {
                                    alert(data?.error || `Failed to request reupload (HTTP ${res.status})`);
                                    return;
                                  }
                                  await load();
                                } catch (e) {
                                  alert(e?.message || "Network error while requesting reupload.");
                                }
                              }}
                              className="rounded-md border border-[#C9A15A] bg-[#FBF3E4] px-4 py-2 text-sm font-medium text-[#8A6A2A]"
                            >
                              Ask reupload
                            </button>
                          </>
                        )}
                    </div>
                  </>
                )}

                {project.deliverableReviewStatus === "accepted" &&
                  project.freelancerClientRating != null &&
                  project.paymentStatus !== "paid" &&
                  project.freelancerDeliverableUrl && (
                    <div className="mt-6 rounded-lg border border-[#E4E0D4] bg-white p-4">
                      <p className="mb-3 text-xs uppercase tracking-[0.25em] text-[#8A6A2A]">
                        Payment release
                      </p>
                      <p className="mb-3 text-sm text-[#5B6472]">
                        Deliverable accepted and rating submitted. Pay now to release payment.
                      </p>
                      <PaymentButton projectId={project._id} projectTitle={project.title} />
                    </div>
                  )}

                {project.paymentStatus === "paid" && (
                  <p className="mt-6 rounded-lg border border-[#E4E0D4] bg-[#EDF1EA] p-4 text-sm font-medium text-[#3F5A3D]">
                    Payment successful ✅
                  </p>
                )}

              </div>
            </div>
          )}


        </div>

        <div className="mb-6 flex items-center justify-between">
          <p className="text-xs uppercase tracking-[0.25em] text-[#8FA686]">
            Choose a freelancer
            {hasAiSuggestions && !aiLoading && (
              <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-purple-100 text-purple-700 px-2.5 py-0.5 text-[10px] font-semibold">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                AI ranked
              </span>
            )}
          </p>
          {aiLoading && (
            <span className="text-xs text-purple-500 italic">AI ranking...</span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {rankedFreelancers.map((f) => (
            <div key={f._id} className="relative">
              {aiScoreMap[f._id] && aiScoreMap[f._id] >= 0.4 && (
                <div className="absolute -top-2 -right-2 z-10 rounded-full bg-purple-600 text-white text-[10px] font-bold px-2 py-0.5 shadow">
                  AI {Math.round(aiScoreMap[f._id] * 100)}%
                </div>
              )}
              <FreelancerCard
                freelancer={f}
                projectSkills={project.skills}
                isSelected={project.selectedFreelancer?._id === f._id}
                isSelecting={selecting === f._id}
                onSelect={selectFreelancer}
              />
            </div>
          ))}
        </div>

        {project.selectedFreelancer && (
          <div className="mt-10">
            <p className="mb-4 text-xs uppercase tracking-[0.25em] text-[#8FA686]">
              Chat
            </p>

            <div className="mb-4 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  window.location.href = '/chat';
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm"
              >
                Open chat
              </button>
            </div>


            {conversationId && (
              <ChatWindow
                conversationId={conversationId}
                currentUser={{ id: project.clientEmail, role: "client" }}
                otherUser={{
                  id: project.selectedFreelancer._id,
                  name: project.selectedFreelancer.name,
                }}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

