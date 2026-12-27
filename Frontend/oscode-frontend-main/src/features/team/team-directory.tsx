import { FacultyCoordinatorCard, TeamCard } from "./team-card";
import { getTeamDirectory } from "./team-data";

export function TeamDirectory({
  limit,
  className = "",
}: {
  limit?: number;
  className?: string;
}) {
  const { coordinator, members, isDemo } = getTeamDirectory();
  const shownMembers =
    typeof limit === "number" ? members.slice(0, limit) : members;
  const hasAny = Boolean(coordinator) || members.length > 0;

  if (!hasAny) {
    return (
      <div
        className={`flex min-h-[18rem] flex-col items-center justify-center px-4 text-center ${className}`}
      >
        <p className="font-mono text-[0.62rem] tracking-[0.18em] text-[var(--color-accent)] uppercase">
          Team announcement
        </p>
        <h2
          className="mt-4 max-w-[18ch] text-[clamp(2.2rem,1.6rem+2.8vw,4rem)] leading-[0.98] font-light text-[var(--color-text)]"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          Team announcement coming soon.
        </h2>
      </div>
    );
  }

  return (
    <div className={className}>
      {isDemo && (
        <p className="border border-[var(--color-accent)]/25 px-4 py-3 font-mono text-[0.6rem] leading-relaxed tracking-[0.08em] text-[var(--color-accent)] uppercase">
          Demo placeholders · replace with real people in data/team.ts
        </p>
      )}

      {coordinator && (
        <section
          aria-label="Faculty coordinator"
          className="mt-8 border-y border-[var(--color-border)] py-8 sm:py-10"
        >
          <FacultyCoordinatorCard member={coordinator} />
        </section>
      )}

      {shownMembers.length > 0 && (
        <section
          aria-label="Chapter team"
          className={coordinator ? "mt-10 sm:mt-12" : "mt-8"}
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2
              className="text-[clamp(1.8rem,1.4rem+1.4vw,2.8rem)] leading-none font-light text-[var(--color-text)]"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              Chapter team
            </h2>
            <p className="font-mono text-[0.6rem] tracking-[0.14em] text-[var(--color-muted)] uppercase">
              {members.length} {members.length === 1 ? "member" : "members"}
            </p>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-6">
            {shownMembers.map((member) => (
              <TeamCard key={`${member.name}-${member.role}`} member={member} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
