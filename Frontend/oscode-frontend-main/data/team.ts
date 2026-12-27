/**
 * Single source of truth for the OSCode Amity Bengaluru team.
 *
 * Add a member by adding an object here and putting their photo in
 * `public/team/` (for example `/team/name.jpg`). No other code change is
 * needed. Leave any social field out to hide that link. If `photo` is omitted,
 * the page shows the member's initials.
 *
 * Do not add unverified people. The page shows a centred announcement when
 * both exports below are empty. Demo mode uses clearly labelled placeholders.
 */

export type TeamMember = {
  name: string;
  role: string;
  /** Path inside public/, e.g. "/team/name.jpg". Omit to show initials. */
  photo?: string;
  github?: string;
  linkedin?: string;
  instagram?: string;
};

/** Shown in the separate faculty section at the top of the team page. */
export const facultyCoordinator: TeamMember | null = null;

/** Chapter team members, shown in the grid below the faculty coordinator. */
export const teamMembers: TeamMember[] = [];
