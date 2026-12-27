import type { NextConfig } from "next";

function storageImagePattern(value?: string) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return {
      protocol: url.protocol.slice(0, -1) as "https" | "http",
      hostname: url.hostname,
      port: url.port,
      pathname: "/**",
    };
  } catch {
    return null;
  }
}

const imagePatterns = [
  storageImagePattern(process.env.NEXT_PUBLIC_SUPABASE_URL),
  storageImagePattern(process.env.NEXT_PUBLIC_SUPABASE_STORAGE_PUBLIC_BASE_URL),
].filter((pattern): pattern is NonNullable<typeof pattern> => pattern !== null);

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: { remotePatterns: imagePatterns },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
