import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/api/",
          "/q/",
          "/login",
          "/onboarding",
          "/sync",
          "/web",
          "/connect",
          "/tag/new",
        ],
      },
    ],
    sitemap: "https://healingmilestones.in/sitemap.xml",
  };
}
