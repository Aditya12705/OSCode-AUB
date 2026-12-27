"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Ban,
  CheckCircle2,
  ChevronDown,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { useAuth } from "@/features/auth/auth-provider";
import { isDemoMode } from "@/lib/demo-events";
import { ApiError } from "@/lib/api/client";
import { apiRoutes } from "@/lib/api/routes";
import type { AcademicOption } from "@/lib/api/types";
import {
  activateAdminUser,
  assignAdminRole,
  disableAdminUser,
  getAdminRoles,
  getAdminUserRoles,
  getAdminUsers,
  removeAdminRole,
  type AdminRole,
  type AdminUser,
  type AdminUserEntry,
  type AdminUsersQuery,
} from "@/lib/api/admin-users";
import { adminApiRequest } from "./admin-api";
import { AdminProfileForm } from "./admin-profile-form";

const inputClass =
  "min-h-11 rounded-[var(--radius-card)] border border-ink/15 bg-[var(--color-raised)] px-3.5 text-sm text-ink outline-none transition focus:border-violet focus:ring-2 focus:ring-violet/15 disabled:opacity-60";

function roleLabel(roleName: string) {
  switch (roleName) {
    case "ROLE_ADMIN":
      return "Admin";
    case "ROLE_USER":
      return "Member";
    case "ROLE_EVENT_MANAGER":
      return "Event manager";
    default:
      return roleName.replace(/^ROLE_/, "");
  }
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date);
}

function errorStatus(error: unknown) {
  if (error instanceof ApiError) return error.status;
  if (error && typeof error === "object" && "status" in error) {
    return (error as { status?: number }).status;
  }
  return undefined;
}

function errorCode(error: unknown) {
  if (error instanceof ApiError) return error.code;
  if (error && typeof error === "object" && "code" in error) {
    return (error as { code?: string }).code;
  }
  return undefined;
}

function friendlyError(error: unknown, fallback: string) {
  const status = errorStatus(error);
  const code = errorCode(error);
  if (status === 401) {
    return "Your session expired. Sign in again to continue.";
  }
  if (status === 403) {
    return "Admin access is required to manage member accounts.";
  }
  if (status === 404 || code === "USER_NOT_FOUND") {
    return "That member could not be found. Refresh the member list and try again.";
  }
  if (code === "USER_ROLE_NOT_FOUND") {
    return "That role assignment no longer exists. Refresh the member and try again.";
  }
  if (status === 400) {
    return error instanceof Error && error.message
      ? error.message
      : "The request was not valid. Check the values and try again.";
  }
  return error instanceof Error && error.message ? error.message : fallback;
}

function StatusPill({ status }: { status: AdminUser["accountStatus"] }) {
  const active = status === "ACTIVE";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.08em] ${
        active
          ? "bg-mint/15 text-ink"
          : "bg-coral/10 text-coral"
      }`}
    >
      <span
        aria-hidden
        className={`size-1.5 rounded-full ${active ? "bg-mint" : "bg-coral"}`}
      />
      {active ? "Active" : "Disabled"}
    </span>
  );
}

function RolePills({ roles }: { roles: string[] }) {
  if (roles.length === 0) {
    return <span className="text-xs text-ink/45">No roles</span>;
  }
  return (
    <span className="flex flex-wrap gap-1.5">
      {roles.map((role) => (
        <span
          key={role}
          className="inline-flex items-center rounded-full bg-violet/10 px-2.5 py-1 text-[0.65rem] font-semibold text-violet-deep"
        >
          {roleLabel(role)}
        </span>
      ))}
    </span>
  );
}

function MemberSummary({ entry }: { entry: AdminUserEntry }) {
  const profile = entry.profile;
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-[var(--radius-card)] bg-mint/15 font-display text-sm font-bold text-ink">
        {profile ? initials(profile.fullName) : <UserRound size={16} />}
      </span>
      <div className="min-w-0">
        <p className="truncate font-semibold">
          {profile?.fullName || "No profile yet"}
        </p>
        <p className="mt-0.5 truncate text-xs text-ink/50">{entry.user.email}</p>
      </div>
    </div>
  );
}

export function AdminProfilesWorkspace() {
  const { user, session } = useAuth();
  const demoMode = isDemoMode();
  const currentUserId = demoMode
    ? "demo-admin"
    : (session?.user.id ?? user?.id ?? null);

  const [entries, setEntries] = useState<AdminUserEntry[]>([]);
  const [pageInfo, setPageInfo] = useState<{
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
    first: boolean;
    last: boolean;
  } | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [sortBy, setSortBy] = useState<AdminUsersQuery["sortBy"]>("email");
  const [sortOrder, setSortOrder] = useState<"ASC" | "DESC">("ASC");
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [courses, setCourses] = useState<AcademicOption[]>([]);
  const [departments, setDepartments] = useState<AcademicOption[]>([]);
  const [years, setYears] = useState<AcademicOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadIndex, setReloadIndex] = useState(0);
  const [selected, setSelected] = useState<AdminUserEntry | null>(null);
  const [view, setView] = useState<"list" | "detail" | "profile">("list");
  const [detailError, setDetailError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [roleToAdd, setRoleToAdd] = useState("");

  useEffect(() => {
    let active = true;
    void Promise.all([
      getAdminRoles(),
      adminApiRequest<AcademicOption[]>(apiRoutes.courses),
      adminApiRequest<AcademicOption[]>(apiRoutes.academicYears),
      adminApiRequest<AcademicOption[]>(apiRoutes.departments),
    ])
      .then(([roleOptions, courseOptions, yearOptions, branchOptions]) => {
        if (!active) return;
        setRoles(roleOptions);
        setCourses(courseOptions);
        setYears(yearOptions);
        setDepartments(branchOptions);
      })
      .catch(() => {
        // Filters stay usable with the core search and status controls.
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const query: AdminUsersQuery = {
      page: pageIndex,
      size: pageSize,
      sortBy,
      sortOrder,
      search: search || undefined,
      accountStatus:
        statusFilter === "ACTIVE" || statusFilter === "DISABLED"
          ? statusFilter
          : undefined,
      role: roleFilter || undefined,
      courseId: courseFilter ? Number(courseFilter) : undefined,
      departmentId: departmentFilter ? Number(departmentFilter) : undefined,
      academicYearId: yearFilter ? Number(yearFilter) : undefined,
    };
    void getAdminUsers(query)
      .then((result) => {
        if (!active) return;
        setEntries(result.content);
        setPageInfo({
          page: result.page,
          size: result.size,
          totalElements: result.totalElements,
          totalPages: result.totalPages,
          first: result.first,
          last: result.last,
        });
        setError(null);
      })
      .catch((cause: unknown) => {
        if (active) setError(friendlyError(cause, "Members could not be loaded."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    departmentFilter,
    pageIndex,
    pageSize,
    reloadIndex,
    roleFilter,
    search,
    sortBy,
    sortOrder,
    statusFilter,
    courseFilter,
    yearFilter,
  ]);

  const visibleDepartments = courseFilter
    ? departments.filter(
        (department) => String(department.parentId) === courseFilter,
      )
    : departments;

  function reloadMembers() {
    setLoading(true);
    setError(null);
    setReloadIndex((value) => value + 1);
  }

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setPageIndex(0);
    setSearch(searchText.trim());
    setReloadIndex((value) => value + 1);
  }

  function resetFilters() {
    setSearchText("");
    setSearch("");
    setStatusFilter("");
    setRoleFilter("");
    setCourseFilter("");
    setDepartmentFilter("");
    setYearFilter("");
    setSortBy("email");
    setSortOrder("ASC");
    setPageIndex(0);
    setLoading(true);
    setReloadIndex((value) => value + 1);
  }

  function filterChange(setter: (value: string) => void, value: string) {
    setLoading(true);
    setPageIndex(0);
    setter(value);
    setReloadIndex((current) => current + 1);
  }

  async function openMember(entry: AdminUserEntry) {
    setSelected(entry);
    setView("detail");
    setDetailError(null);
    setMessage(null);
    setRoleToAdd("");
    try {
      const assigned = await getAdminUserRoles(entry.user.id);
      setSelected((current) =>
        current && current.user.id === entry.user.id
          ? {
              ...current,
              user: {
                ...current.user,
                roles: assigned.map((role) => role.roleName),
              },
            }
          : current,
      );
    } catch (cause) {
      setDetailError(
        friendlyError(cause, "This member's roles could not be loaded."),
      );
    }
  }

  function updateSelectedUser(updated: AdminUser) {
    setSelected((current) =>
      current && current.user.id === updated.id
        ? { ...current, user: updated }
        : current,
    );
  }

  async function changeStatus() {
    if (!selected) return;
    const disabling = selected.user.accountStatus === "ACTIVE";
    if (disabling && selected.user.id === currentUserId) {
      setDetailError("You cannot disable your own account.");
      return;
    }
    const confirmed = window.confirm(
      disabling
        ? `Disable ${selected.user.email}? They will no longer be able to sign in.`
        : `Activate ${selected.user.email}? They will be able to sign in again.`,
    );
    if (!confirmed) return;
    setActionBusy("status");
    setDetailError(null);
    setMessage(null);
    try {
      const updated = disabling
        ? await disableAdminUser(selected.user.id)
        : await activateAdminUser(selected.user.id);
      updateSelectedUser(updated);
      setMessage(
        disabling
          ? `${updated.email} is now disabled.`
          : `${updated.email} is now active.`,
      );
      reloadMembers();
    } catch (cause) {
      setDetailError(
        friendlyError(cause, "The account status could not be changed."),
      );
    } finally {
      setActionBusy(null);
    }
  }

  async function addRole(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !roleToAdd) return;
    const role = roles.find((item) => String(item.roleId) === roleToAdd);
    if (!role) return;
    if (
      !window.confirm(
        `Add the ${roleLabel(role.roleName)} role to ${selected.user.email}?`,
      )
    ) {
      return;
    }
    setActionBusy("role-add");
    setDetailError(null);
    setMessage(null);
    try {
      const assigned = await assignAdminRole(selected.user.id, role.roleId);
      updateSelectedUser({
        ...selected.user,
        roles: assigned.map((item) => item.roleName),
      });
      setRoleToAdd("");
      setMessage(`${roleLabel(role.roleName)} role added.`);
      reloadMembers();
    } catch (cause) {
      setDetailError(
        friendlyError(cause, "The role could not be assigned."),
      );
    } finally {
      setActionBusy(null);
    }
  }

  async function removeRole(roleName: string) {
    if (!selected) return;
    if (
      selected.user.id === currentUserId &&
      roleName === "ROLE_ADMIN"
    ) {
      setDetailError("You cannot remove your own admin role.");
      return;
    }
    const role = roles.find((item) => item.roleName === roleName);
    if (!role) {
      setDetailError("That role is no longer available.");
      return;
    }
    if (
      !window.confirm(
        `Remove the ${roleLabel(roleName)} role from ${selected.user.email}?`,
      )
    ) {
      return;
    }
    setActionBusy(`role-${roleName}`);
    setDetailError(null);
    setMessage(null);
    try {
      await removeAdminRole(selected.user.id, role.roleId);
      updateSelectedUser({
        ...selected.user,
        roles: selected.user.roles.filter((item) => item !== roleName),
      });
      setMessage(`${roleLabel(roleName)} role removed.`);
      reloadMembers();
    } catch (cause) {
      setDetailError(
        friendlyError(cause, "The role could not be removed."),
      );
    } finally {
      setActionBusy(null);
    }
  }

  if (view === "profile" && selected?.profile) {
    return (
      <section className="max-w-4xl rounded-[1.75rem] border border-ink/10 bg-[var(--color-raised)] p-5 shadow-[0_20px_70px_-52px_color-mix(in_srgb, var(--color-background)_30%,transparent)] sm:p-8">
        <button
          type="button"
          onClick={() => setView("detail")}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-ink/55 hover:text-ink"
        >
          <ArrowLeft size={16} /> Back to member
        </button>
        <h2 className="mb-2 font-display text-2xl font-bold">
          Edit member profile
        </h2>
        <AdminProfileForm
          key={`${selected.user.id}-${selected.profile.createdAt}`}
          initialProfile={selected.profile}
          onSaved={(profile) => {
            setSelected((current) =>
              current ? { ...current, profile } : current,
            );
            setView("detail");
            setMessage("Member profile updated.");
            reloadMembers();
          }}
        />
      </section>
    );
  }

  if (view === "detail" && selected) {
    const profile = selected.profile;
    const isSelf = selected.user.id === currentUserId;
    const availableRoles = roles.filter(
      (role) => !selected.user.roles.includes(role.roleName),
    );
    const removingSelfAdmin = (roleName: string) =>
      isSelf && roleName === "ROLE_ADMIN";

    return (
      <section className="mx-auto max-w-5xl space-y-6">
        <button
          type="button"
          onClick={() => {
            setView("list");
            setSelected(null);
            setDetailError(null);
            setMessage(null);
          }}
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink/55 hover:text-ink"
        >
          <ArrowLeft size={16} /> Back to members
        </button>

        {detailError && (
          <p
            role="alert"
            className="rounded-[var(--radius-card)] border border-coral/25 bg-coral/8 p-3 text-sm text-coral"
          >
            {detailError}
          </p>
        )}
        {message && (
          <p
            role="status"
            className="rounded-[var(--radius-card)] border border-mint/35 bg-mint/10 p-3 text-sm"
          >
            {message}
          </p>
        )}

        <section className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-5 shadow-[0_20px_70px_-52px_color-mix(in_srgb, var(--color-background)_30%,transparent)] sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-4">
              <span className="grid size-14 shrink-0 place-items-center rounded-[var(--radius-card)] bg-mint/15 font-display text-lg font-bold text-ink">
                {profile ? initials(profile.fullName) : <UserRound size={22} />}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-violet-deep">
                  Member details
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold break-words">
                  {profile?.fullName || "No profile yet"}
                </h2>
                <p className="mt-1 break-all text-sm text-ink/55">
                  {selected.user.email}
                </p>
                <p className="mt-1 break-all font-mono text-[0.65rem] text-ink/40">
                  {selected.user.id}
                </p>
              </div>
            </div>
            <StatusPill status={selected.user.accountStatus} />
          </div>

          <dl className="mt-6 grid gap-4 border-t border-ink/8 pt-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-xs font-semibold text-ink/45">Enrollment number</dt>
              <dd className="mt-1 font-semibold">
                {profile?.enrollmentNumber || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink/45">Course</dt>
              <dd className="mt-1 font-semibold">{profile?.course.name || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink/45">Branch</dt>
              <dd className="mt-1 font-semibold">
                {profile?.department.name || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink/45">Year</dt>
              <dd className="mt-1 font-semibold">
                {profile?.academicYear.name || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink/45">Joined</dt>
              <dd className="mt-1 font-semibold">
                {formatDate(selected.user.createdAt)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink/45">Roles</dt>
              <dd className="mt-1">
                <RolePills roles={selected.user.roles} />
              </dd>
            </div>
          </dl>

          {!profile && (
            <div className="mt-5 rounded-[var(--radius-card)] border border-dashed border-ink/15 bg-[var(--color-raised)] p-4 text-sm text-ink/60">
              This account has no profile yet. Enrollment, course, branch and
              year will appear once the member completes their profile.
            </div>
          )}
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          <section className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-violet-deep">
              Account access
            </p>
            <h3 className="mt-2 font-display text-xl font-bold">
              {selected.user.accountStatus === "ACTIVE"
                ? "Account is active"
                : "Account is disabled"}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink/60">
              {selected.user.accountStatus === "ACTIVE"
                ? "Disabling an account stops the member from signing in. Their records stay in place."
                : "Activating the account lets the member sign in again."}
            </p>
            {isSelf && selected.user.accountStatus === "ACTIVE" && (
              <p className="mt-3 rounded-[var(--radius-card)] bg-[var(--color-raised)] p-3 text-xs font-semibold text-ink/60">
                You cannot disable your own account.
              </p>
            )}
            <button
              type="button"
              disabled={actionBusy !== null || (isSelf && selected.user.accountStatus === "ACTIVE")}
              onClick={() => void changeStatus()}
              className={`mt-4 inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-45 ${
                selected.user.accountStatus === "ACTIVE"
                  ? "border border-coral/30 text-coral hover:bg-coral/8"
                  : "bg-ink text-[var(--color-text)] hover:bg-violet-deep"
              }`}
            >
              {actionBusy === "status" ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : selected.user.accountStatus === "ACTIVE" ? (
                <Ban size={15} />
              ) : (
                <CheckCircle2 size={15} />
              )}
              {selected.user.accountStatus === "ACTIVE"
                ? "Disable account"
                : "Activate account"}
            </button>
          </section>

          <section className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-violet-deep">
              Roles
            </p>
            <h3 className="mt-2 font-display text-xl font-bold">
              Manage member roles
            </h3>
            <div className="mt-4 flex flex-wrap gap-2">
              {selected.user.roles.length === 0 ? (
                <span className="text-sm text-ink/50">No roles assigned.</span>
              ) : (
                selected.user.roles.map((roleName) => {
                  const blocked = removingSelfAdmin(roleName);
                  return (
                    <span
                      key={roleName}
                      className="inline-flex items-center gap-1.5 rounded-full bg-violet/10 py-1 pr-1.5 pl-2.5 text-xs font-semibold text-violet-deep"
                    >
                      {roleLabel(roleName)}
                      <button
                        type="button"
                        disabled={actionBusy !== null || blocked}
                        onClick={() => void removeRole(roleName)}
                        aria-label={`Remove ${roleLabel(roleName)} role`}
                        title={
                          blocked
                            ? "You cannot remove your own admin role"
                            : `Remove ${roleLabel(roleName)}`
                        }
                        className="grid size-6 place-items-center rounded-full hover:bg-violet/15 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        {actionBusy === `role-${roleName}` ? (
                          <LoaderCircle size={12} className="animate-spin" />
                        ) : (
                          <X size={13} />
                        )}
                      </button>
                    </span>
                  );
                })
              )}
            </div>
            {isSelf && selected.user.roles.includes("ROLE_ADMIN") && (
              <p className="mt-3 rounded-[var(--radius-card)] bg-[var(--color-raised)] p-3 text-xs font-semibold text-ink/60">
                You cannot remove your own admin role.
              </p>
            )}
            <form onSubmit={addRole} className="mt-4 flex flex-wrap items-end gap-2">
              <label className="grid min-w-44 flex-1 gap-1.5 text-xs font-semibold text-ink/60">
                Add a role
                <div className="relative">
                  <select
                    className={`${inputClass} w-full appearance-none pr-9`}
                    value={roleToAdd}
                    onChange={(event) => setRoleToAdd(event.target.value)}
                    disabled={actionBusy !== null || availableRoles.length === 0}
                  >
                    <option value="">
                      {availableRoles.length === 0
                        ? "All roles assigned"
                        : "Choose a role"}
                    </option>
                    {availableRoles.map((role) => (
                      <option key={role.roleId} value={role.roleId}>
                        {roleLabel(role.roleName)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={15}
                    className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink/40"
                    aria-hidden
                  />
                </div>
              </label>
              <button
                type="submit"
                disabled={actionBusy !== null || !roleToAdd}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-[var(--color-text)] hover:bg-violet-deep disabled:opacity-45"
              >
                {actionBusy === "role-add" ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : (
                  <Plus size={16} />
                )}
                Add role
              </button>
            </form>
          </section>
        </div>

        <section className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-violet-deep">
                Profile
              </p>
              <h3 className="mt-2 font-display text-xl font-bold">
                Member profile details
              </h3>
            </div>
            {profile && (
              <button
                type="button"
                onClick={() => setView("profile")}
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-ink/12 px-4 text-sm font-semibold hover:bg-ink/5"
              >
                Edit profile <ArrowUpRight size={14} />
              </button>
            )}
          </div>
          {profile ? (
            <p className="mt-3 text-sm text-ink/60">
              {profile.fullName} · {profile.enrollmentNumber} · {profile.course.name} ·{" "}
              {profile.department.name} · {profile.academicYear.name}
            </p>
          ) : (
            <p className="mt-3 text-sm text-ink/55">
              No profile has been created for this account yet.
            </p>
          )}
        </section>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-deep">
            Directory
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">
            Members
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-ink/60">
            Search member accounts, review profiles, and manage activation and
            roles.
          </p>
        </div>
        <button
          type="button"
          onClick={reloadMembers}
          disabled={loading}
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-ink/12 bg-[var(--color-raised)] px-4 text-xs font-bold disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </section>

      {message && (
        <p
          role="status"
          className="rounded-[var(--radius-card)] border border-mint/35 bg-mint/10 p-3 text-sm"
        >
          {message}
        </p>
      )}

      <section className="space-y-4 rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-4 sm:p-5">
        <form onSubmit={applySearch} className="flex flex-wrap items-end gap-2">
          <label className="grid min-w-56 flex-1 gap-1.5 text-xs font-semibold text-ink/60">
            Search members
            <input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              className={inputClass}
              placeholder="Search name, email or enrollment number"
              maxLength={150}
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-card)] bg-ink px-4 text-sm font-bold text-[var(--color-text)] hover:bg-violet-deep disabled:opacity-50"
          >
            <Search size={16} /> Search
          </button>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-card)] border border-ink/12 px-4 text-sm font-semibold hover:bg-ink/5"
          >
            Reset filters
          </button>
        </form>

        <div className="grid gap-3 border-t border-ink/8 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
            Status
            <select
              className={`${inputClass} w-full`}
              value={statusFilter}
              onChange={(event) =>
                filterChange(setStatusFilter, event.target.value)
              }
            >
              <option value="">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="DISABLED">Disabled</option>
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
            Role
            <select
              className={`${inputClass} w-full`}
              value={roleFilter}
              onChange={(event) =>
                filterChange(setRoleFilter, event.target.value)
              }
            >
              <option value="">All roles</option>
              {roles.map((role) => (
                <option key={role.roleId} value={role.roleName}>
                  {roleLabel(role.roleName)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
            Course
            <select
              className={`${inputClass} w-full`}
              value={courseFilter}
              onChange={(event) => {
                setLoading(true);
                setPageIndex(0);
                setCourseFilter(event.target.value);
                setDepartmentFilter("");
                setReloadIndex((current) => current + 1);
              }}
            >
              <option value="">All courses</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
            Branch
            <select
              className={`${inputClass} w-full`}
              value={departmentFilter}
              onChange={(event) =>
                filterChange(setDepartmentFilter, event.target.value)
              }
            >
              <option value="">All branches</option>
              {visibleDepartments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
            Year
            <select
              className={`${inputClass} w-full`}
              value={yearFilter}
              onChange={(event) =>
                filterChange(setYearFilter, event.target.value)
              }
            >
              <option value="">All years</option>
              {years.map((year) => (
                <option key={year.id} value={year.id}>
                  {year.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
            Sort by
            <select
              className={`${inputClass} w-full`}
              value={sortBy}
              onChange={(event) => {
                setLoading(true);
                setPageIndex(0);
                setSortBy(event.target.value as AdminUsersQuery["sortBy"]);
              }}
            >
              <option value="email">Email</option>
              <option value="accountStatus">Status</option>
              <option value="createdAt">Joined date</option>
              <option value="updatedAt">Updated date</option>
              <option value="id">User ID</option>
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
            Order
            <select
              className={`${inputClass} w-full`}
              value={sortOrder}
              onChange={(event) => {
                setLoading(true);
                setPageIndex(0);
                setSortOrder(event.target.value as "ASC" | "DESC");
              }}
            >
              <option value="ASC">A → Z / oldest first</option>
              <option value="DESC">Z → A / newest first</option>
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-ink/60">
            Per page
            <select
              className={`${inputClass} w-full`}
              value={pageSize}
              onChange={(event) => {
                setLoading(true);
                setPageIndex(0);
                setPageSize(Number(event.target.value));
              }}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </label>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-coral/25 bg-coral/8 p-4 text-sm text-coral"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={reloadMembers}
            className="font-bold underline"
          >
            Retry
          </button>
        </div>
      )}

      <section className="overflow-hidden rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)]">
        <div className="flex items-center justify-between border-b border-ink/8 px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-bold">Member directory</h3>
            <p className="text-xs text-ink/50">
              {pageInfo
                ? `${pageInfo.totalElements.toLocaleString("en-IN")} ${
                    pageInfo.totalElements === 1 ? "member" : "members"
                  }`
                : loading
                  ? "Loading members"
                  : "No members"}
            </p>
          </div>
          {loading && (
            <LoaderCircle size={17} className="animate-spin text-ink/45" />
          )}
        </div>

        {loading && entries.length === 0 ? (
          <p
            role="status"
            className="px-5 py-12 text-center text-sm text-ink/55"
          >
            <LoaderCircle size={17} className="mx-auto mb-2 animate-spin" />
            Loading members...
          </p>
        ) : entries.length === 0 && !error ? (
          <div className="px-5 py-14 text-center">
            <p className="font-display text-xl font-bold">No members found</p>
            <p className="mt-2 text-sm text-ink/55">
              Try a different search or clear the filters.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[58rem] text-left">
                <thead className="bg-[var(--color-raised)] text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-ink/45">
                  <tr>
                    <th className="px-5 py-3">Member</th>
                    <th className="px-5 py-3">Enrollment</th>
                    <th className="px-5 py-3">Course / branch</th>
                    <th className="px-5 py-3">Year</th>
                    <th className="px-5 py-3">Roles</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/8">
                  {entries.map((entry) => (
                    <tr key={entry.user.id} className="text-sm align-top">
                      <td className="px-5 py-4">
                        <MemberSummary entry={entry} />
                      </td>
                      <td className="px-5 py-4 text-ink/70">
                        {entry.profile?.enrollmentNumber || "—"}
                      </td>
                      <td className="px-5 py-4 text-ink/70">
                        {entry.profile ? (
                          <>
                            <span className="block">{entry.profile.course.name}</span>
                            <span className="mt-0.5 block text-xs text-ink/45">
                              {entry.profile.department.name}
                            </span>
                          </>
                        ) : (
                          <span className="text-xs text-ink/45">No profile</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-ink/70">
                        {entry.profile?.academicYear.name || "—"}
                      </td>
                      <td className="px-5 py-4">
                        <RolePills roles={entry.user.roles} />
                      </td>
                      <td className="px-5 py-4">
                        <StatusPill status={entry.user.accountStatus} />
                      </td>
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => void openMember(entry)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-ink/12 px-3 text-xs font-semibold hover:bg-ink/5"
                        >
                          View <ArrowUpRight size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-3 p-3 md:hidden">
              {entries.map((entry) => (
                <article
                  key={entry.user.id}
                  className="rounded-[var(--radius-card)] border border-ink/10 bg-[var(--color-raised)] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <MemberSummary entry={entry} />
                    <StatusPill status={entry.user.accountStatus} />
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                    <div>
                      <dt className="font-semibold text-ink/45">Enrollment</dt>
                      <dd className="mt-1 font-semibold">
                        {entry.profile?.enrollmentNumber || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink/45">Year</dt>
                      <dd className="mt-1 font-semibold">
                        {entry.profile?.academicYear.name || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink/45">Course</dt>
                      <dd className="mt-1 font-semibold">
                        {entry.profile?.course.name || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink/45">Branch</dt>
                      <dd className="mt-1 font-semibold">
                        {entry.profile?.department.name || "—"}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-ink/8 pt-3">
                    <RolePills roles={entry.user.roles} />
                    <button
                      type="button"
                      onClick={() => void openMember(entry)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-ink/12 px-3 text-xs font-semibold hover:bg-ink/5"
                    >
                      View details <ArrowUpRight size={13} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {pageInfo && pageInfo.totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/8 px-5 py-4">
            <p className="text-xs text-ink/55">
              Page {pageInfo.page + 1} of {pageInfo.totalPages} ·{" "}
              {pageInfo.totalElements.toLocaleString("en-IN")} total
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pageInfo.first || loading}
                onClick={() => {
                  setLoading(true);
                  setPageIndex((current) => Math.max(0, current - 1));
                }}
                aria-label="Previous member page"
                className="grid size-9 place-items-center rounded-full border border-ink/12 disabled:opacity-40"
              >
                <ArrowLeft size={15} />
              </button>
              <button
                type="button"
                disabled={pageInfo.last || loading}
                onClick={() => {
                  setLoading(true);
                  setPageIndex((current) => current + 1);
                }}
                aria-label="Next member page"
                className="grid size-9 place-items-center rounded-full border border-ink/12 disabled:opacity-40"
              >
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
