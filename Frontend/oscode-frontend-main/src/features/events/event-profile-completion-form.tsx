"use client";

import { useEffect, useState, type FormEvent } from "react";
import { LoaderCircle, RotateCcw, UserRoundPlus } from "lucide-react";
import { useAuth } from "@/features/auth/auth-provider";
import { ApiError } from "@/lib/api/client";
import {
  createProfile,
  getAcademicYears,
  getCourses,
  getDepartments,
  updateAcademicDetails,
  updateEnrollmentNumber,
  updatePhoneNumber,
  updateProfileName,
} from "@/lib/api/profiles";
import type { AcademicOption, UserProfile } from "@/lib/api/types";
import { getMissingProfileFields } from "@/lib/profile-completeness";

type Fields = {
  fullName: string;
  enrollmentNumber: string;
  phoneNumber: string;
  courseId: string;
  departmentId: string;
  customCourseName: string;
  customDepartmentName: string;
  academicYearId: string;
};

function fieldsFromProfile(profile: UserProfile | null): Fields {
  return {
    fullName: profile?.fullName ?? "",
    enrollmentNumber: profile?.enrollmentNumber ?? "",
    phoneNumber: profile?.phoneNumber ?? "",
    courseId: profile?.course ? String(profile.course.id) : "",
    departmentId: profile?.department ? String(profile.department.id) : "",
    customCourseName: "",
    customDepartmentName: "",
    academicYearId: profile?.academicYear
      ? String(profile.academicYear.id)
      : "",
  };
}

const inputClass =
  "min-h-11 w-full rounded-[2px] border border-[var(--color-text)]/15 bg-[var(--color-surface)] px-3.5 text-sm text-[var(--color-text)] outline-none placeholder:text-[var(--color-muted)]/60 focus:border-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent)]/20 disabled:opacity-60";

function fieldErrors(error: ApiError) {
  const errors: Record<string, string> = {};
  for (const [path, message] of Object.entries(error.fieldErrors ?? {})) {
    const field = path
      .split(/[.[\]]/)
      .filter(Boolean)
      .at(-1)
      ?.replace(/[-_](.)/g, (_, character: string) => character.toUpperCase());
    if (field) errors[field] = message;
  }
  return errors;
}

function normalizeIndianPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return value.trim();
}

/**
 * Collects only the profile details missing from the signed-in user's record.
 * Used both for first sign-in onboarding and inline event registration.
 */
export function EventProfileCompletionForm({
  onComplete,
  purpose = "continue",
}: {
  onComplete: () => void;
  purpose?: string;
}) {
  const { profile: existingProfile, refreshProfile } = useAuth();
  const missing = getMissingProfileFields(existingProfile);
  const needsName = missing.includes("name");
  const needsEnrollment = missing.includes("enrollment number");
  const needsPhone = missing.includes("phone number");
  const needsBranch = missing.includes("branch / course");
  const needsYear = missing.includes("year");

  const [fields, setFields] = useState<Fields>(() =>
    fieldsFromProfile(existingProfile),
  );
  const [courses, setCourses] = useState<AcademicOption[]>([]);
  const [departments, setDepartments] = useState<AcademicOption[]>([]);
  const [departmentsForCourse, setDepartmentsForCourse] = useState<
    string | null
  >(null);
  const [academicYears, setAcademicYears] = useState<AcademicOption[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [optionsRevision, setOptionsRevision] = useState(0);
  const currentDepartments =
    fields.courseId === departmentsForCourse ? departments : [];
  const selectedCourse = courses.find(
    (item) => String(item.id) === fields.courseId,
  );
  const isOtherCourse = /^other$/i.test(selectedCourse?.name ?? "");
  const isOtherDepartment = /^other$/i.test(
    currentDepartments.find((item) => String(item.id) === fields.departmentId)
      ?.name ?? "",
  );
  const needsCustomDepartment = isOtherCourse || isOtherDepartment;

  useEffect(() => {
    let active = true;
    void Promise.all([getCourses(), getAcademicYears()])
      .then(([courseOptions, yearOptions]) => {
        if (!active) return;
        setCourses(courseOptions);
        setAcademicYears(yearOptions);
      })
      .catch((cause: unknown) => {
        if (active)
          setOptionsError(
            cause instanceof Error
              ? cause.message
              : "Academic options could not be loaded.",
          );
      })
      .finally(() => {
        if (active) setOptionsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [optionsRevision]);

  useEffect(() => {
    if (!fields.courseId) return;
    let active = true;
    const courseId = fields.courseId;
    void getDepartments(Number(courseId))
      .then((items) => {
        if (active) {
          setDepartments(items);
          setDepartmentsForCourse(courseId);
        }
      })
      .catch((cause: unknown) => {
        if (active)
          setOptionsError(
            cause instanceof Error
              ? cause.message
              : "Departments could not be loaded.",
          );
      });
    return () => {
      active = false;
    };
  }, [fields.courseId, optionsRevision]);

  function setField<K extends keyof Fields>(key: K, value: Fields[K]) {
    setFields((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
    setError(null);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setErrors({});
    try {
      const phoneNumber = normalizeIndianPhone(fields.phoneNumber);
      if (!existingProfile) {
        await createProfile({
          fullName: fields.fullName.trim(),
          enrollmentNumber: fields.enrollmentNumber.trim(),
          phoneNumber,
          courseId: Number(fields.courseId),
          departmentId: Number(fields.departmentId),
          customCourseName: isOtherCourse
            ? fields.customCourseName.trim()
            : undefined,
          customDepartmentName: needsCustomDepartment
            ? fields.customDepartmentName.trim()
            : undefined,
          specializationId: null,
          academicYearId: Number(fields.academicYearId),
        });
      } else {
        if (
          needsName &&
          fields.fullName.trim() !== existingProfile.fullName
        ) {
          await updateProfileName(fields.fullName.trim());
        }
        if (
          needsEnrollment &&
          fields.enrollmentNumber.trim() !== existingProfile.enrollmentNumber
        ) {
          await updateEnrollmentNumber(fields.enrollmentNumber.trim());
        }
        if (
          needsPhone &&
          phoneNumber !== existingProfile.phoneNumber
        ) {
          await updatePhoneNumber(phoneNumber);
        }
        if (needsBranch || needsYear) {
          await updateAcademicDetails({
            courseId: Number(fields.courseId),
            departmentId: Number(fields.departmentId),
            specializationId: existingProfile.specialization?.id ?? null,
            academicYearId: Number(fields.academicYearId),
            customCourseName: isOtherCourse
              ? fields.customCourseName.trim()
              : undefined,
            customDepartmentName: needsCustomDepartment
              ? fields.customDepartmentName.trim()
              : undefined,
          });
        }
      }
      await refreshProfile().catch(() => undefined);
      onComplete();
    } catch (cause) {
      if (cause instanceof ApiError && cause.fieldErrors) {
        const mapped = fieldErrors(cause);
        setErrors(mapped);
        setError(
          Object.keys(mapped).length
            ? "Please correct the highlighted fields and try again."
            : cause.message,
        );
      } else if (
        cause instanceof ApiError &&
        cause.status === 409 &&
        /enroll/i.test(`${cause.code ?? ""} ${cause.message}`)
      ) {
        setErrors({ enrollmentNumber: cause.message });
        setError(null);
      } else {
        setError(
          cause instanceof Error
            ? cause.message
            : "Your profile could not be saved.",
        );
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(event) => void save(event)}
      className="mt-4 rounded-[2px] border border-[var(--color-accent)]/35 bg-[var(--color-surface)] p-4 sm:p-5"
    >
      <p className="inline-flex items-center gap-2 text-lg font-light text-[var(--color-accent)]">
        <UserRoundPlus size={18} aria-hidden /> Complete your profile to{" "}
        {purpose}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted)]">
        We only ask for the details your OSCode profile is still missing. Your
        enrollment number is saved once and can only be changed by an admin
        afterwards.
      </p>

      {optionsError ? (
        <div className="mt-4 rounded-[2px] border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 p-3 text-xs text-[var(--color-danger)]">
          <p role="alert">{optionsError}</p>
          <button
            type="button"
            onClick={() => {
              setOptionsLoading(true);
              setOptionsError(null);
              setOptionsRevision((value) => value + 1);
            }}
            className="mt-2 inline-flex items-center gap-1.5 font-semibold underline"
          >
            <RotateCcw size={13} aria-hidden /> Reload academic options
          </button>
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {needsName && (
            <label className="grid gap-1.5 text-xs font-semibold text-[var(--color-text)] sm:col-span-2">
              Full name
              <input
                className={inputClass}
                value={fields.fullName}
                onChange={(event) => setField("fullName", event.target.value)}
                autoComplete="name"
                maxLength={120}
                required
                disabled={optionsLoading || busy}
                aria-invalid={Boolean(errors.fullName)}
              />
              {errors.fullName && (
                <span role="alert" className="text-[var(--color-danger)]">
                  {errors.fullName}
                </span>
              )}
            </label>
          )}
          {needsEnrollment && (
            <label className="grid gap-1.5 text-xs font-semibold text-[var(--color-text)] sm:col-span-2">
              Enrollment number
              <input
                className={inputClass}
                value={fields.enrollmentNumber}
                onChange={(event) =>
                  setField("enrollmentNumber", event.target.value)
                }
                maxLength={80}
                required
                disabled={optionsLoading || busy}
                aria-invalid={Boolean(errors.enrollmentNumber)}
              />
              <span className="text-[0.65rem] font-normal text-[var(--color-muted)]">
                This is saved once and cannot be edited later by you.
              </span>
              {errors.enrollmentNumber && (
                <span role="alert" className="text-[var(--color-danger)]">
                  {errors.enrollmentNumber}
                </span>
              )}
            </label>
          )}
          {needsPhone && (
            <label className="grid gap-1.5 text-xs font-semibold text-[var(--color-text)] sm:col-span-2">
              Phone number
              <input
                className={inputClass}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={fields.phoneNumber}
                onChange={(event) =>
                  setField("phoneNumber", event.target.value)
                }
                placeholder="+91 9876543210"
                maxLength={25}
                required
                disabled={optionsLoading || busy}
                aria-invalid={Boolean(errors.phoneNumber)}
              />
              {errors.phoneNumber && (
                <span role="alert" className="text-[var(--color-danger)]">
                  {errors.phoneNumber}
                </span>
              )}
            </label>
          )}
          {needsBranch && (
            <>
              <label className="grid gap-1.5 text-xs font-semibold text-[var(--color-text)]">
                Course
                <select
                  className={inputClass}
                  value={fields.courseId}
                  onChange={(event) =>
                    setFields((current) => ({
                      ...current,
                      courseId: event.target.value,
                      departmentId: "",
                    }))
                  }
                  required
                  disabled={optionsLoading || busy}
                  aria-invalid={Boolean(errors.courseId)}
                >
                  <option value="">Choose a course</option>
                  {courses.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                {errors.courseId && (
                  <span role="alert" className="text-[var(--color-danger)]">
                    {errors.courseId}
                  </span>
                )}
                {isOtherCourse && (
                  <span className="grid gap-1.5">
                    <span>Enter your course</span>
                    <input
                      className={inputClass}
                      value={fields.customCourseName}
                      onChange={(event) =>
                        setField("customCourseName", event.target.value)
                      }
                      placeholder="e.g. BBA, B.Ed, Diploma"
                      maxLength={100}
                      required
                      disabled={optionsLoading || busy}
                    />
                  </span>
                )}
              </label>
              <label className="grid gap-1.5 text-xs font-semibold text-[var(--color-text)]">
                Department
                <select
                  className={inputClass}
                  value={fields.departmentId}
                  onChange={(event) =>
                    setField("departmentId", event.target.value)
                  }
                  required
                  disabled={!fields.courseId || optionsLoading || busy}
                  aria-invalid={Boolean(errors.departmentId)}
                >
                  <option value="">
                    {fields.courseId
                      ? "Choose a branch"
                      : "Choose a course first"}
                  </option>
                  {currentDepartments.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                {errors.departmentId && (
                  <span role="alert" className="text-[var(--color-danger)]">
                    {errors.departmentId}
                  </span>
                )}
                {needsCustomDepartment && (
                  <span className="grid gap-1.5">
                    <span>Enter your department or branch</span>
                    <input
                      className={inputClass}
                      value={fields.customDepartmentName}
                      onChange={(event) =>
                        setField("customDepartmentName", event.target.value)
                      }
                      placeholder="e.g. General, Management"
                      maxLength={150}
                      required
                      disabled={optionsLoading || busy}
                    />
                  </span>
                )}
              </label>
            </>
          )}
          {needsYear && (
            <label className="grid gap-1.5 text-xs font-semibold text-[var(--color-text)] sm:col-span-2">
              Academic year
              <select
                className={inputClass}
                value={fields.academicYearId}
                onChange={(event) =>
                  setField("academicYearId", event.target.value)
                }
                required
                disabled={optionsLoading || busy}
                aria-invalid={Boolean(errors.academicYearId)}
              >
                <option value="">Choose an academic year</option>
                {academicYears.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
              {errors.academicYearId && (
                <span role="alert" className="text-[var(--color-danger)]">
                  {errors.academicYearId}
                </span>
              )}
            </label>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-xs font-semibold text-[var(--color-danger)]">
          {error}
        </p>
      )}
      {!optionsError && (
        <button
          type="submit"
          disabled={busy || optionsLoading}
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-[var(--color-text)] bg-[var(--color-text)] px-5 text-[0.66rem] font-semibold tracking-[0.2em] text-[var(--color-background)] uppercase disabled:opacity-50"
        >
          {busy ? (
            <LoaderCircle size={15} className="animate-spin" />
          ) : (
            <UserRoundPlus size={15} aria-hidden />
          )}{" "}
          {busy ? "Saving profile..." : "Save profile and continue"}
        </button>
      )}
    </form>
  );
}
