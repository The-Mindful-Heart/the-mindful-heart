import { findPostBySlug } from "./blogSlugs.js";
import { findEventBySlug, getEventPoster, getEventSummary } from "./eventSlugs.js";
import {
  absoluteUrl,
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildEventJsonLd,
  buildFaqPageJsonLd,
  buildOrganizationJsonLd,
  buildPersonJsonLd,
  getSeoConfig,
  packageJsonLd,
} from "./seo.js";

function truncate(text, max = 160) {
  if (!text || text.length <= max) return text ?? "";
  return `${text.slice(0, max - 1).trim()}…`;
}

function notFoundSeo(pathname, siteSeo) {
  return {
    title: `Page not found | ${siteSeo.siteName}`,
    description: "This page could not be found on The Mindful Heart website.",
    canonical: absoluteUrl(siteSeo.siteUrl, pathname),
    image: siteSeo.defaultImage,
    ogType: "website",
    robots: "noindex, nofollow",
    jsonLd: null,
  };
}

export function resolveRouteSeo({ pathname, siteData, events, blogs, team, faq }) {
  const siteSeo = getSeoConfig(siteData);
  const pages = siteSeo.pages;
  const canonical = absoluteUrl(siteSeo.siteUrl, pathname);
  const eventsLabel = events?.title ?? "Events";
  const blogsLabel = blogs?.breadcrumbLabel ?? "Blogs";
  const teamLabel = siteData?.team?.title ?? "Team";

  const eventMatch = pathname.match(/^\/events\/([^/]+)$/);
  if (eventMatch) {
    const event = findEventBySlug(events, eventMatch[1]);
    if (!event) return notFoundSeo(pathname, siteSeo);
    const title = `${event.title} | ${siteSeo.siteName}`;
    const description = truncate(getEventSummary(event));
    const image = getEventPoster(event) || siteSeo.defaultImage;
    const crumbs = [
      { name: "Home", path: "/" },
      { name: eventsLabel.replace(/\s*&\s*Workshops/i, "").trim() || "Events", path: "/events" },
      { name: event.title, path: pathname },
    ];
    return {
      title,
      description,
      canonical,
      image,
      ogType: "website",
      jsonLd: packageJsonLd([
        buildEventJsonLd(event, siteSeo, canonical),
        buildBreadcrumbJsonLd(crumbs, siteSeo),
      ]),
    };
  }

  const blogMatch = pathname.match(/^\/blogs\/([^/]+)$/);
  if (blogMatch) {
    const post = findPostBySlug(blogs?.posts ?? [], blogMatch[1]);
    if (!post) return notFoundSeo(pathname, siteSeo);
    const title = `${post.title} | ${siteSeo.siteName}`;
    const description = truncate(post.summary);
    const crumbs = [
      { name: "Home", path: "/" },
      { name: blogsLabel, path: "/blogs" },
      { name: post.title, path: pathname },
    ];
    return {
      title,
      description,
      canonical,
      image: post.coverImage ?? siteSeo.defaultImage,
      ogType: "article",
      jsonLd: packageJsonLd([
        buildArticleJsonLd(post, siteSeo, canonical),
        buildBreadcrumbJsonLd(crumbs, siteSeo),
      ]),
    };
  }

  const teamMatch = pathname.match(/^\/team\/([^/]+)$/);
  if (teamMatch) {
    const member = (team ?? []).find((m) => m.slug === teamMatch[1]);
    if (!member) return notFoundSeo(pathname, siteSeo);
    const title = `${member.name} | ${siteSeo.siteName}`;
    const description = truncate(member.focus ?? member.role);
    const crumbs = [
      { name: "Home", path: "/" },
      { name: teamLabel.replace(/^Meet the /i, "").trim() || "Team", path: "/team" },
      { name: member.name, path: pathname },
    ];
    return {
      title,
      description,
      canonical,
      image: member.image ?? siteSeo.defaultImage,
      ogType: "profile",
      jsonLd: packageJsonLd([
        buildPersonJsonLd(member, siteSeo, canonical),
        buildBreadcrumbJsonLd(crumbs, siteSeo),
      ]),
    };
  }

  const staticPage = pages[pathname];
  if (!staticPage) {
    return notFoundSeo(pathname, siteSeo);
  }

  let jsonLd = null;
  if (pathname === "/") {
    jsonLd = buildOrganizationJsonLd(siteData, siteSeo);
  } else if (pathname === "/services") {
    jsonLd = packageJsonLd([buildFaqPageJsonLd(faq)]);
  }

  return {
    title: staticPage.title ?? siteSeo.defaultTitle,
    description: staticPage.description ?? siteSeo.defaultDescription,
    canonical,
    image: staticPage.image ?? siteSeo.defaultImage,
    ogType: "website",
    jsonLd,
  };
}