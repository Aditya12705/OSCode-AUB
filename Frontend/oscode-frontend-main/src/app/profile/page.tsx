"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ProfileWorkspace } from "@/features/profile/profile-workspace";
import { ProfileStateScreen } from "@/features/profile/profile-state";
import { useAuth } from "@/features/auth/auth-provider";
import { isDevelopment } from "@/lib/content-gate";
import { isDemoMode } from "@/lib/demo-events";

export default function ProfilePage() {
  const router = useRouter();
  const { status } = useAuth();

  useEffect(() => {
    if (status === "signed-out" && !isDemoMode()) {
      router.replace("/signin?next=%2Fprofile");
    }
  }, [status, router]);

  if (status === "authenticated") return <ProfileWorkspace />;
  if (isDemoMode()) return <ProfileWorkspace previewMode />;
  if (status === "unconfigured") {
    if (isDevelopment) return <ProfileWorkspace previewMode />;
    return (
      <ProfileStateScreen
        busy={false}
        title="Sign-in unavailable."
        message="Your account area isn’t available right now. Please check back soon."
      />
    );
  }
  return <ProfileStateScreen message="Opening your account workspace…" />;
}
