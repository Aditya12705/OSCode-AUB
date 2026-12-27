import { facultyCoordinator, teamMembers } from "../../data/team";

export type MediaAsset = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

export type NavLinkItem = {
  label: string;
  href: string;
  external?: boolean;
};

export type ProjectItem = {
  id: string;
  title: string;
  summary: string;
  builders: string[];
  stack: string[];
  repoUrl: string;
  liveUrl?: string;
  image?: MediaAsset;
};

export type TeamMember = {
  id: string;
  name: string;
  role: string;
  photo?: MediaAsset;
  githubUrl?: string;
  linkedinUrl?: string;
  instagramUrl?: string;
};

export type GalleryPhoto = {
  id: string;
  src: string;
  alt: string;
  caption?: string;
  date?: string;
  width: number;
  height: number;
};

export type SocialLink = {
  label: string;
  href: string;
};

export type CodeOfConductConfig = {
  label: string;
  href: string;
  summary?: string;
  sections?: ReadonlyArray<{ heading: string; body: string }>;
};

/**
 * Fill-in example for a team member. Copy this object into `siteData.team`
 * and replace every field with real, verified information. Never invent people.
 *
 * {
 *   id: "unique-slug",
 *   name: "Full Name",
 *   role: "Chapter Lead",
 *   photo: { src: "/team/photo.jpg", alt: "Full Name", width: 400, height: 400 },
 *   githubUrl: "https://github.com/handle",
 *   linkedinUrl: "https://linkedin.com/in/handle",
 *   instagramUrl: "https://instagram.com/handle",
 * }
 *
 * Only the links you provide are shown.
 */

/**
 * Single typed content source for OSCode Amity Bengaluru.
 * Rule: Never invent events, people, photos, stats, partners, or links.
 * Missing items are marked `TODO:` and hidden automatically in production.
 *
 * Copy marked `DRAFT:` is awaiting sign-off from the chapter lead.
 */
export const siteData = {
  brand: {
    name: "OSCode",
    chapter: "Amity University Bengaluru",
    fullTitle: "OSCode — Amity University Bengaluru",
    officialSiteUrl: "https://www.oscode.co.in",
    officialSiteLabel: "Official OSCode",
    oscodeLogo: {
      src: "/brand/oscode-logo.png",
      alt: "OSCode",
      width: 920,
      height: 1207,
    } satisfies MediaAsset,
    amityLogo: {
      src: "/brand/amity-logo.png",
      alt: "Amity University Bengaluru",
      width: 1495,
      height: 497,
    } satisfies MediaAsset,
  },

  /** DRAFT: new hero copy, awaiting approval. */
  hero: {
    branchLabel: "origin/amity-blr",
    headline: "Your first commit starts here.",
    subcopy:
      "OSCode is the student technology chapter at Amity University Bengaluru. Learn together, build real projects, compete, and find the people to ship with.",
    primaryCta: { label: "Join OSCode", href: "/join" },
    secondaryCta: { label: "See events", href: "/events" },
  },

  /** DRAFT: shortened About headline, awaiting approval. */
  about: {
    branchLabel: "about",
    statement:
      "Students at Amity Bengaluru building, learning and shipping together.",
    body: "You don’t need to be an expert to join. You need to be curious, and willing to make something with other people.",
    cta: { label: "About the chapter", href: "/about" },
    /** TODO: Add chapter founding story, weekly meetup cadence, and campus room at Amity Bengaluru. */
    story: undefined as string | undefined,
    meetupSchedule: undefined as { cadence: string; location: string } | undefined,
    pillars: [
      {
        title: "Learn in the open",
        body: "Workshops and study sessions where questions are welcome and everyone builds something small together. No prior experience needed — just curiosity.",
      },
      {
        title: "Ship real projects",
        body: "Pick up an open-source issue, form a small team and ship a tool that people actually use. We pair beginners with members who have built before.",
      },
      {
        title: "Find your people",
        body: "Hackathons, game nights and campus meetups. The best work starts with a conversation between people who think differently.",
      },
    ],
  },

  /** TODO: Add real student projects (title, summary, builders, stack, repoUrl, image). Hidden while empty. */
  projects: [] as ProjectItem[],

  /** TODO: Add real chapter leads & contributors. See the fill-in example above. Hidden while empty. */
  team: [] as TeamMember[],

  /** TODO: Add the Amity faculty coordinator and faculty advisor. Never invent names. */
  faculty: {
    coordinator: undefined as TeamMember | undefined,
    advisor: undefined as TeamMember | undefined,
  },

  /** TODO: Add real chapter & event photographs (src, alt, caption, date, width, height). Hidden while empty. */
  gallery: [] as GalleryPhoto[],

  /** TODO: Add verified chapter social links (GitHub, Instagram, LinkedIn, Discord/WhatsApp). Hidden while empty. */
  socials: [] as SocialLink[],

  /** TODO: Add official chapter contact email. Hidden while undefined. */
  contactEmail: undefined as string | undefined,

  /** TODO: Add OSCode Amity Bengaluru Code of Conduct text or URL. Hidden while undefined. */
  codeOfConduct: undefined as CodeOfConductConfig | undefined,

  /** DRAFT: commit image copy, awaiting approval. */
  join: {
    branchLabel: "join",
    headline: "Make your first commit.",
    body: "Add your student details, sign in with Google to verify your Amity email, and get your personal attendance QR.",
    cardPlaceholderName: "Your name",
    downloadLabel: "Download my commit",
    joinCtaLabel: "Join OSCode",
  },

  arcade: {
    branchLabel: "play",
    title: "Merge Rush",
    summary:
      "Steer the glowing commit node across three git branches. Collect commits (+10), grab Code Review shields, and dodge bugs and merge conflicts.",
    controlsDesktop: "Arrow keys or A / D to switch branches · Space to pause",
    controlsMobile: "Swipe or tap Left / Right controls",
    playHref: "/play",
  },

  routes: {
    join: { label: "Join us", href: "/join" },
    signIn: { label: "Sign in", href: "/signin" },
    profile: { label: "Profile", href: "/profile" },
    events: { label: "Events", href: "/events" },
    about: { label: "About", href: "/about" },
    team: { label: "Team", href: "/team" },
    projects: { label: "Projects", href: "/projects" },
    gallery: { label: "Gallery", href: "/gallery" },
    play: { label: "Play", href: "/play" },
  },
} as const;

/** True when a section has real content and should be visible in production. */
export const hasTeamContent =
  teamMembers.length > 0 || Boolean(facultyCoordinator);
export const hasProjectsContent = siteData.projects.length > 0;
export const hasGalleryContent = siteData.gallery.length > 0;

/**
 * Navigation links shown in header.
 * Empty sections (Team, Projects, Gallery) are hidden automatically until populated.
 */
export function getVisibleNavLinks(): NavLinkItem[] {
  const links: NavLinkItem[] = [
    siteData.routes.about,
    siteData.routes.events,
  ];
  if (hasTeamContent) links.push(siteData.routes.team);
  if (hasProjectsContent) links.push(siteData.routes.projects);
  if (hasGalleryContent) links.push(siteData.routes.gallery);
  links.push(siteData.routes.play);
  return links;
}

export type FooterColumn = {
  title: string;
  links: NavLinkItem[];
};

/**
 * Footer columns derived strictly from populated content.
 * Empty sections, socials, email, and Code of Conduct stay hidden until supplied.
 */
export function getFooterColumns(): FooterColumn[] {
  const chapterLinks: NavLinkItem[] = [
    siteData.routes.about,
    siteData.routes.events,
  ];
  if (hasProjectsContent) chapterLinks.push(siteData.routes.projects);
  if (hasTeamContent) chapterLinks.push(siteData.routes.team);
  if (hasGalleryContent) chapterLinks.push(siteData.routes.gallery);

  const memberLinks: NavLinkItem[] = [
    siteData.routes.join,
    siteData.routes.play,
    siteData.routes.signIn,
  ];

  const parentLinks: NavLinkItem[] = [
    {
      label: siteData.brand.officialSiteLabel,
      href: siteData.brand.officialSiteUrl,
      external: true,
    },
    ...siteData.socials.map((s) => ({ label: s.label, href: s.href, external: true })),
  ];
  if (siteData.contactEmail) {
    parentLinks.push({
      label: "Email chapter",
      href: `mailto:${siteData.contactEmail}`,
      external: true,
    });
  }
  if (siteData.codeOfConduct) {
    parentLinks.push({
      label: siteData.codeOfConduct.label,
      href: siteData.codeOfConduct.href,
      external: siteData.codeOfConduct.href.startsWith("http"),
    });
  }

  return [
    { title: "Chapter", links: chapterLinks },
    { title: "Participate", links: memberLinks },
    { title: "OSCode", links: parentLinks },
  ];
}
