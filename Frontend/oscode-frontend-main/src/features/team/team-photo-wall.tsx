"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import { EventLogoArtwork } from "@/features/events/event-logo-artwork";
import { initialsFor, TeamSocialLinks } from "./team-card";
import { getTeamDirectory, type TeamMember } from "./team-data";
import { isDemoMode } from "@/lib/demo-events";
import { getPublicTeamMembers, type TeamMemberDto } from "@/lib/api/team";

const CARD_ACCENTS = ["var(--color-accent)", "var(--color-accent)", "var(--color-accent)", "var(--color-accent)"];
const TILTS = ["-1.4deg", "1.1deg", "-0.8deg", "1.5deg", "-1.1deg"];

function WallPortrait({
  member,
  accent,
}: {
  member: TeamMember;
  accent: string;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const showPhoto = Boolean(member.photo) && !imageFailed;
  return (
    <div
      className="relative aspect-[4/5] w-full overflow-hidden rounded-[1.35rem]"
      style={{
        background: `radial-gradient(circle at 30% 15%, color-mix(in srgb, ${accent} 30%, transparent), var(--color-surface) 65%)`,
      }}
    >
      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={member.photo}
          alt={member.name}
          loading="lazy"
          onError={() => setImageFailed(true)}
          className="absolute inset-0 size-full object-cover object-center"
        />
      ) : (
        <span
          className="grid h-full w-full place-items-center font-light"
          style={{
            color: accent,
            fontFamily: "var(--font-serif)",
            fontSize: "clamp(3rem, 7vw, 5.2rem)",
          }}
          aria-hidden
        >
          {initialsFor(member.name)}
        </span>
      )}
    </div>
  );
}

function MemberWallCard({
  member,
  index,
}: {
  member: TeamMember;
  index: number;
}) {
  const accent = CARD_ACCENTS[index % CARD_ACCENTS.length];
  const tilt = TILTS[index % TILTS.length];
  return (
    <article
      className="team-wall-card group flex min-w-0 flex-col rounded-[1.75rem] border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-3 shadow-[0_18px_50px_color-mix(in_srgb, var(--color-background)_45%,transparent)]"
      style={{ "--tilt": tilt, "--accent": accent } as CSSProperties}
    >
      <WallPortrait member={member} accent={accent} />
      <div className="px-1 pt-3.5 pb-1">
        <h3
          className="text-[clamp(1.15rem,0.95rem+0.55vw,1.5rem)] leading-[1.08] font-light text-[var(--color-text)]"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          {member.name}
        </h3>
        <p
          className="mt-2 inline-flex rounded-full px-2.5 py-1 text-xs leading-snug"
          style={{
            backgroundColor: `color-mix(in srgb, ${accent} 18%, transparent)`,
            color: accent,
          }}
        >
          {member.role}
        </p>
        <TeamSocialLinks member={member} className="mt-3" />
      </div>
    </article>
  );
}

function CoordinatorFeature({ member }: { member: TeamMember }) {
  return (
    <section
      aria-label={member.role}
      className="relative overflow-hidden rounded-[2rem] border border-[var(--color-accent)]/25 bg-[var(--color-raised)] p-5 shadow-[0_24px_70px_color-mix(in_srgb, var(--color-background)_50%,transparent)] sm:p-8"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-10 size-72 rounded-full bg-[var(--color-accent)]/10 blur-3xl"
      />
      <div className="relative grid gap-6 sm:grid-cols-[11rem_minmax(0,1fr)] sm:items-center sm:gap-8">
        <div className="w-44 max-w-full sm:w-full">
          <WallPortrait member={member} accent="var(--color-accent)" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-[var(--color-accent)]">Faculty</p>
          <h2
            className="mt-3 text-[clamp(2rem,1.5rem+2vw,3.4rem)] leading-[0.98] font-light text-[var(--color-text)]"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            {member.name}
          </h2>
          <p className="mt-3 inline-flex rounded-full bg-[var(--color-accent)]/15 px-3 py-1.5 text-sm text-[var(--color-accent)]">
            {member.role}
          </p>
          <TeamSocialLinks member={member} className="mt-4" />
        </div>
      </div>
    </section>
  );
}

function JoinTeamCard() {
  return (
    <Link
      href="/join"
      className="team-wall-card team-wall-card--join group flex min-h-[18rem] flex-col justify-between rounded-[1.75rem] border border-[var(--color-accent)]/30 bg-[linear-gradient(155deg,color-mix(in_srgb, var(--color-accent)_18%,transparent),color-mix(in_srgb, var(--color-muted)_96%,transparent)_55%)] p-5 shadow-[0_18px_50px_color-mix(in_srgb, var(--color-background)_45%,transparent)] transition-transform duration-300 ease-out hover:-translate-y-1.5 hover:rotate-0 active:scale-[0.98]"
      style={{ "--tilt": "1.2deg", "--accent": "var(--color-accent)" } as CSSProperties}
    >
      <span className="grid size-11 place-items-center rounded-full bg-[var(--color-accent)] text-[var(--color-background)]">
        <ArrowUpRight size={19} aria-hidden />
      </span>
      <div>
        <p className="text-sm font-medium text-[var(--color-accent)]">Join the team</p>
        <h3
          className="mt-2 text-[clamp(1.7rem,1.3rem+1vw,2.3rem)] leading-[1.02] font-light text-[var(--color-text)]"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          This spot could be yours
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
          Bring your ideas and build with us.
        </p>
        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-accent)]">
          Join OSCode <ArrowUpRight size={15} aria-hidden />
        </span>
      </div>
    </Link>
  );
}

function fromDto(member: TeamMemberDto): TeamMember {
  return {
    name: member.name,
    role: member.position,
    photo: member.imageUrl ?? undefined,
    github: member.githubUrl ?? undefined,
    linkedin: member.linkedinUrl ?? undefined,
  };
}

function demoMembers(): TeamMember[] {
  const directory = getTeamDirectory();
  const all: TeamMember[] = [];
  if (directory.coordinator) {
    all.push({
      name: directory.coordinator.name,
      role: directory.coordinator.role,
      photo: directory.coordinator.photo,
    });
  }
  all.push(...directory.members);
  return all;
}

function isFacultyMember(member: TeamMember) {
  return /faculty\s*(coordinator|advisor)/i.test(member.role);
}

export function TeamPhotoWall() {
  const demo = isDemoMode();
  const [members, setMembers] = useState<TeamMember[] | null>(() =>
    demo ? demoMembers() : null,
  );
  const [loading, setLoading] = useState(!demo);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (demo) return;
    let active = true;
    void getPublicTeamMembers()
      .then((result) => {
        if (!active) return;
        setMembers(result.map(fromDto));
        setLoadError(null);
      })
      .catch((cause: unknown) => {
        if (active) {
          setLoadError(
            cause instanceof Error
              ? cause.message
              : "The team could not be loaded right now.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [demo, reloadKey]);

  if (loading) {
    return (
      <div className="animate-pulse space-y-5">
        <div className="h-56 rounded-[2rem] border border-[var(--color-border)] bg-[var(--color-surface)]" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div
              key={index}
              className="aspect-[4/5] rounded-[1.75rem] border border-[var(--color-border)] bg-[var(--color-surface)]"
            />
          ))}
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-[2rem] border border-[var(--color-accent)]/30 bg-[var(--color-surface)]/90 p-8 text-center shadow-[0_24px_70px_color-mix(in_srgb, var(--color-background)_45%,transparent)]">
        <p className="text-sm font-medium text-[var(--color-accent)]">Team</p>
        <h2
          className="mt-3 text-3xl leading-tight font-light text-[var(--color-text)]"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          The team could not be loaded.
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-[var(--color-muted)]">
          Check your connection and try again.
        </p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setLoadError(null);
            setReloadKey((value) => value + 1);
          }}
          className="mt-5 inline-flex min-h-11 items-center rounded-full bg-[var(--color-text)] px-5 text-sm font-semibold text-[var(--color-background)] transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
        >
          Try again
        </button>
      </div>
    );
  }

  const allMembers = members ?? [];
  const faculty = allMembers.filter(isFacultyMember);
  const teamMembers = allMembers.filter((member) => !isFacultyMember(member));

  if (allMembers.length === 0) {
    return (
      <div className="rounded-[2rem] border border-[var(--color-border)] bg-[var(--color-surface)]/90 px-5 py-10 text-center shadow-[0_24px_70px_color-mix(in_srgb, var(--color-background)_45%,transparent)] sm:px-10">
        <div className="relative mx-auto aspect-square w-36 overflow-hidden rounded-[1.5rem] border border-[var(--color-accent)]/25 bg-[var(--color-background)]">
          <EventLogoArtwork eventId={777} />
        </div>
        <p className="mt-6 text-sm font-medium text-[var(--color-accent)]">
          Team announcement
        </p>
        <h2
          className="mx-auto mt-3 max-w-[18ch] text-[clamp(2.2rem,1.6rem+2.8vw,4rem)] leading-[0.98] font-light text-[var(--color-text)]"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          Team announcement coming soon.
        </h2>
        <p className="mx-auto mt-4 max-w-[28rem] text-sm leading-relaxed text-[var(--color-muted)]">
          The chapter team is still forming. Join us and help shape what
          OSCode builds next.
        </p>
        <Link
          href="/join"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--color-text)] px-5 text-sm font-semibold text-[var(--color-background)] transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.97]"
        >
          Join OSCode <ArrowUpRight size={15} aria-hidden />
        </Link>
      </div>
    );
  }

  return (
    <>
      {demo && (
        <p className="mb-8 inline-flex rounded-full border border-[var(--color-accent)]/25 bg-[var(--color-accent)]/10 px-4 py-2 text-sm text-[var(--color-accent)]">
          Demo placeholders — real members appear when connected to the team API
        </p>
      )}

      {faculty.map((member) => (
        <div key={`${member.name}-${member.role}`} className="mb-8">
          <CoordinatorFeature member={member} />
        </div>
      ))}

      <section
        aria-label="Chapter team"
        className={`${faculty.length > 0 ? "mt-12 sm:mt-16" : "mt-10"}`}
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-[var(--color-accent)]">Our people</p>
            <h2
              className="mt-2 text-[clamp(2rem,1.5rem+1.8vw,3.2rem)] leading-none font-light text-[var(--color-text)]"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              The chapter team
            </h2>
          </div>
          <p className="text-sm text-[var(--color-muted)]">
            {teamMembers.length} {teamMembers.length === 1 ? "member" : "members"}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-8">
          {teamMembers.map((member, index) => (
            <MemberWallCard
              key={`${member.name}-${member.role}-${index}`}
              member={member}
              index={index}
            />
          ))}
          <JoinTeamCard />
        </div>
      </section>
    </>
  );
}
