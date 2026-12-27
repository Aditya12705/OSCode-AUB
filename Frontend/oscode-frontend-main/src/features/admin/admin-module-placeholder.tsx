"use client";

import Link from "next/link";
import { ArrowLeft, Construction } from "lucide-react";
import { adminModuleTitle } from "./navigation";
import { AdminDemoModule } from "./admin-demo-modules";
import { AdminTeamWorkspace } from "./admin-team-workspace";
import { AdminProjectsWorkspace } from "./admin-projects-workspace";
import { AdminGalleryWorkspace } from "./admin-gallery-workspace";
import { isDemoMode } from "@/lib/demo-events";

const MODULE_PLANS: Record<
  string,
  { summary: string; planned: string[] }
> = {
  team: {
    summary:
      "Manage team members, the faculty coordinator and the faculty advisor that appear on the public team page.",
    planned: [
      "Add, edit and remove team member profiles",
      "Set roles, photos and social links",
      "Add faculty coordinator and faculty advisor",
      "Publish visibility to the public team page",
    ],
  },
  projects: {
    summary:
      "Manage the student project showcase shown on the public projects page.",
    planned: [
      "Create and edit projects",
      "Add builders, stack and repository links",
      "Upload project images",
      "Publish or hide projects",
    ],
  },
  gallery: {
    summary:
      "Manage event and chapter photos shown on the public gallery page.",
    planned: [
      "Upload and optimize photos",
      "Add captions and dates",
      "Reorder and remove photos",
      "Publish or hide albums",
    ],
  },
  announcements: {
    summary:
      "Post chapter announcements and notices for the community.",
    planned: [
      "Create draft and published announcements",
      "Schedule notice visibility",
      "Pin important notices",
      "Archive old announcements",
    ],
  },
  enquiries: {
    summary:
      "Review messages from the public contact form and enquiries.",
    planned: [
      "Read incoming contact enquiries",
      "Mark as read or resolved",
      "Reply via configured email",
      "Archive or remove spam",
    ],
  },
};

export function AdminModulePlaceholder({ module }: { module: string }) {
  if (module === "team") return <AdminTeamWorkspace />;
  if (module === "projects") return <AdminProjectsWorkspace />;
  if (module === "gallery") return <AdminGalleryWorkspace />;
  if (isDemoMode() && module === "announcements") {
    return <AdminDemoModule module={module} />;
  }
  const title = adminModuleTitle(module);
  const plan = MODULE_PLANS[module] ?? {
    summary: "This admin module is planned for a future backend phase.",
    planned: ["Backend API required"],
  };

  return (
    <section className="mx-auto max-w-3xl rounded-[2px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-9">
      <span className="grid size-11 place-items-center rounded-[2px] border border-[var(--color-accent)]/25 text-[var(--color-accent)]">
        <Construction size={19} aria-hidden />
      </span>
      <p className="mt-5 font-mono text-[0.62rem] tracking-[0.16em] text-[var(--color-muted)] uppercase">
        Admin module
      </p>
      <h2
        className="mt-2 text-[clamp(2rem,1.5rem+2vw,3rem)] leading-none font-light text-[var(--color-text)]"
        style={{ fontFamily: "var(--font-serif)" }}
      >
        {title}
      </h2>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--color-muted)]">
        {plan.summary}
      </p>

      <div className="mt-6 rounded-[2px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
        <p className="font-mono text-[0.62rem] tracking-[0.14em] text-[var(--color-accent)] uppercase">
          Not connected yet
        </p>
        <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
          This module needs new backend endpoints and storage before it can save
          data. The feature list is ready for the backend work.
        </p>
        <ul className="mt-4 grid gap-2 text-sm text-[var(--color-text)]">
          {plan.planned.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span
                aria-hidden
                className="mt-2 size-1.5 shrink-0 rounded-full bg-[var(--color-accent)]"
              />
              {item}
            </li>
          ))}
        </ul>
      </div>

      <Link
        href="/admin"
        className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-[var(--color-border)] px-4 text-[0.62rem] font-semibold tracking-[0.2em] text-[var(--color-text)] uppercase transition-colors hover:border-[var(--color-text)]"
      >
        <ArrowLeft size={15} aria-hidden /> Back to dashboard
      </Link>
    </section>
  );
}
