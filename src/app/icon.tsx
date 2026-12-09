import { ImageResponse } from "next/og";

export const size = { width: 96, height: 96 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: "#111315",
          borderRadius: "20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg
          width="56"
          height="56"
          viewBox="0 0 28 28"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect x="4" y="18" width="6" height="6" rx="1" fill="#FFFFFF" />
          <rect x="11" y="11" width="6" height="13" rx="1" fill="#FFFFFF" />
          <rect x="18" y="4" width="6" height="20" rx="1" fill="#FFFFFF" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
