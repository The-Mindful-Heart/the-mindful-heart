/**
 * After `vite build`, writes one index.html per public route with route-specific <head> tags.
 * Vercel serves these static files before the SPA fallback rewrite.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { extractBlogArticleHtml } from "./lib/blog-article.mjs";
import { collectRoutePaths, getPostSlug } from "./lib/collect-routes.mjs";
import { resolveRouteSeo } from "../src/utils/resolveRouteSeo.js";
import { getSeoConfig, renderPageHeadHtml } from "../src/utils/seo.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const configDir = path.join(root, "public", "config");
const distDir = path.join(root, "dist");

const PRERENDER_HEAD =
  /<!-- prerender-seo -->[\s\S]*?<!-- \/prerender-seo -->/;
const PRERENDER_BODY =
  /<!-- prerender-body -->[\s\S]*?<!-- \/prerender-body -->/;

function readJson(file) {
  return JSON.parse(fs.readFileSync(path.join(configDir, file), "utf8"));
}

function injectHead(template, headHtml) {
  if (!PRERENDER_HEAD.test(template)) {
    throw new Error("index.html is missing <!-- prerender-seo --> markers");
  }
  return template.replace(
    PRERENDER_HEAD,
    `<!-- prerender-seo -->\n    ${headHtml}\n    <!-- /prerender-seo -->`,
  );
}

function injectBody(template, innerHtml) {
  if (!PRERENDER_BODY.test(template)) {
    throw new Error("index.html is missing <!-- prerender-body --> markers");
  }
  const block = innerHtml ? `<article>${innerHtml}</article>` : "";
  return template.replace(
    PRERENDER_BODY,
    `<!-- prerender-body -->\n      ${block}\n      <!-- /prerender-body -->`,
  );
}

function distPathForRoute(pathname) {
  if (pathname === "/") return path.join(distDir, "index.html");
  return path.join(distDir, pathname.slice(1), "index.html");
}

function blogArticleHtml(pathname, blogs) {
  if (!pathname.startsWith("/blogs/")) return "";
  const slug = pathname.slice("/blogs/".length);
  const post = (blogs?.posts ?? []).find((p) => getPostSlug(p) === slug);
  if (!post?.file) return "";
  const filePath = path.join(root, "public", post.file.replace(/^\//, ""));
  return extractBlogArticleHtml(filePath);
}

const templatePath = path.join(distDir, "index.html");
if (!fs.existsSync(templatePath)) {
  console.error("Run vite build first — dist/index.html not found");
  process.exit(1);
}

const template = fs.readFileSync(templatePath, "utf8");
const siteData = readJson("site.json");
const events = readJson("events.json");
const blogs = readJson("blogs.json");
const team = readJson("team.json");
const faq = readJson("faq.json");
const siteSeo = getSeoConfig(siteData);
const pathnames = collectRoutePaths({ events, blogs, team });

let written = 0;
for (const pathname of pathnames) {
  const pageSeo = resolveRouteSeo({ pathname, siteData, events, blogs, team, faq });
  const headHtml = renderPageHeadHtml(pageSeo, siteSeo);
  const bodyInner = blogArticleHtml(pathname, blogs);
  let html = injectHead(template, headHtml);
  html = injectBody(html, bodyInner);
  const outPath = distPathForRoute(pathname);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html);
  written += 1;
}

console.log(`Prerendered ${written} HTML files into dist/`);