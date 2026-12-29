"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { ApiError } from "@/lib/api/client";
import { apiRoutes } from "@/lib/api/routes";
import type { AcademicOption, ProfileInput, UserProfile } from "@/lib/api/types";
import {
  createAdminProfile,
  deleteAdminProfileImage,
  getAdminProfileByUserId,
  updateAdminAcademicDetails,
  updateAdminEnrollmentNumber,
  updateAdminPhoneNumber,
  updateAdminProfileImage,
  updateAdminProfileName,
} from "@/lib/api/admin-profiles";
import { adminApiRequest } from "./admin-api";

type Values = ProfileInput & { userId: string };
type Errors = Partial<Record<keyof Values | "image", string>>;

const blank: Values = { userId: "", fullName: "", enrollmentNumber: "", phoneNumber: "", courseId: 0, departmentId: 0, specializationId: null, academicYearId: 0 };
const inputClass = "min-h-11 w-full rounded-[var(--radius-card)] border border-ink/15 bg-[var(--color-raised)] px-3.5 text-sm text-ink outline-none transition focus:border-violet focus:ring-2 focus:ring-violet/15";
const maxImageBytes = 500 * 1024;

function fromProfile(profile?: UserProfile): Values {
  if (!profile) return blank;
  return {
    userId: profile.userId,
    fullName: profile.fullName,
    enrollmentNumber: profile.enrollmentNumber,
    phoneNumber: profile.phoneNumber,
    courseId: profile.course.id,
    departmentId: profile.department.id,
    specializationId: profile.specialization?.id ?? null,
    academicYearId: profile.academicYear.id,
  };
}

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return `+91 ${digits.startsWith("91") && digits.length === 12 ? digits.slice(2) : digits}`;
}

function fieldErrors(error: ApiError): Errors {
  const result: Errors = {};
  for (const [path, message] of Object.entries(error.fieldErrors ?? {})) {
    const leaf = path.split(/[.[\]]/).filter(Boolean).at(-1) ?? path;
    const key = leaf.replace(/[-_](.)/g, (_, character: string) => character.toUpperCase()) as keyof Values;
    if (["userId", "fullName", "enrollmentNumber", "phoneNumber", "courseId", "departmentId", "specializationId", "academicYearId", "image"].includes(key)) result[key] = message;
  }
  return result;
}

function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return <label className="grid gap-1.5 text-sm font-semibold text-ink"><span>{label}</span>{children}{hint && <span className="text-xs font-normal text-ink/50">{hint}</span>}{error && <span role="alert" className="text-xs font-semibold text-coral">{error}</span>}</label>;
}

function SelectField({ label, value, options, placeholder, disabled, error, hint, onChange, required = true }: { label: string; value: number | null; options: AcademicOption[]; placeholder: string; disabled?: boolean; error?: string; hint?: string; onChange: (value: number | null) => void; required?: boolean }) {
  return <Field label={label} error={error} hint={hint}><select className={inputClass} value={value ?? ""} disabled={disabled} required={required} aria-invalid={Boolean(error)} onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}><option value="">{placeholder}</option>{options.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>;
}

export function AdminProfileForm({ initialProfile, onSaved }: { initialProfile?: UserProfile; onSaved: (profile: UserProfile) => void }) {
  const [values, setValues] = useState<Values>(() => fromProfile(initialProfile));
  const [currentProfile, setCurrentProfile] = useState(initialProfile);
  const [image, setImage] = useState<File | null>(null);
  const [courses, setCourses] = useState<AcademicOption[]>([]);
  const [departments, setDepartments] = useState<AcademicOption[]>([]);
  const [specializations, setSpecializations] = useState<AcademicOption[]>([]);
  const [specializationOptionError, setSpecializationOptionError] = useState<string | null>(null);
  const [academicYears, setAcademicYears] = useState<AcademicOption[]>([]);
  const [optionError, setOptionError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const isOtherDepartment = /^other$/i.test(departments.find((item) => item.id === values.departmentId)?.name ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all([
      adminApiRequest<AcademicOption[]>(apiRoutes.courses),
      adminApiRequest<AcademicOption[]>(apiRoutes.academicYears),
    ]).then(([courseOptions, yearOptions]) => {
      if (!active) return;
      setCourses(courseOptions);
      setAcademicYears(yearOptions);
    }).catch((error: unknown) => {
      if (active) setOptionError(error instanceof Error ? error.message : "Could not load academic options.");
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!values.courseId) return;
    let active = true;
    void adminApiRequest<AcademicOption[]>(`${apiRoutes.departments}?courseId=${values.courseId}`).then((items) => {
      if (active) setDepartments(items);
    }).catch((error: unknown) => {
      if (active) setOptionError(error instanceof Error ? error.message : "Could not load departments.");
    });
    return () => { active = false; };
  }, [values.courseId]);

  useEffect(() => {
    if (!values.departmentId) return;
    let active = true;
    void adminApiRequest<AcademicOption[]>(`${apiRoutes.specializations}?departmentId=${values.departmentId}`).then((items) => {
      if (active) {
        setSpecializations(items);
        setSpecializationOptionError(null);
      }
    }).catch((error: unknown) => {
      if (active) setSpecializationOptionError(error instanceof Error ? error.message : "Could not load specializations.");
    });
    return () => { active = false; };
  }, [values.departmentId]);

  function setField<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => { const next = { ...current }; delete next[key]; return next; });
    setFeedback(null);
  }

  function chooseImage(file?: File) {
    setImage(null);
    setErrors((current) => { const next = { ...current }; delete next.image; return next; });
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setErrors((current) => ({ ...current, image: "Choose a JPEG, PNG, or WebP image." }));
      return;
    }
    if (file.size > maxImageBytes) {
      setErrors((current) => ({ ...current, image: "Choose an image no larger than 500 KB." }));
      return;
    }
    setImage(file);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setFeedback(null);
    let changed = false;
    try {
      if (!currentProfile) {
        const profileInput: ProfileInput = {
          fullName: values.fullName,
          enrollmentNumber: values.enrollmentNumber,
          phoneNumber: normalizePhone(values.phoneNumber ?? ""),
          courseId: values.courseId,
          departmentId: values.departmentId,
          customDepartmentName: isOtherDepartment ? values.customDepartmentName?.trim() : undefined,
          specializationId: values.specializationId,
          academicYearId: values.academicYearId,
        };
        const created = await createAdminProfile(values.userId.trim(), profileInput, image ?? undefined);
        setCurrentProfile(created);
        setValues(fromProfile(created));
        setImage(null);
        onSaved(created);
        setFeedback({ kind: "success", text: "Admin profile created." });
        return;
      }

      const userId = currentProfile.userId;
      const phoneNumber = normalizePhone(values.phoneNumber ?? "");
      if (values.fullName.trim() !== currentProfile.fullName) { await updateAdminProfileName(userId, values.fullName.trim()); changed = true; }
      if (values.enrollmentNumber.trim() !== currentProfile.enrollmentNumber) { await updateAdminEnrollmentNumber(userId, values.enrollmentNumber.trim()); changed = true; }
      if (phoneNumber !== currentProfile.phoneNumber) { await updateAdminPhoneNumber(userId, phoneNumber); changed = true; }
      const academicDetails = { courseId: values.courseId, departmentId: values.departmentId, customDepartmentName: isOtherDepartment ? values.customDepartmentName?.trim() : undefined, specializationId: values.specializationId, academicYearId: values.academicYearId };
      if (academicDetails.courseId !== currentProfile.course.id || academicDetails.departmentId !== currentProfile.department.id || academicDetails.specializationId !== (currentProfile.specialization?.id ?? null) || academicDetails.academicYearId !== currentProfile.academicYear.id) {
        await updateAdminAcademicDetails(userId, academicDetails);
        changed = true;
      }
      if (image) { await updateAdminProfileImage(userId, image); changed = true; }
      if (changed) {
        const updated = await getAdminProfileByUserId(userId);
        setCurrentProfile(updated);
        setValues(fromProfile(updated));
        setImage(null);
        onSaved(updated);
      }
      setFeedback({ kind: "success", text: changed ? "Profile changes saved." : "Profile is already up to date." });
    } catch (error) {
      if (error instanceof ApiError && error.fieldErrors) {
        const mapped = fieldErrors(error);
        setErrors(mapped);
        setFeedback({ kind: "error", text: Object.keys(mapped).length ? "Review the highlighted fields." : error.message });
      } else {
        const mapped = error instanceof ApiError && error.status === 409 && /enroll/i.test(`${error.code ?? ""} ${error.message}`)
          ? { enrollmentNumber: error.message }
          : {};
        setErrors(mapped);
        setFeedback({ kind: "error", text: Object.keys(mapped).length ? "Review the highlighted fields." : error instanceof Error ? error.message : "The profile could not be saved." });
      }
      if (changed && currentProfile) {
        try {
          const latest = await getAdminProfileByUserId(currentProfile.userId);
          setCurrentProfile(latest);
          onSaved(latest);
        } catch {
          // Keep the user's entered values visible if the follow-up read also fails.
        }
      }
    } finally {
      setSaving(false);
    }
  }

  async function removeImage() {
    if (!currentProfile) return;
    setSaving(true);
    setFeedback(null);
    try {
      await deleteAdminProfileImage(currentProfile.userId);
      const updated = await getAdminProfileByUserId(currentProfile.userId);
      setCurrentProfile(updated);
      onSaved(updated);
      setFeedback({ kind: "success", text: "Profile image removed." });
    } catch (error) {
      setFeedback({ kind: "error", text: error instanceof Error ? error.message : "The profile image could not be removed." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-5">
      {!currentProfile && <Field label="Existing application user UUID" error={errors.userId}><input className={inputClass} value={values.userId} onChange={(event) => setField("userId", event.target.value)} required aria-invalid={Boolean(errors.userId)} placeholder="Paste the user's UUID" autoComplete="off"/></Field>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" error={errors.fullName}><input className={inputClass} value={values.fullName} onChange={(event) => setField("fullName", event.target.value)} required maxLength={120} aria-invalid={Boolean(errors.fullName)}/></Field>
        <Field label="Enrollment number" error={errors.enrollmentNumber}><input className={inputClass} value={values.enrollmentNumber} onChange={(event) => setField("enrollmentNumber", event.target.value)} required maxLength={80} aria-invalid={Boolean(errors.enrollmentNumber)}/></Field>
        <Field label="Phone number" hint="Sent to the backend with the +91 prefix." error={errors.phoneNumber}><input className={inputClass} value={values.phoneNumber} onChange={(event) => setField("phoneNumber", event.target.value)} required placeholder="9876543210" aria-invalid={Boolean(errors.phoneNumber)} autoComplete="tel"/></Field>
        <SelectField label="Course" value={values.courseId} options={courses} placeholder="Choose a course" error={errors.courseId} onChange={(courseId) => { setValues((current) => ({ ...current, courseId: courseId ?? 0, departmentId: 0, specializationId: null })); setSpecializationOptionError(null); }}/>
        <SelectField label="Department" value={values.departmentId} options={departments} placeholder={values.courseId ? "Choose a department" : "Choose a course first"} disabled={!values.courseId} error={errors.departmentId} onChange={(departmentId) => { setValues((current) => ({ ...current, departmentId: departmentId ?? 0, specializationId: null })); setSpecializationOptionError(null); }}/>
        {isOtherDepartment && <Field label="Enter your department or branch" error={errors.customDepartmentName}><input className={inputClass} value={values.customDepartmentName ?? ""} onChange={(event) => setField("customDepartmentName", event.target.value)} required maxLength={150} placeholder="e.g. Biotechnology, Genetics" aria-invalid={Boolean(errors.customDepartmentName)}/></Field>}
        <SelectField label="Specialization (optional)" value={values.specializationId} options={specializations} placeholder={values.departmentId ? "No specialization" : "Choose a department first"} disabled={!values.departmentId} error={errors.specializationId} hint={specializationOptionError ? values.specializationId ? "Specialization choices could not load. Your current selection can still be saved." : "Specialization choices could not load. You can continue without one." : undefined} required={false} onChange={(specializationId) => setField("specializationId", specializationId)}/>
        <SelectField label="Academic year" value={values.academicYearId} options={academicYears} placeholder="Choose an academic year" error={errors.academicYearId} onChange={(academicYearId) => setField("academicYearId", academicYearId ?? 0)}/>
        <Field label={currentProfile ? "Replace profile image (optional)" : "Profile image (optional)"} hint="JPEG, PNG or WebP, up to 500 KB." error={errors.image}><input className={`${inputClass} py-2`} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => chooseImage(event.target.files?.[0])} aria-invalid={Boolean(errors.image)}/></Field>
      </div>

      {optionError && <p role="alert" className="rounded-[var(--radius-card)] border border-coral/25 bg-coral/8 p-3 text-sm text-coral">{optionError}</p>}
      {feedback && <p role={feedback.kind === "error" ? "alert" : "status"} className={`rounded-[var(--radius-card)] p-3 text-sm ${feedback.kind === "error" ? "border border-coral/25 bg-coral/8 text-coral" : "border border-mint/35 bg-mint/10 text-ink"}`}>{feedback.text}</p>}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink/10 pt-5">
        {currentProfile?.avatarUrl ? <div className="flex items-center gap-3"><Image src={currentProfile.avatarUrl} alt={`${currentProfile.fullName} profile image`} width={48} height={48} unoptimized className="size-12 rounded-full object-cover"/><button type="button" disabled={saving} onClick={() => void removeImage()} className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-3 py-2 text-xs font-semibold hover:bg-ink/5 disabled:opacity-50"><Trash2 size={14}/> Remove image</button></div> : <span className="text-xs text-ink/45">{image ? `${image.name} selected` : "Profile image is optional."}</span>}
        <button type="submit" disabled={saving || Boolean(optionError)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-bold text-[var(--color-text)] transition hover:bg-violet-deep disabled:cursor-wait disabled:opacity-50">{saving && <LoaderCircle size={16} className="animate-spin"/>}{saving ? "Saving…" : currentProfile ? "Save profile" : "Create profile"}</button>
      </div>
    </form>
  );
}
