"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { Footer } from "@/components/footer";
import { Flashlight } from "@/components/motion/flashlight";
import { InteractiveBackground } from "@/components/interactive-background";
import { ProfileStateScreen } from "./profile-state";
import { MyQrPanel } from "./my-qr-panel";
import { ProfileRegistrationsPanel } from "./profile-registrations-panel";
import { ApiError } from "@/lib/api/client";
import {
  createProfile,
  deleteProfileImage,
  getAcademicYears,
  getCourses,
  getDepartments,
  getSpecializations,
  updateAcademicDetails,
  updateEnrollmentNumber,
  updatePhoneNumber,
  updateProfileImage,
  updateProfileName,
} from "@/lib/api/profiles";
import { getMyEventHistory, type ProfileEventHistory } from "@/lib/api/profile-events";
import type { AcademicOption, ProfileInput, UserProfile } from "@/lib/api/types";
import { useAuth } from "@/features/auth/auth-provider";
import { getMissingProfileFields } from "@/lib/profile-completeness";
import { isDemoMode } from "@/lib/demo-events";
import {
  DEMO_ACADEMIC_OPTIONS,
  DEMO_PROFILE,
  getDemoProfileHistory,
} from "@/lib/demo-profile";
import { siteData } from "@/content/site-data";

type ProfileFormState = {
  fullName: string;
  enrollmentNumber: string;
  phoneNumber: string;
  courseId: string;
  departmentId: string;
  customCourseName: string;
  customDepartmentName: string;
  specializationId: string;
  academicYearId: string;
};
type ProfileFieldErrors = Partial<
  Record<keyof ProfileFormState | "image", string>
>;

const emptyForm: ProfileFormState = {
  fullName: "",
  enrollmentNumber: "",
  phoneNumber: "",
  courseId: "",
  departmentId: "",
  customCourseName: "",
  customDepartmentName: "",
  specializationId: "",
  academicYearId: "",
};
const imageLimit = 500 * 1024;

function getForm(profile: UserProfile | null): ProfileFormState {
  if (!profile) return emptyForm;
  return {
    fullName: profile.fullName,
    enrollmentNumber: profile.enrollmentNumber,
    phoneNumber: profile.phoneNumber ?? "",
    courseId: profile.course ? String(profile.course.id) : "",
    departmentId: profile.department ? String(profile.department.id) : "",
    customCourseName: "",
    customDepartmentName: "",
    specializationId: profile.specialization
      ? String(profile.specialization.id)
      : "",
    academicYearId: profile.academicYear
      ? String(profile.academicYear.id)
      : "",
  };
}

function normalizeIndianPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return value.trim();
}

function getProfileFieldErrors(error: ApiError): ProfileFieldErrors {
  const fields: ProfileFieldErrors = {};
  for (const [rawName, message] of Object.entries(error.fieldErrors ?? {})) {
    const leaf =
      rawName
        .split(/[.[\]]/)
        .filter(Boolean)
        .at(-1) ?? rawName;
    const key = leaf.replace(/[-_](.)/g, (_, character: string) =>
      character.toUpperCase(),
    ) as keyof ProfileFormState;
    if (
      [
        "fullName",
        "enrollmentNumber",
        "courseId",
        "departmentId",
        "specializationId",
        "academicYearId",
        "image",
      ].includes(key)
    ) {
      fields[key] = message;
    }
  }
  return fields;
}

const inputClass =
  "min-h-12 w-full rounded-[2px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-sm font-medium text-[var(--color-text)] outline-none transition placeholder:text-[var(--color-muted)]/60 focus:border-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent)]/20 aria-[invalid=true]:border-[var(--color-danger)] disabled:cursor-not-allowed disabled:opacity-60";

function Field({
  label,
  children,
  hint,
  error,
  id,
  className = "",
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  error?: string;
  id?: string;
  className?: string;
}) {
  return (
    <label className={`grid gap-2 ${className}`}>
      <span className="font-mono text-[0.6rem] tracking-[0.14em] text-[var(--color-muted)] uppercase">
        {label}
      </span>
      {children}
      {hint && (
        <span className="text-xs font-normal leading-relaxed text-[var(--color-muted)]">
          {hint}
        </span>
      )}
      {error && (
        <span
          id={id ? `${id}-error` : undefined}
          role="alert"
          className="text-xs font-semibold text-[var(--color-danger)]"
        >
          {error}
        </span>
      )}
    </label>
  );
}

function Group({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-5 border-t border-[var(--color-border)] py-8 first:border-t-0 first:pt-0">
      <div>
        <h2
          className="text-2xl leading-tight font-light text-[var(--color-text)] sm:text-3xl"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          {title}
        </h2>
        <p className="mt-2 max-w-[32rem] text-sm leading-relaxed text-[var(--color-muted)]">
          {intro}
        </p>
      </div>
      <div className="grid content-start gap-5 sm:grid-cols-2">
        {children}
      </div>
    </div>
  );
}

function SelectField({
  label,
  id,
  value,
  options,
  onChange,
  disabled,
  placeholder,
  error,
  hint,
  required = true,
}: {
  label: string;
  id: keyof ProfileFormState;
  value: string;
  options: AcademicOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder: string;
  error?: string;
  hint?: string;
  required?: boolean;
}) {
  return (
    <Field id={id} label={label} error={error} hint={hint}>
      <select
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={inputClass}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        required={required}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function ProfileWorkspace({ previewMode = false }: { previewMode?: boolean }) {
  const { accountLoading, profileReady, status } = useAuth();
  if (!previewMode && (status === "loading" || accountLoading || !profileReady)) {
    return <ProfileStateScreen message="Preparing your account workspace…" />;
  }
  return <ProfileWorkspaceContent previewMode={previewMode} />;
}

function ProfileWorkspaceContent({ previewMode = false }: { previewMode?: boolean }) {
  const auth = useAuth();
  const {
    user,
    applicationUser,
    profileLoading,
    profileError,
    authError,
    refreshProfile,
  } = auth;
  const demoPreview = previewMode && isDemoMode();
  const profile = auth.profile ?? (demoPreview ? DEMO_PROFILE : null);
  const displayEmail = user?.email ?? (demoPreview ? "demo.student@amity.edu" : "");
  const displayName = profile?.fullName ?? (displayEmail || "OSCode member");

  const [form, setForm] = useState<ProfileFormState>(() => getForm(profile));
  const [savedDemoForm, setSavedDemoForm] = useState<ProfileFormState>(() =>
    getForm(profile),
  );
  const [courses, setCourses] = useState<AcademicOption[]>(() =>
    demoPreview ? DEMO_ACADEMIC_OPTIONS.courses : [],
  );
  const [departments, setDepartments] = useState<AcademicOption[]>(() =>
    demoPreview ? DEMO_ACADEMIC_OPTIONS.departments : [],
  );
  const [specializations, setSpecializations] = useState<AcademicOption[]>([]);
  const [specializationOptionsError, setSpecializationOptionsError] = useState<
    string | null
  >(null);
  const [academicYears, setAcademicYears] = useState<AcademicOption[]>(() =>
    demoPreview ? DEMO_ACADEMIC_OPTIONS.years : [],
  );
  const isOtherCourse = /^other$/i.test(
    courses.find((item) => String(item.id) === form.courseId)?.name ?? "",
  );
  const isOtherDepartment = /^other$/i.test(
    departments.find((item) => String(item.id) === form.departmentId)?.name ??
      "",
  );
  const needsCustomDepartment = isOtherCourse || isOtherDepartment;
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ProfileFieldErrors>({});
  const [image, setImage] = useState<File | null>(null);
  const [history, setHistory] = useState<ProfileEventHistory>({
    upcoming: [],
    past: [],
    failed: 0,
  });
  const [historyLoading, setHistoryLoading] = useState(() => !previewMode);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyKey, setHistoryKey] = useState(0);
  const [deletionCopied, setDeletionCopied] = useState(false);
  const formHasValues = Object.values(form).some((value) => value.length > 0);

  useEffect(() => {
    if (previewMode) return;
    let active = true;
    void Promise.all([getCourses(), getAcademicYears()])
      .then(([courseOptions, yearOptions]) => {
        if (!active) return;
        setCourses(courseOptions);
        setAcademicYears(yearOptions);
      })
      .catch((reason: unknown) => {
        if (active)
          setOptionsError(
            reason instanceof Error
              ? reason.message
              : "Could not load academic options.",
          );
      });
    return () => {
      active = false;
    };
  }, [previewMode]);

  useEffect(() => {
    if (previewMode || !form.courseId) return;
    let active = true;
    void getDepartments(Number(form.courseId))
      .then((options) => {
        if (active) setDepartments(options);
      })
      .catch((reason: unknown) => {
        if (active)
          setOptionsError(
            reason instanceof Error
              ? reason.message
              : "Could not load branches.",
          );
      });
    return () => {
      active = false;
    };
  }, [form.courseId, previewMode]);

  useEffect(() => {
    if (previewMode || !form.departmentId) return;
    let active = true;
    void getSpecializations(Number(form.departmentId))
      .then((options) => {
        if (active) {
          setSpecializations(options);
          setSpecializationOptionsError(null);
        }
      })
      .catch((reason: unknown) => {
        if (active)
          setSpecializationOptionsError(
            reason instanceof Error
              ? reason.message
              : "Could not load specializations.",
          );
      });
    return () => {
      active = false;
    };
  }, [form.departmentId, previewMode]);

  useEffect(() => {
    if (!demoPreview) return;
    const timer = window.setTimeout(() => {
      setHistory(getDemoProfileHistory());
    }, 0);
    return () => window.clearTimeout(timer);
  }, [demoPreview]);

  useEffect(() => {
    if (previewMode || !auth.profile) return;
    let active = true;
    void getMyEventHistory()
      .then((result) => {
        if (!active) return;
        setHistory(result);
        setHistoryError(null);
      })
      .catch((reason: unknown) => {
        if (active)
          setHistoryError(
            reason instanceof Error
              ? reason.message
              : "Your registrations could not be loaded.",
          );
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [auth.profile, historyKey, previewMode]);

  function setField<K extends keyof ProfileFormState>(
    key: K,
    value: ProfileFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
    setMessage(null);
    setError(null);
  }

  function chooseImage(file: File | null) {
    setImage(null);
    setError(null);
    setFieldErrors((current) => {
      const next = { ...current };
      delete next.image;
      return next;
    });
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setFieldErrors((current) => ({
        ...current,
        image: "Choose a JPEG, PNG, or WebP image.",
      }));
      return;
    }
    if (file.size > imageLimit) {
      setFieldErrors((current) => ({
        ...current,
        image: "The profile image must be 500 KB or smaller.",
      }));
      return;
    }
    setImage(file);
  }

  function toPayload(): ProfileInput {
    return {
      fullName: form.fullName.trim(),
      enrollmentNumber: form.enrollmentNumber.trim(),
      phoneNumber: normalizeIndianPhone(form.phoneNumber),
      courseId: Number(form.courseId),
      departmentId: Number(form.departmentId),
      customCourseName: /^other$/i.test(
        courses.find((item) => String(item.id) === form.courseId)?.name ?? "",
      ) ? form.customCourseName.trim() : undefined,
      customDepartmentName: needsCustomDepartment
        ? form.customDepartmentName.trim()
        : undefined,
      specializationId: form.specializationId
        ? Number(form.specializationId)
        : null,
      academicYearId: Number(form.academicYearId),
    };
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (previewMode) {
      setSavedDemoForm(form);
      setError(null);
      setMessage("Sample profile changes saved locally.");
      return;
    }
    setBusy(true);
    setError(null);
    setFieldErrors({});
    setMessage(null);
    let changed = false;
    try {
      if (!profile) {
        const createdProfile = await createProfile(
          toPayload(),
          image ?? undefined,
        );
        changed = true;
        setForm(getForm(createdProfile));
        await refreshProfile();
        setImage(null);
        setMessage("Your OSCode profile is ready.");
        return;
      }

      if (form.fullName.trim() !== profile.fullName) {
        await updateProfileName(form.fullName.trim());
        changed = true;
      }
      if (
        !profile.enrollmentNumber?.trim() &&
        form.enrollmentNumber.trim() !== profile.enrollmentNumber
      ) {
        await updateEnrollmentNumber(form.enrollmentNumber.trim());
        changed = true;
      }
      const nextPhone = normalizeIndianPhone(form.phoneNumber);
      if (nextPhone !== (profile.phoneNumber ?? "")) {
        await updatePhoneNumber(nextPhone);
        changed = true;
      }
      const nextAcademic = toPayload();
      if (
        nextAcademic.courseId !== profile.course?.id ||
        nextAcademic.departmentId !== profile.department?.id ||
        nextAcademic.specializationId !== (profile.specialization?.id ?? null) ||
        nextAcademic.academicYearId !== profile.academicYear?.id
      ) {
        await updateAcademicDetails(nextAcademic);
        changed = true;
      }
      if (changed) await refreshProfile();
      setMessage(
        changed ? "Profile changes saved." : "Your profile is up to date.",
      );
    } catch (reason) {
      if (reason instanceof ApiError && reason.fieldErrors) {
        const mapped = getProfileFieldErrors(reason);
        setFieldErrors(mapped);
        setError(
          Object.keys(mapped).length
            ? "Please correct the highlighted fields and try again."
            : reason.message,
        );
      } else if (
        reason instanceof ApiError &&
        reason.status === 409 &&
        /enroll/i.test(`${reason.code ?? ""} ${reason.message}`)
      ) {
        setFieldErrors({ enrollmentNumber: reason.message });
        setError(null);
      } else {
        setError(
          reason instanceof Error
            ? reason.message
            : "Your profile could not be saved.",
        );
      }
      if (changed || (reason instanceof ApiError && reason.status === 409))
        await refreshProfile().catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }

  async function uploadImage() {
    if (!image || previewMode) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await updateProfileImage(image);
      await refreshProfile();
      setImage(null);
      setFieldErrors((current) => {
        const next = { ...current };
        delete next.image;
        return next;
      });
      setMessage("Profile image updated.");
    } catch (reason) {
      if (reason instanceof ApiError && reason.fieldErrors) {
        const mapped = getProfileFieldErrors(reason);
        setFieldErrors(mapped);
        setError(
          Object.keys(mapped).length
            ? "Please correct the highlighted fields and try again."
            : reason.message,
        );
      } else {
        setError(
          reason instanceof Error
            ? reason.message
            : "The profile image could not be uploaded.",
        );
      }
    } finally {
      setBusy(false);
    }
  }

  async function removeImage() {
    if (previewMode) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await deleteProfileImage();
      await refreshProfile();
      setMessage("Profile image removed.");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "The profile image could not be removed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function copyDeletionRequest() {
    const text = `Please delete my OSCode account.\nName: ${profile?.fullName ?? ""}\nAccount email: ${displayEmail}\nEnrollment number: ${profile?.enrollmentNumber ?? ""}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const area = document.createElement("textarea");
        area.value = text;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      }
      setDeletionCopied(true);
    } catch {
      setDeletionCopied(false);
    }
  }

  const dirty = previewMode
    ? JSON.stringify(form) !== JSON.stringify(savedDemoForm)
    : profile
      ? JSON.stringify(form) !== JSON.stringify(getForm(profile))
      : formHasValues;
  const formVisible =
    previewMode ||
    (applicationUser?.accountStatus === "ACTIVE" &&
      (!profileError || Boolean(profile) || formHasValues));
  const initial = displayName.slice(0, 1).toUpperCase();
  const academic = profile
    ? [
        profile.course?.name,
        profile.department?.name,
        profile.specialization?.name,
        profile.academicYear?.name,
      ].filter((item): item is string => Boolean(item))
    : [];
  const joined = profile ? new Date(profile.createdAt) : null;
  const memberSince =
    joined && !Number.isNaN(joined.getTime())
      ? new Intl.DateTimeFormat("en-IN", {
          month: "long",
          year: "numeric",
        }).format(joined)
      : null;
  const statusOk = previewMode || applicationUser?.accountStatus === "ACTIVE";
  const missingRequired = profile ? getMissingProfileFields(profile) : [];
  const contactEmail = siteData.contactEmail;
  const deletionMailto = contactEmail
    ? `mailto:${contactEmail}?subject=${encodeURIComponent(
        "OSCode account deletion request",
      )}&body=${encodeURIComponent(
        `Please delete my OSCode account.\nName: ${profile?.fullName ?? ""}\nAccount email: ${displayEmail}`,
      )}`
    : null;

  return (
    <>
      <main
        id="main"
        className="mobile-light relative isolate overflow-x-clip bg-[var(--color-background)] text-[var(--color-text)]"
      >
        <InteractiveBackground />
        <Flashlight className="z-0" />
        <div className="relative z-10 mx-auto max-w-[84rem] px-4 pt-28 pb-20 sm:px-10 sm:pt-32">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex min-h-10 items-center gap-2 rounded-[2px] border border-[var(--color-border)] px-3.5 text-[0.6rem] font-semibold tracking-[0.16em] text-[var(--color-text)] uppercase transition-colors hover:border-[var(--color-text)]"
            >
              <ArrowLeft size={14} aria-hidden /> Home
            </Link>
          </div>

          <header className="mt-8 grid gap-8 border-b border-[var(--color-border)] pb-8 lg:grid-cols-12 lg:items-end">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center lg:col-span-8">
              <div className="relative grid size-24 shrink-0 place-items-center overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface)] text-4xl font-light text-[var(--color-accent)] sm:size-28">
                {profile?.avatarUrl ? (
                  <Image
                    src={profile.avatarUrl}
                    alt={`${profile.fullName} profile image`}
                    width={128}
                    height={128}
                    unoptimized
                    className="size-full object-cover"
                  />
                ) : (
                  <span
                    aria-hidden
                    style={{ fontFamily: "var(--font-serif)" }}
                  >
                    {initial}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="font-mono text-[0.62rem] tracking-[0.18em] text-[var(--color-accent)] uppercase">
                  {profile ? "Your OSCode profile" : "Welcome to OSCode"}
                </p>
                <h1
                  className="mt-3 text-[clamp(2.6rem,1.8rem+4vw,5.2rem)] leading-[0.92] font-light text-[var(--color-text)] [text-wrap:balance]"
                  style={{ fontFamily: "var(--font-serif)" }}
                >
                  {profile ? profile.fullName : "Create your profile."}
                </h1>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[var(--color-muted)]">
                  {displayEmail && <span className="break-all">{displayEmail}</span>}
                  <span className="inline-flex items-center gap-2 border border-[var(--color-border)] px-2.5 py-1 font-mono text-[0.58rem] tracking-[0.12em] text-[var(--color-text)] uppercase">
                    <span
                      aria-hidden
                      className={`size-1.5 rounded-full ${
                        statusOk ? "bg-[var(--color-accent)]" : "bg-[var(--color-danger)]"
                      }`}
                    />
                    {previewMode
                      ? "Demo preview"
                      : applicationUser?.accountStatus
                        ? statusOk
                          ? "Active account"
                          : "Disabled account"
                        : "Checking account"}
                  </span>
                  {memberSince && (
                    <span className="font-mono text-[0.6rem] tracking-[0.08em] uppercase">
                      Member since {memberSince}
                    </span>
                  )}
                </div>
                {academic.length > 0 && (
                  <p className="mt-3 text-sm text-[var(--color-muted)]">
                    {academic.join(" · ")}
                  </p>
                )}
              </div>
            </div>
          </header>

          {demoPreview && (
            <div
              role="status"
              className="mt-6 border border-[var(--color-accent)]/30 px-4 py-3"
            >
              <p className="font-mono text-[0.6rem] tracking-[0.16em] text-[var(--color-accent)] uppercase">
                Demo preview · local only · nothing is saved
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted)]">
                Sample profile, registrations and attendance states for review.
              </p>
            </div>
          )}

          {authError && !demoPreview && (
            <div
              role="alert"
              className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 p-5 text-sm text-[var(--color-text)]"
            >
              <span>{authError}</span>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="font-semibold underline underline-offset-4"
              >
                Retry account access
              </button>
            </div>
          )}
          {profileError && !demoPreview && (
            <div
              role="alert"
              className="mt-6 flex flex-wrap items-center justify-between gap-3 border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 p-5 text-sm text-[var(--color-text)]"
            >
              <span>{profileError}</span>
              <button
                type="button"
                onClick={() => void refreshProfile()}
                className="font-semibold underline underline-offset-4"
              >
                Try again
              </button>
            </div>
          )}
          {optionsError && (
            <div
              role="alert"
              className="mt-6 flex flex-wrap items-center justify-between gap-3 border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 p-5 text-sm text-[var(--color-text)]"
            >
              <span>{optionsError}</span>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="font-semibold underline underline-offset-4"
              >
                Reload options
              </button>
            </div>
          )}
          {missingRequired.length > 0 && (
            <div
              role="alert"
              className="mt-6 border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 p-5 text-sm text-[var(--color-text)]"
            >
              Complete your profile to finish signing up. Missing:{" "}
              {missingRequired.join(", ")}.
            </div>
          )}
          {profileLoading && (
            <p
              role="status"
              className="mt-4 inline-flex items-center gap-2 text-sm text-[var(--color-muted)]"
            >
              <RefreshCw size={14} className="animate-spin" /> Loading your
              details
            </p>
          )}
          {!formVisible && (message || error) && (
            <p
              role={error ? "alert" : "status"}
              className={`mt-6 border p-5 text-sm ${
                error
                  ? "border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 text-[var(--color-text)]"
                  : "border-[var(--color-accent)]/40 text-[var(--color-text)]"
              }`}
            >
              {error ?? message}
            </p>
          )}

          <div className="mt-12">
            <ProfileRegistrationsPanel
            upcoming={history.upcoming}
            past={history.past}
            loading={historyLoading && Boolean(profile)}
            error={historyError}
            failedCount={history.failed}
            onRetry={() => {
              setHistoryLoading(true);
              setHistoryKey((value) => value + 1);
            }}
            onCancelled={(eventId) => {
              setHistory((current) => ({
                ...current,
                upcoming: current.upcoming.filter(
                  (item) => item.event.eventId !== eventId,
                ),
              }));
            }}
            previewMode={previewMode}
          />
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-5">
              <MyQrPanel
                enabled={!previewMode && auth.status === "authenticated"}
              />
            </div>
          </div>

          <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-14">
            <section className="min-w-0 lg:col-span-8">
              <div className="border border-[var(--color-border)] bg-[var(--color-surface)] p-5 text-sm text-[var(--color-text)]">
                <p className="font-mono text-[0.6rem] tracking-[0.16em] text-[var(--color-accent)] uppercase">
                  What we collect and why
                </p>
                <p className="mt-2 leading-relaxed text-[var(--color-muted)]">
                  We collect your full name, enrollment number, branch/course,
                  academic year, and optional photo to verify student
                  membership, manage event registrations, and check you in at
                  events. Enrollment numbers are never shown publicly.
                </p>
              </div>

              {formVisible && (
                <form onSubmit={save} className="mt-8">
                  <Group
                    title={profile ? "About you" : "Tell us about you"}
                    intro="How the OSCode community knows you."
                  >
                    <Field
                      id="fullName"
                      label="Full name"
                      error={fieldErrors.fullName}
                      className="sm:col-span-2"
                    >
                      <input
                        id="fullName"
                        aria-invalid={Boolean(fieldErrors.fullName)}
                        aria-describedby={
                          fieldErrors.fullName ? "fullName-error" : undefined
                        }
                        className={inputClass}
                        value={form.fullName}
                        onChange={(event) =>
                          setField("fullName", event.target.value)
                        }
                        required
                        maxLength={120}
                        autoComplete="name"
                      />
                    </Field>
                    <Field
                      id="enrollmentNumber"
                      label="Enrollment number"
                      className="sm:col-span-2"
                      hint={
                        profile?.enrollmentNumber?.trim()
                          ? "Saved. Enrollment number can only be changed by an admin."
                          : "Must be unique within OSCode. Once saved it cannot be edited by you."
                      }
                      error={fieldErrors.enrollmentNumber}
                    >
                      <input
                        id="enrollmentNumber"
                        aria-invalid={Boolean(fieldErrors.enrollmentNumber)}
                        aria-describedby={
                          fieldErrors.enrollmentNumber
                            ? "enrollmentNumber-error"
                            : undefined
                        }
                        className={inputClass}
                        value={form.enrollmentNumber}
                        onChange={(event) =>
                          setField("enrollmentNumber", event.target.value)
                        }
                        required
                        maxLength={80}
                        disabled={Boolean(profile?.enrollmentNumber?.trim())}
                      />
                    </Field>
                    <Field
                      id="phoneNumber"
                      label="Phone number"
                      className="sm:col-span-2"
                      hint="Use a 10-digit Indian mobile number."
                      error={fieldErrors.phoneNumber}
                    >
                      <input
                        id="phoneNumber"
                        aria-invalid={Boolean(fieldErrors.phoneNumber)}
                        aria-describedby={
                          fieldErrors.phoneNumber
                            ? "phoneNumber-error"
                            : undefined
                        }
                        className={inputClass}
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={form.phoneNumber}
                        onChange={(event) =>
                          setField("phoneNumber", event.target.value)
                        }
                        placeholder="+91 9876543210"
                        required
                        maxLength={25}
                      />
                    </Field>
                  </Group>

                  <Group
                    title="Where you study"
                    intro="Your course, branch and year help OSCode place you with the right people."
                  >
                    <SelectField
                      id="courseId"
                      label="Course"
                      value={form.courseId}
                      options={profile?.course && !courses.some((c) => c.id === profile.course.id)
                        ? [...courses, profile.course]
                        : courses}
                      placeholder="Choose a course"
                      error={fieldErrors.courseId}
                      onChange={(value) => {
                        setForm((current) => ({
                          ...current,
                          courseId: value,
                          departmentId: "",
                          specializationId: "",
                        }));
                        setFieldErrors((current) => {
                          const next = { ...current };
                          delete next.courseId;
                          delete next.departmentId;
                          delete next.specializationId;
                          return next;
                        });
                        setSpecializationOptionsError(null);
                        setError(null);
                      }}
                    />
                    {isOtherCourse && (
                      <Field
                        id="customCourseName"
                        label="Enter your course"
                        error={fieldErrors.customCourseName}
                      >
                        <input
                          id="customCourseName"
                          className={inputClass}
                          value={form.customCourseName}
                          onChange={(event) =>
                            setField("customCourseName", event.target.value)
                          }
                          placeholder="e.g. BBA, B.Ed, Diploma"
                          required
                          maxLength={100}
                        />
                      </Field>
                    )}
                    <SelectField
                      id="departmentId"
                      label="Branch"
                      value={form.departmentId}
                      options={form.courseId ? departments : []}
                      placeholder={
                        form.courseId
                          ? "Choose a branch"
                          : "Choose a course first"
                      }
                      error={fieldErrors.departmentId}
                      disabled={!form.courseId}
                      onChange={(value) => {
                        setForm((current) => ({
                          ...current,
                          departmentId: value,
                          specializationId: "",
                        }));
                        setFieldErrors((current) => {
                          const next = { ...current };
                          delete next.departmentId;
                          delete next.specializationId;
                          return next;
                        });
                        setSpecializationOptionsError(null);
                        setError(null);
                      }}
                    />
                    {needsCustomDepartment && (
                      <Field
                        id="customDepartmentName"
                        label="Enter your department or branch"
                        error={fieldErrors.customDepartmentName}
                      >
                        <input
                          id="customDepartmentName"
                          className={inputClass}
                          value={form.customDepartmentName}
                          onChange={(event) =>
                            setField("customDepartmentName", event.target.value)
                          }
                          placeholder="e.g. General, Management"
                          required
                          maxLength={150}
                        />
                      </Field>
                    )}
                    <SelectField
                      id="specializationId"
                      label="Specialization (optional)"
                      value={form.specializationId}
                      options={form.departmentId ? specializations : []}
                      placeholder={
                        form.departmentId
                          ? "No specialization"
                          : "Choose a branch first"
                      }
                      error={fieldErrors.specializationId}
                      hint={
                        specializationOptionsError
                          ? form.specializationId
                            ? "Specialization choices could not load. Your current selection can still be saved."
                            : "Specialization choices could not load. You can continue without one."
                          : undefined
                      }
                      disabled={!form.departmentId}
                      required={false}
                      onChange={(value) => setField("specializationId", value)}
                    />
                    <SelectField
                      id="academicYearId"
                      label="Academic year"
                      value={form.academicYearId}
                      options={academicYears}
                      placeholder="Choose an academic year"
                      error={fieldErrors.academicYearId}
                      onChange={(value) => setField("academicYearId", value)}
                    />
                  </Group>

                  {!profile && (
                    <Group
                      title="Your photo"
                      intro="Optional. You can change it any time after your profile is created."
                    >
                      <Field
                        id="image"
                        label="Profile image (optional)"
                        hint="JPEG, PNG, or WebP · up to 500 KB"
                        error={fieldErrors.image}
                        className="sm:col-span-2"
                      >
                        <input
                          id="image"
                          aria-invalid={Boolean(fieldErrors.image)}
                          aria-describedby={
                            fieldErrors.image ? "image-error" : undefined
                          }
                          className={`${inputClass} py-2 file:mr-4 file:border-0 file:bg-[var(--color-text)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[var(--color-background)]`}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(event) =>
                            chooseImage(event.target.files?.[0] ?? null)
                          }
                        />
                      </Field>
                    </Group>
                  )}

                  <div className="mt-8 border border-[var(--color-border)] bg-[var(--color-background)] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p
                          role={error ? "alert" : "status"}
                          className={`min-w-0 flex-1 text-sm ${
                            error
                              ? "text-[var(--color-danger)]"
                              : message
                                ? "text-[var(--color-accent)]"
                                : "text-[var(--color-muted)]"
                          }`}
                        >
                          {error ??
                            message ??
                            (dirty
                              ? "You have unsaved changes."
                              : profile
                                ? "Everything is up to date."
                                : "Fill in your details to get started.")}
                          {image && !profile && (
                            <span className="ml-2 font-mono text-xs">
                              {image.name} selected
                            </span>
                          )}
                        </p>
                        <button
                          type="submit"
                          disabled={
                            busy ||
                            !dirty ||
                            (!previewMode && profileLoading) ||
                            Boolean(optionsError)
                          }
                          className="inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-[var(--color-text)] bg-[var(--color-text)] px-5 text-[0.62rem] font-semibold tracking-[0.18em] text-[var(--color-background)] uppercase transition-colors hover:bg-[var(--color-text)] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {busy
                            ? "Saving…"
                            : profile
                              ? "Save profile"
                              : "Create profile"}
                          <ArrowUpRight size={15} aria-hidden />
                        </button>
                      </div>
                    </div>
                </form>
              )}
            </section>

            <aside className="min-w-0 space-y-5 lg:col-span-4">
              <section
                aria-label="Profile image"
                className="border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
              >
                <p className="font-mono text-[0.62rem] tracking-[0.16em] text-[var(--color-accent)] uppercase">
                  Profile image
                </p>
                {profile ? (
                  <>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
                      JPEG, PNG or WebP, up to 500 KB.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <label
                        className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[2px] border border-[var(--color-border)] px-3.5 text-[0.6rem] font-semibold tracking-[0.14em] text-[var(--color-text)] uppercase transition-colors hover:border-[var(--color-text)] ${
                          previewMode ? "pointer-events-none opacity-50" : ""
                        }`}
                      >
                        <Upload size={14} aria-hidden />
                        {profile.avatarUrl ? "Replace" : "Upload"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          aria-invalid={Boolean(fieldErrors.image)}
                          aria-describedby={
                            fieldErrors.image ? "avatar-image-error" : undefined
                          }
                          onChange={(event) =>
                            chooseImage(event.target.files?.[0] ?? null)
                          }
                        />
                      </label>
                      {profile.avatarUrl && (
                        <button
                          type="button"
                          disabled={busy || previewMode}
                          onClick={() => void removeImage()}
                          className="inline-flex min-h-10 items-center gap-2 rounded-[2px] border border-[var(--color-border)] px-3.5 text-[0.6rem] font-semibold tracking-[0.14em] text-[var(--color-text)] uppercase transition-colors hover:border-[var(--color-danger)] hover:text-[var(--color-danger)] disabled:opacity-50"
                        >
                          <Trash2 size={14} aria-hidden /> Remove
                        </button>
                      )}
                    </div>
                    {fieldErrors.image && (
                      <p
                        id="avatar-image-error"
                        role="alert"
                        className="mt-3 text-xs font-semibold text-[var(--color-danger)]"
                      >
                        {fieldErrors.image}
                      </p>
                    )}
                    {image && (
                      <div className="mt-4 flex flex-wrap items-center gap-3 border border-[var(--color-border)] p-3">
                        <p className="min-w-0 flex-1 truncate font-mono text-xs text-[var(--color-muted)]">
                          {image.name}
                        </p>
                        <button
                          type="button"
                          disabled={busy || previewMode}
                          onClick={() => void uploadImage()}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-accent)] underline-offset-4 hover:underline disabled:opacity-50"
                        >
                          Upload image <ArrowUpRight size={13} aria-hidden />
                        </button>
                      </div>
                    )}
                    {previewMode && (
                      <p className="mt-3 text-xs text-[var(--color-muted)]">
                        Image upload is disabled in preview.
                      </p>
                    )}
                  </>
                ) : (
                  <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
                    You can add a photo while creating your profile.
                  </p>
                )}
              </section>


              <section
                aria-label="Account actions"
                className="border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
              >
                <p className="font-mono text-[0.62rem] tracking-[0.16em] text-[var(--color-accent)] uppercase">
                  Account
                </p>
                <div className="mt-3 border-t border-[var(--color-border)] pt-4">
                  <p className="text-sm font-semibold text-[var(--color-text)]">
                    Request account deletion
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted)]">
                    {deletionMailto
                      ? "Send a deletion request to the chapter team with your account email."
                      : "Ask the chapter team to delete your account and include your account email below."}
                  </p>
                  {displayEmail && (
                    <p className="mt-2 break-all font-mono text-[0.65rem] text-[var(--color-text)]">
                      {displayEmail}
                    </p>
                  )}
                  {deletionMailto ? (
                    <a
                      href={deletionMailto}
                      className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-[2px] border border-[var(--color-border)] px-3.5 text-[0.6rem] font-semibold tracking-[0.14em] text-[var(--color-text)] uppercase transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                    >
                      Email deletion request
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void copyDeletionRequest()}
                      className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-[2px] border border-[var(--color-border)] px-3.5 text-[0.6rem] font-semibold tracking-[0.14em] text-[var(--color-text)] uppercase transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                    >
                      {deletionCopied ? (
                        <Check size={14} aria-hidden />
                      ) : (
                        <Copy size={14} aria-hidden />
                      )}
                      {deletionCopied
                        ? "Request copied"
                        : "Copy deletion request"}
                    </button>
                  )}
                </div>
              </section>
            </aside>
          </div>


        </div>
      </main>
      <Footer />
    </>
  );
}
