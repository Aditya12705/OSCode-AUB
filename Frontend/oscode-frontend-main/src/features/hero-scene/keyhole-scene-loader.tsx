"use client";

import dynamic from "next/dynamic";
import { StaticMonument } from "./static-monument";

const KeyholeScene = dynamic(() => import("./keyhole-scene"), {
  ssr: false,
  loading: () => <StaticMonument className="h-full w-full" />,
});

export function KeyholeSceneLoader({
  className = "",
  variant = "hero",
}: {
  className?: string;
  variant?: "hero" | "notfound";
}) {
  return <KeyholeScene className={className} variant={variant} />;
}
