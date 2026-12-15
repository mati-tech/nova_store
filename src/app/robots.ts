import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://nova-u7yt.onrender.com")
    .origin;
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/category/", "/products/"],
      disallow: ["/admin", "/login", "/setup", "/api/"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
