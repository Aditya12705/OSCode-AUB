import { ImageResponse } from "next/og";
import { siteData } from "@/content/site-data";
import { theme } from "@/lib/tokens";

export const alt = `${siteData.brand.name} — ${siteData.brand.chapter}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: theme.background,
          color: theme.text,
          padding: "64px 72px",
          border: `2px solid ${theme.border}`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "18px",
                height: "18px",
                borderRadius: "9999px",
                backgroundColor: theme.accent,
              }}
            />
            <span
              style={{
                fontSize: "24px",
                color: theme.accent,
                fontFamily: "monospace",
              }}
            >
              origin/amity-blr
            </span>
          </div>
          <span
            style={{
              fontSize: "22px",
              color: theme.muted,
              fontFamily: "monospace",
            }}
          >
            oscode.co.in
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "76px",
              fontWeight: 700,
              lineHeight: 1.02,
              letterSpacing: "-0.03em",
              maxWidth: "920px",
            }}
          >
            Your first commit starts here.
          </div>
          <div style={{ display: "flex", fontSize: "30px", color: theme.muted }}>
            {`${siteData.brand.name} · ${siteData.brand.chapter}`}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: `1px solid ${theme.border}`,
            paddingTop: "28px",
          }}
        >
          <span style={{ fontSize: "24px", color: theme.text }}>
            Amity University Bengaluru · Student Chapter
          </span>
          <div
            style={{
              backgroundColor: theme.accent,
              color: theme.background,
              padding: "12px 28px",
              borderRadius: "9999px",
              fontSize: "24px",
              fontWeight: 700,
            }}
          >
            Join OSCode
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
