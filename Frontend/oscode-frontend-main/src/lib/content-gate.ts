/**
 * Content visibility rules.
 *
 * In production, empty pages are hidden (404) and their links are omitted.
 * In development, empty pages render a clearly labelled placeholder so the
 * layout can be reviewed. Mock data and fake leaders are development-only.
 */
export const isDevelopment = process.env.NODE_ENV !== "production";
