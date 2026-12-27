/**
 * The users API returns role names such as `ADMIN`; some backend integrations
 * expose the equivalent Spring authority form `ROLE_ADMIN`.
 */
export function hasAdminRole(roles: readonly string[] | undefined): boolean {
  return Boolean(roles?.some((role) => role === "ADMIN" || role === "ROLE_ADMIN"));
}
