import Image from "next/image";
import type { TeamMember } from "./team-data";

export function initialsFor(name: string) {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part && !/^\d+$/.test(part));
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function cleanSocial(url?: string) {
  const value = url?.trim();
  return value ? value : null;
}

function SocialIcon({ kind }: { kind: "github" | "linkedin" | "instagram" }) {
  if (kind === "github") {
    return (
      <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden>
        <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.9.57.1.78-.25.78-.55v-2.13c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.75 2.7 1.25 3.35.96.1-.75.4-1.25.72-1.54-2.55-.29-5.23-1.28-5.23-5.7 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.18-1.49 3.14-1.18 3.14-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.43-2.69 5.4-5.25 5.69.41.35.78 1.05.78 2.12v3.14c0 .3.21.66.79.55C20.21 21.39 23.5 17.08 23.5 12 23.5 5.65 18.35.5 12 .5Z" />
      </svg>
    );
  }
  if (kind === "linkedin") {
    return (
      <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden>
        <path d="M4.98 3.5C4.98 4.88 3.87 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5ZM.24 8.25h4.5V23h-4.5V8.25ZM8.5 8.25h4.31v2.02h.06c.6-1.14 2.07-2.34 4.26-2.34 4.56 0 5.4 3 5.4 6.9V23h-4.5v-6.6c0-1.58-.03-3.6-2.2-3.6-2.2 0-2.54 1.72-2.54 3.48V23H8.5V8.25Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function TeamSocialLinks({
  member,
  className = "",
  tabIndex,
}: {
  member: TeamMember;
  className?: string;
  tabIndex?: number;
}) {
  const socials = [
    { key: "github", href: cleanSocial(member.github), label: "GitHub" },
    { key: "linkedin", href: cleanSocial(member.linkedin), label: "LinkedIn" },
    { key: "instagram", href: cleanSocial(member.instagram), label: "Instagram" },
  ].filter((social): social is typeof social & { href: string } =>
    Boolean(social.href),
  );

  if (socials.length === 0) return null;

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      {socials.map(({ key, href, label }) => (
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noreferrer"
          tabIndex={tabIndex}
          aria-label={`${member.name} on ${label}`}
          title={label}
          className="grid size-8 place-items-center border border-[var(--color-border)] text-[var(--color-muted)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
        >
          <SocialIcon kind={key as "github" | "linkedin" | "instagram"} />
        </a>
      ))}
    </div>
  );
}

export function TeamPhoto({
  member,
  className = "",
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw",
}: {
  member: TeamMember;
  className?: string;
  sizes?: string;
}) {
  return (
    <div
      className={`relative aspect-[4/5] w-full overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface)] ${className}`}
    >
      {member.photo ? (
        <Image
          src={member.photo}
          alt={member.name}
          fill
          sizes={sizes}
          className="object-cover object-center"
        />
      ) : (
        <div className="grid h-full w-full place-items-center bg-[radial-gradient(circle_at_30%_20%,color-mix(in_srgb, var(--color-accent)_12%,transparent),transparent_55%)]">
          <span
            className="font-light text-[var(--color-accent)]"
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(3.5rem, 8vw, 5.5rem)",
            }}
            aria-hidden
          >
            {initialsFor(member.name)}
          </span>
        </div>
      )}
    </div>
  );
}

export function TeamCard({ member }: { member: TeamMember }) {
  return (
    <article className="group min-w-0">
      <TeamPhoto member={member} />
      <h3
        className="mt-3 text-[clamp(1.05rem,0.9rem+0.4vw,1.28rem)] leading-[1.1] font-light text-[var(--color-text)]"
        style={{ fontFamily: "var(--font-serif)" }}
      >
        {member.name}
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted)] sm:text-[0.8rem]">
        {member.role}
      </p>
      <TeamSocialLinks member={member} className="mt-2" />
    </article>
  );
}

export function FacultyCoordinatorCard({ member }: { member: TeamMember }) {
  return (
    <div className="grid gap-6 sm:grid-cols-[11rem_minmax(0,1fr)] sm:items-end sm:gap-8">
      <TeamPhoto
        member={member}
        className="max-w-[15rem] sm:max-w-none"
        sizes="(max-width: 640px) 60vw, 15rem"
      />
      <div className="min-w-0">
        <p className="font-mono text-[0.62rem] tracking-[0.18em] text-[var(--color-accent)] uppercase">
          Faculty coordinator
        </p>
        <h3
          className="mt-3 text-[clamp(1.8rem,1.4rem+1.6vw,3rem)] leading-[0.98] font-light text-[var(--color-text)]"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          {member.name}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
          {member.role}
        </p>
        <TeamSocialLinks member={member} className="mt-4" />
      </div>
    </div>
  );
}
