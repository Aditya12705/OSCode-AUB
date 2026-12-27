import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { LandingPage } from "@/features/home/landing-page";

export const metadata: Metadata = {
  title: "OSCode Amity Bengaluru",
  description:
    "Your first commit starts here. OSCode is the student technology chapter at Amity University Bengaluru.",
};

export default function Home() {
  return (
    <>
      <main id="main" className="home-deck">
        <LandingPage />
      </main>
      <Footer />
    </>
  );
}
