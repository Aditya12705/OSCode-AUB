"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";

function safeAbsoluteImageUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function resolveEventImageUrl(value: string | null | undefined) {
  if (!value?.trim()) return null;
  const raw = value.trim();
  const absolute = safeAbsoluteImageUrl(raw);
  if (absolute) return absolute;
  if (raw.startsWith("/")) return raw;

  const baseValue = process.env.NEXT_PUBLIC_SUPABASE_STORAGE_PUBLIC_BASE_URL?.trim();
  if (!baseValue) return null;
  try {
    const base = new URL(baseValue);
    if (base.protocol !== "https:" && base.protocol !== "http:") return null;
    const objectPath = raw.replace(/^\/+/, "").split("/").map(encodeURIComponent).join("/");
    base.pathname = `${base.pathname.replace(/\/+$/, "")}/${objectPath}`;
    base.search = "";
    base.hash = "";
    return base.toString();
  } catch {
    return null;
  }
}

export function EventImage({ src, alt, fallback, className = "" }: { src: string | null; alt: string; fallback: ReactNode; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <>{fallback}</>;
  return <Image src={src} alt={alt} fill unoptimized sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 720px" className={className} onError={() => setFailed(true)} />;
}
