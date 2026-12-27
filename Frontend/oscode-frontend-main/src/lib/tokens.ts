/**
 * Single theme source for places CSS variables cannot reach
 * (Three.js, Canvas, generated images, SVG). Mirrored in globals.css.
 */
export const theme = {
  background: "#000000",
  surface: "#0B0E14",
  raised: "#141923",
  border: "#232A36",
  text: "#F3EFE6",
  muted: "#A19D95",
  accent: "#00C9FF",
  accentSoft: "rgba(0,201,255,0.14)",
  danger: "#FF5D6C",
} as const;

/** Backwards-compatible names used by older scene/canvas modules. */
export const redesignPalette = {
  void: theme.background,
  surface: theme.surface,
  elevated: theme.raised,
  paper: theme.text,
  paperRaised: theme.raised,
  cyan: theme.accent,
  cyanDeep: theme.accent,
  action: theme.text,
  hazard: theme.danger,
  textDark: theme.text,
  mutedDark: theme.muted,
  textLight: theme.background,
  mutedLight: theme.muted,
  hairlineDark: theme.border,
  hairlineLight: theme.border,
} as const;

export const palette = {
  ivory: theme.text,
  ink: theme.text,
  aubergine: theme.surface,
  violet: theme.accent,
  violetDeep: theme.accent,
  lime: theme.accent,
  coral: theme.danger,
  mint: theme.accent,
} as const;

export const ease = [0.22, 1, 0.36, 1] as const;
