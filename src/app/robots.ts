import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://razance.raizian.in";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login", "/favicon.ico", "/icon", "/apple-icon"],
        disallow: ["/dashboard", "/dashboard/"],
      },
      {
        userAgent: "Googlebot-Image",
        allow: ["/", "/favicon.ico", "/icon", "/apple-icon", "/opengraph-image"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
