"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { GitSection } from "@/components/git-spine";
import { siteData, type TeamMember } from "@/content/site-data";

function MemberLinks({ member }: { member: TeamMember }) {
  const links = [
    { label: "GitHub", href: member.githubUrl },
    { label: "LinkedIn", href: member.linkedinUrl },
    { label: "Instagram", href: member.instagramUrl },
  ].filter((link): link is { label: string; href: string } => Boolean(link.href));
  if (links.length === 0) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
      {links.map((link) => (
        <li key={link.label}>
          <a
            href={link.href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-1 font-mono text-xs text-cyan hover:underline"
          >
            <span>{link.label}</span>
            <ArrowUpRight size={12} aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}

function MemberRow({
  member,
  view,
}: {
  member: TeamMember;
  view: "graph" | "list";
}) {
  if (view === "list") {
    return (
      <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex items-center gap-3">
          {member.photo ? (
            <Image
              src={member.photo.src}
              alt={member.photo.alt}
              width={44}
              height={44}
              className="size-11 shrink-0 rounded-full border border-cyan/50 object-cover"
            />
          ) : (
            <span className="grid size-11 shrink-0 place-items-center rounded-full border border-cyan/50 bg-void font-display text-lg font-semibold text-cyan">
              {member.name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div>
            <p className="font-display text-lg font-semibold text-paper">
              {member.name}
            </p>
            <p className="text-sm text-muted-dark">{member.role}</p>
          </div>
        </div>
        <MemberLinks member={member} />
      </li>
    );
  }

  return (
    <li className="flex items-start gap-4 rounded-[var(--radius-card)] border border-hairline-dark bg-surface p-4">
      {member.photo ? (
        <Image
          src={member.photo.src}
          alt={member.photo.alt}
          width={56}
          height={56}
          className="size-14 shrink-0 rounded-full border border-cyan/50 object-cover"
        />
      ) : (
        <span className="grid size-14 shrink-0 place-items-center rounded-full border border-cyan/50 bg-void font-display text-xl font-semibold text-cyan">
          {member.name.slice(0, 1).toUpperCase()}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-lg font-semibold text-paper">
          {member.name}
        </p>
        <p className="truncate text-xs text-muted-dark">{member.role}</p>
        <MemberLinks member={member} />
      </div>
    </li>
  );
}

/**
 * Chapter team roster + plain list view.
 * Hidden automatically in production while siteData.team is empty (TODO:).
 */
export function TeamSection() {
  const [view, setView] = useState<"graph" | "list">("graph");

  if (siteData.team.length === 0) return null;

  return (
    <GitSection id="team" tone="dark" branchLabel="git shortlog -sn">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h2 className="font-display text-display font-semibold text-paper">
            Team
          </h2>
          <p className="mt-3 max-w-[34rem] text-base text-muted-dark">
            Students maintaining the chapter, workshops, and open-source builds.
          </p>
        </div>

        <div
          role="group"
          aria-label="Team view mode"
          className="inline-flex rounded-full border border-hairline-dark bg-surface p-1"
        >
          <button
            type="button"
            onClick={() => setView("graph")}
            aria-pressed={view === "graph"}
            className={`min-h-10 rounded-full px-4 font-mono text-xs font-medium transition-colors ${
              view === "graph"
                ? "bg-cyan text-[var(--color-text)]"
                : "text-muted-dark hover:text-paper"
            }`}
          >
            Graph
          </button>
          <button
            type="button"
            onClick={() => setView("list")}
            aria-pressed={view === "list"}
            className={`min-h-10 rounded-full px-4 font-mono text-xs font-medium transition-colors ${
              view === "list"
                ? "bg-cyan text-[var(--color-text)]"
                : "text-muted-dark hover:text-paper"
            }`}
          >
            List
          </button>
        </div>
      </div>

      {view === "graph" ? (
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {siteData.team.map((member) => (
            <MemberRow key={member.id} member={member} view="graph" />
          ))}
        </ul>
      ) : (
        <ul className="mt-10 divide-y divide-hairline-dark rounded-[var(--radius-card)] border border-hairline-dark bg-surface">
          {siteData.team.map((member) => (
            <MemberRow key={member.id} member={member} view="list" />
          ))}
        </ul>
      )}
    </GitSection>
  );
}
