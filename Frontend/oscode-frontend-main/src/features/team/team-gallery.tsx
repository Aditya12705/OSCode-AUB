"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import { getTeamDirectory, type TeamMember } from "./team-data";
import { isDemoMode } from "@/lib/demo-events";
import { getPublicTeamMembers, type TeamMemberDto } from "@/lib/api/team";
import { initialsFor, TeamSocialLinks } from "./team-card";

export function TeamGallery() {
  const demo = isDemoMode();
  const [members, setMembers] = useState<TeamMember[]>(() =>
    demo ? getTeamDirectory().members : [],
  );

  const [status, setStatus] = useState<"loading" | "ready" | "failed">(demo ? "ready" : "loading");

  useEffect(() => {
    if (demo) return;
    let active = true;
    void getPublicTeamMembers()
      .then((result) => {
        if (!active) return;
        setStatus("ready");
        setMembers(
          result.map((member: TeamMemberDto) => ({
            name: member.name,
            role: member.position,
            photo: member.imageUrl ?? undefined,
            github: member.githubUrl ?? undefined,
            linkedin: member.linkedinUrl ?? undefined,
          })),
        );
      })
      .catch(() => { if (active) setStatus("failed"); });
    return () => {
      active = false;
    };
  }, [demo]);

  const cards = members.slice(0, 6);

  return (
    <section
      id="team-slide"
      aria-label="Team"
      className="mobile-light relative z-10 bg-[var(--color-background)] py-8 text-[var(--color-text)] sm:py-20"
    >
      <div className="mx-auto w-full max-w-[84rem] px-4 sm:px-10">
        <div className="flex flex-wrap items-end justify-between gap-5 border-b border-[var(--color-border)] pb-6">
          <div>
            <p className="font-mono text-[0.64rem] font-semibold tracking-[0.22em] text-[var(--color-accent)] uppercase">
              OSCode team
            </p>
            <h2
              className="mt-3 max-w-[13ch] text-[clamp(2.55rem,2rem+3vw,4.4rem)] leading-[0.96] font-semibold [text-wrap:balance]"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              Say hello to the people behind the commits.
            </h2>
          </div>
          {cards.length > 0 && <Link
            href="/team"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--color-text)] px-5 text-sm font-semibold text-[var(--color-background)] transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
          >
            See the whole team <ArrowUpRight size={15} aria-hidden />
          </Link>}
        </div>

        {cards.length === 0 ? (
          <p role="status" className="mt-6 text-[var(--color-muted)]">
            {status === "loading" ? "Loading team…" : status === "failed"
              ? "The team directory is temporarily unavailable."
              : "We’ll introduce the OSCode Amity Bengaluru team here soon."}
          </p>
        ) : (
          <ul className="team-static-grid">
            {cards.map((member, index) => (
              <li
                key={`${member.name}-${member.role}-${index}`}
                className="home-team-card"
                style={{ "--accent": "var(--color-accent)" } as CSSProperties}
              >
                <div className="home-team-card__media">
                  {member.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={member.photo}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 size-full object-cover object-center"
                    />
                  ) : (
                    <span
                      className="home-team-card__initials"
                      style={{ fontFamily: "var(--font-serif)" }}
                      aria-hidden
                    >
                      {initialsFor(member.name)}
                    </span>
                  )}
                </div>
                <div className="home-team-card__body">
                  <h3
                    className="home-team-card__name"
                    style={{ fontFamily: "var(--font-serif)" }}
                  >
                    {member.name}
                  </h3>
                  <p className="home-team-card__role">{member.role}</p>
                  <TeamSocialLinks member={member} className="mt-2" />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
