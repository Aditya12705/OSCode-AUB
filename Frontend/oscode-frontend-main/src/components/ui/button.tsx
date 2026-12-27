"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import type { ReactNode } from "react";

type Variant = "action" | "ink" | "ghost-dark" | "ghost-light";

const variants: Record<Variant, string> = {
  action:
    "border border-[var(--color-text)] bg-[var(--color-text)] text-[var(--color-background)] hover:border-[var(--color-border)] hover:bg-[var(--color-text)]",
  ink: "border border-[var(--color-text)]/45 bg-transparent text-[var(--color-background)] hover:border-[var(--color-text)] hover:bg-[var(--color-text)] hover:text-[var(--color-background)]",
  "ghost-dark":
    "border border-[var(--color-text)]/45 bg-transparent text-[var(--color-text)] hover:border-[var(--color-text)]",
  "ghost-light":
    "border border-[var(--color-text)]/45 bg-transparent text-[var(--color-text)] hover:border-[var(--color-text)]",
};

type Props = {
  href: string;
  children: ReactNode;
  variant?: Variant;
  size?: "md" | "lg";
  arrow?: boolean;
  external?: boolean;
  className?: string;
};

const MotionLink = motion.create(Link);

/** Minimal sharp-cornered action buttons, uppercase and widely spaced. */
export function Button({
  href,
  children,
  variant = "action",
  size = "md",
  arrow = true,
  external = false,
  className = "",
}: Props) {
  const classes = `group relative inline-flex items-center justify-center gap-2.5 rounded-[2px] text-[0.68rem] font-semibold tracking-[0.22em] uppercase transition-[color,background-color,border-color,transform] duration-200 active:scale-[0.97] ${
    size === "lg" ? "min-h-12 px-7" : "min-h-11 px-5"
  } ${variants[variant]} ${className}`;

  const icon = arrow ? (
    <span aria-hidden className="relative grid size-4 place-items-center overflow-hidden">
      <ArrowUpRight className="absolute size-4 transition-transform duration-200 ease-out-expo group-hover:translate-x-4 group-hover:-translate-y-4" />
      <ArrowUpRight className="absolute size-4 -translate-x-4 translate-y-4 transition-transform duration-200 ease-out-expo group-hover:translate-x-0 group-hover:translate-y-0" />
    </span>
  ) : null;

  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={classes}>
        <span>{children}</span>
        {icon}
      </a>
    );
  }

  return (
    <MotionLink href={href} whileTap={{ scale: 0.98 }} className={classes}>
      <span>{children}</span>
      {icon}
    </MotionLink>
  );
}
