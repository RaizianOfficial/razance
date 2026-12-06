import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RAZANCE Tracker",
    short_name: "RAZANCE",
    description:
      "Every rupee accounted for. Zero noise. Powered by Raizian.in.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FAFAFA",
    theme_color: "#0A0A0A",
    categories: ["finance", "productivity", "utilities"],
    icons: [
      {
        src: "/logo-svgs/expense-tracker-logo.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/logo-svgs/expense-tracker-logo-preview.png",
        sizes: "628x628",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/logo-svgs/expense-tracker-logo-preview.png",
        sizes: "628x628",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
