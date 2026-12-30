import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/login",
      disallow: [
        "/api/",
        "/roadmap",
        "/jobs",
        "/applications",
        "/companies",
        "/international",
        "/skills",
        "/academics",
        "/apprenticeship",
        "/practice",
        "/documents",
        "/settings",
      ],
    },
  };
}
