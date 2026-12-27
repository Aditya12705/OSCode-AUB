"use client";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-provider";

/** Shows the Join OSCode CTA only while the visitor is signed out. */
export function AuthAwareJoinButton({
  size = "md",
  label = "Join OSCode",
  href = "/join",
  arrow = true,
}: {
  size?: "md" | "lg";
  label?: string;
  href?: string;
  arrow?: boolean;
}) {
  const { status } = useAuth();
  if (status === "authenticated") return null;
  return (
    <Button href={href} size={size} arrow={arrow}>
      {label}
    </Button>
  );
}
