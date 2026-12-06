import { ImageResponse } from "next/og";

export const alt = "RAZANCE Tracker — Every rupee accounted for. Zero noise.";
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
          backgroundColor: "#FFFFFF",
          padding: "56px 64px",
          border: "12px solid #000000",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                width: "64px",
                height: "64px",
                borderRadius: "18px",
                backgroundColor: "#FDE6A5",
                border: "3px solid #000000",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "34px",
                fontWeight: 900,
                color: "#000000",
              }}
            >
              ₹
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <span
                style={{
                  fontSize: "36px",
                  fontWeight: 900,
                  color: "#000000",
                  letterSpacing: "-0.03em",
                }}
              >
                RAZANCE
              </span>
              <span
                style={{
                  fontSize: "16px",
                  fontWeight: 800,
                  backgroundColor: "#FDE6A5",
                  color: "#000000",
                  border: "2px solid #000000",
                  borderRadius: "999px",
                  padding: "6px 14px",
                  letterSpacing: "0.1em",
                }}
              >
                TRACKER
              </span>
            </div>
          </div>

          <div
            style={{
              fontSize: "18px",
              fontWeight: 700,
              backgroundColor: "#9B78FB",
              color: "#000000",
              border: "2px solid #000000",
              borderRadius: "999px",
              padding: "8px 20px",
            }}
          >
            Powered by Raizian.in
          </div>
        </div>

        {/* Center Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div
            style={{
              fontSize: "64px",
              fontWeight: 900,
              color: "#000000",
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
              maxWidth: "920px",
            }}
          >
            Every rupee accounted for. Zero noise.
          </div>
          <div
            style={{
              fontSize: "26px",
              fontWeight: 500,
              color: "#525252",
            }}
          >
            Monthly isolated expense tracking, instant CSV/JSON sync &amp; analytics in ₹.
          </div>
        </div>

        {/* Bottom Bento Pills */}
        <div style={{ display: "flex", gap: "16px" }}>
          <div
            style={{
              backgroundColor: "#FDE6A5",
              border: "2.5px solid #000000",
              borderRadius: "18px",
              padding: "14px 24px",
              fontSize: "20px",
              fontWeight: 800,
              color: "#000000",
            }}
          >
            Monthly Isolation
          </div>
          <div
            style={{
              backgroundColor: "#9B78FB",
              border: "2.5px solid #000000",
              borderRadius: "18px",
              padding: "14px 24px",
              fontSize: "20px",
              fontWeight: 800,
              color: "#000000",
            }}
          >
            Instant Sensory Feedback
          </div>
          <div
            style={{
              backgroundColor: "#000000",
              border: "2.5px solid #000000",
              borderRadius: "18px",
              padding: "14px 24px",
              fontSize: "20px",
              fontWeight: 800,
              color: "#FFFFFF",
            }}
          >
            1-Click CSV &amp; JSON Sync
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
