import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    {
      url: "https://visiontact.com/epiorbit",
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: "https://visiontact.com/epiorbit/demo",
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
  ];
}
