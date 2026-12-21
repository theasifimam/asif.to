// Web app manifest: makes asif.to installable ("Add to Home Screen" / "Install app").
// Next serves this at /manifest.webmanifest and links it from every page.
export default function manifest() {
  return {
    id: "/",
    name: "asif.to Jobs: UAE & Gulf job search",
    short_name: "asif.to",
    description:
      "Search reviewed jobs across the UAE and the Gulf, save jobs, get alerts and apply to employers directly.",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fafafa",
    theme_color: "#2563eb",
    categories: ["business", "productivity", "education"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "Search jobs",
        short_name: "Jobs",
        url: "/jobs/country/gulf?source=pwa",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "My saved jobs & applications",
        short_name: "My jobs",
        url: "/jobs/my?source=pwa",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Courses",
        short_name: "Learn",
        url: "/courses?source=pwa",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
