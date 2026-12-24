import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { collectRoutePaths, getEventsList, getPostSlug } from "./lib/collect-routes.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const configDir = path.join(root, "public", "config");

function readJson(file) {
  return JSON.parse(fs.readFileSync(path.join(configDir, file), "utf8"));
}

const site = readJson("site.json");
const events = readJson("events.json");
const blogs = readJson("blogs.json");
const team = readJson("team.json");

const siteUrl = (site.seo?.siteUrl ?? "https://themindfulheart.in").replace(/\/$/, "");
const today = new Date().toISOString().slice(0, 10);

const routeMeta = {
  "/": { changefreq: "weekly", priority: "1.0" },
  "/our-story": { changefreq: "monthly", priority: "0.8" },
  "/services": { changefreq: "monthly", priority: "0.9" },
  "/team": { changefreq: "monthly", priority: "0.8" },
  "/resources": { changefreq: "monthly", priority: "0.7" },
  "/events": { changefreq: "weekly", priority: "0.9" },
  "/blogs": { changefreq: "weekly", priority: "0.8" },
  "/book": { changefreq: "monthly", priority: "0.9" },
};

const pathnames = collectRoutePaths({ events, blogs, team });

const paths = pathnames.map((loc) => {
  const defaults = routeMeta[loc] ?? { changefreq: "monthly", priority: "0.6" };
  let lastmod = today;
  if (loc.startsWith("/events/")) {
    const slug = loc.slice("/events/".length);
    const ev = getEventsList(events).find((e) => (e.slug ?? e.id) === slug);
    if (ev?.date) lastmod = ev.date;
  }
  if (loc.startsWith("/blogs/")) {
    const slug = loc.slice("/blogs/".length);
    const post = (blogs.posts ?? []).find((p) => getPostSlug(p) === slug);
    if (post?.date) lastmod = post.date;
  }
  return { loc, ...defaults, lastmod };
});

const urlEntries = paths
  .map((entry) => {
    const lastmod = entry.lastmod ?? today;
    return `  <url>
    <loc>${siteUrl}${entry.loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`;
  })
  .join("\n");

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries}
</urlset>
`;

const outPath = path.join(root, "public", "sitemap.xml");
fs.writeFileSync(outPath, xml);
console.log(`Wrote ${paths.length} URLs to public/sitemap.xml`);