"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function PostLogin() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const getDashboardPath = (role) => {
    switch (role) {
      case "admin":
        return "/admin/dashboard";
      case "teacher":
        return "/client/dashboard";
      case "student":
      default:
        return "/freelancer/dashboard";
    }
  };

  useEffect(() => {
    if (status === "loading") return;
    if (!session) {
      router.replace("/login");
      return;
    }
    const role = session.user?.role || "student";
    router.replace(getDashboardPath(role));
  }, [session, status, router]);

  return <p style={{ textAlign: "center", marginTop: 60 }}>Redirecting...</p>;
}
