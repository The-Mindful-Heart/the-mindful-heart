import fs from "node:fs";

/** Pull <article> inner HTML from a blog file in public/blogs/ */
export function extractBlogArticleHtml(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return "";
  const html = fs.readFileSync(filePath, "utf8");
  const articleMatch = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  const raw = articleMatch ? articleMatch[1] : html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1];
  if (!raw) return "";
  return raw.replace(/<script[\s\S]*?<\/script>/gi, "").trim();
}