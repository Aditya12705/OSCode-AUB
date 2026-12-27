/**
 * Restricts post-auth redirects to safe internal paths on this origin.
 * Rejects protocol-relative URLs (`//evil.com`), backslashes, and external origins.
 */
export function safeInternalPath(value: string | null | undefined, fallback = "/"): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, "https://oscode.local");
    if (parsed.origin !== "https://oscode.local") return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
