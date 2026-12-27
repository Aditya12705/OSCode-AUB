"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import { EventLogoArtwork } from "@/features/events/event-logo-artwork";
import { getTeamDirectory, type TeamMember } from "./team-data";
import { isDemoMode } from "@/lib/demo-events";
import { getPublicTeamMembers, type TeamMemberDto } from "@/lib/api/team";
import { initialsFor, TeamSocialLinks } from "./team-card";

export function TeamGallery() {
  const demo = isDemoMode();
  const [members, setMembers] = useState<TeamMember[]>(() =>
    demo ? getTeamDirectory().members : [],
  );

  useEffect(() => {
    if (demo) return;
    let active = true;
    void getPublicTeamMembers()
      .then((result) => {
        if (!active) return;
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
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [demo]);

  const cards = members.length > 0
    ? members.slice(0, 6)
    : [null, null, null, null];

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
          <Link
            href="/team"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--color-text)] px-5 text-sm font-semibold text-[var(--color-background)] transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
          >
            See the whole team <ArrowUpRight size={15} aria-hidden />
          </Link>
        </div>

        <ul className="team-static-grid">
          {cards.map((member, index) => (
            <li
              key={member ? `${member.name}-${member.role}` : `placeholder-${index}`}
              className="home-team-card"
              style={{ "--accent": "var(--color-accent)" } as CSSProperties}
            >
              <div className="home-team-card__media">
                {member?.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={member.photo}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 size-full object-cover object-center"
                  />
                ) : member ? (
                  <span
                    className="home-team-card__initials"
                    style={{ fontFamily: "var(--font-serif)" }}
                    aria-hidden
                  >
                    {initialsFor(member.name)}
                  </span>
                ) : (
                  <EventLogoArtwork eventId={300 + index} />
                )}
              </div>
              <div className="home-team-card__body">
                {member ? (
                  <>
                    <h3
                      className="home-team-card__name"
                      style={{ fontFamily: "var(--font-serif)" }}
                    >
                      {member.name}
                    </h3>
                    <p className="home-team-card__role">{member.role}</p>
                    <TeamSocialLinks member={member} className="mt-2" />
                  </>
                ) : (
                  <>
                    <p className="home-team-card__eyebrow">OSCode</p>
                    <h3
                      className="home-team-card__name"
                      style={{ fontFamily: "var(--font-serif)" }}
                    >
                      Announcing soon
                    </h3>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
