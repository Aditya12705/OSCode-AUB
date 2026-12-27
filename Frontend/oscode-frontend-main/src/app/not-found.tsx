import Link from "next/link";
import { KeyholeSceneLoader } from "@/features/hero-scene/keyhole-scene-loader";
import { Flashlight } from "@/components/motion/flashlight";

export default function NotFound() {
  return (
    <main
      id="main"
      className="mobile-light grain relative isolate flex min-h-svh flex-col items-center justify-center overflow-hidden bg-[var(--color-background)] px-5 pt-24 pb-14 text-[var(--color-text)]"
    >
      <Flashlight className="z-[5]" />

      <div className="relative z-10 flex items-center justify-center leading-none select-none">
        <span
          className="text-[clamp(8rem,30vw,22rem)] leading-[0.8] font-light text-[var(--color-text)]"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          4
        </span>
        {/* The keyhole monument stands in for the zero */}
        <div
          className="pointer-events-none relative h-[clamp(8rem,30vw,22rem)] w-[clamp(6.5rem,20vw,15rem)] translate-y-[20%]"
          style={{
            maskImage:
              "radial-gradient(ellipse 62% 62% at 50% 50%, black 55%, transparent 82%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 62% 62% at 50% 50%, black 55%, transparent 82%)",
          }}
        >
          <KeyholeSceneLoader className="h-full w-full" variant="notfound" />
        </div>
        <span
          className="text-[clamp(8rem,30vw,22rem)] leading-[0.8] font-light text-[var(--color-text)]"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          4
        </span>
      </div>

      <p className="relative z-10 mt-8 text-center text-sm tracking-[0.18em] text-[var(--color-muted)] uppercase sm:mt-12">
        This page drifted out of the void.
      </p>

      <Link
        href="/"
        className="relative z-10 mt-8 inline-flex min-h-12 items-center justify-center rounded-[2px] border border-[var(--color-text)]/45 px-8 text-[0.7rem] font-semibold tracking-[0.22em] text-[var(--color-text)] uppercase transition-colors hover:border-[var(--color-text)] hover:bg-[var(--color-text)] hover:text-[var(--color-background)]"
      >
        Back home
      </Link>
    </main>
  );
}
