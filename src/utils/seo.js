const JSON_LD_ID = "tmh-jsonld";

export function getSeoConfig(siteData) {
  const brand = siteData?.brand ?? {};
  const seo = siteData?.seo ?? {};
  return {
    siteUrl: (seo.siteUrl ?? "https://themindfulheart.in").replace(/\/$/, ""),
    siteName: seo.siteName ?? brand.name ?? "The Mindful Heart",
    locale: seo.locale ?? "en_IN",
    defaultTitle: seo.defaultTitle ?? brand.name ?? "The Mindful Heart",
    defaultDescription:
      seo.defaultDescription ??
      "Clinical psychology and psychotherapy rooted in compassion, insight, and human connection.",
    defaultImage: seo.defaultImage ?? brand.logo ?? "/images/logo.png",
    twitterSite: seo.twitterSite ?? "",
    pages: seo.pages ?? {},
  };
}

export function absoluteUrl(siteUrl, path) {
  if (!path) return siteUrl;
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${siteUrl}${normalized}`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

function escapeJsonForScript(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** Normalized head fields shared by client applyPageSeo and build-time HTML */
export function resolvePageHeadFields(page, siteSeo) {
  return {
    title: page?.title ?? siteSeo.defaultTitle,
    description: page?.description ?? siteSeo.defaultDescription,
    image: absoluteUrl(siteSeo.siteUrl, page?.image ?? siteSeo.defaultImage),
    canonical: page?.canonical ?? siteSeo.siteUrl,
    ogType: page?.ogType ?? "website",
    robots: page?.robots ?? "index, follow",
    jsonLd: page?.jsonLd ?? null,
  };
}

/** Static <head> fragment for build-time HTML (must match applyPageSeo) */
export function renderPageHeadHtml(page, siteSeo) {
  const fields = resolvePageHeadFields(page, siteSeo);
  const lines = [
    `<title>${escapeHtml(fields.title)}</title>`,
    `<meta name="description" content="${escapeHtml(fields.description)}" />`,
    `<meta name="robots" content="${escapeHtml(fields.robots)}" />`,
    `<link rel="canonical" href="${escapeHtml(fields.canonical)}" />`,
    `<meta property="og:title" content="${escapeHtml(fields.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(fields.description)}" />`,
    `<meta property="og:type" content="${escapeHtml(fields.ogType)}" />`,
    `<meta property="og:url" content="${escapeHtml(fields.canonical)}" />`,
    `<meta property="og:image" content="${escapeHtml(fields.image)}" />`,
    `<meta property="og:site_name" content="${escapeHtml(siteSeo.siteName)}" />`,
    `<meta property="og:locale" content="${escapeHtml(siteSeo.locale)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(fields.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(fields.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(fields.image)}" />`,
  ];
  if (siteSeo.twitterSite) {
    lines.push(`<meta name="twitter:site" content="${escapeHtml(siteSeo.twitterSite)}" />`);
  }
  if (fields.jsonLd) {
    lines.push(
      `<script type="application/ld+json" id="${JSON_LD_ID}">${escapeJsonForScript(fields.jsonLd)}</script>`,
    );
  }
  return lines.join("\n    ");
}

function upsertMetaByName(name, content) {
  if (content == null || content === "") return;
  let el = document.head.querySelector(`meta[name="${name}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute("name", name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertMetaByProperty(property, content) {
  if (content == null || content === "") return;
  let el = document.head.querySelector(`meta[property="${property}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute("property", property);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertCanonical(href) {
  if (!href) return;
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

function upsertJsonLd(data) {
  const existing = document.getElementById(JSON_LD_ID);
  if (!data) {
    existing?.remove();
    return;
  }
  let el = existing;
  if (!el) {
    el = document.createElement("script");
    el.type = "application/ld+json";
    el.id = JSON_LD_ID;
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

/** @param {{ title, description, canonical, image, ogType?, robots?, jsonLd? }} page */
export function applyPageSeo(page, siteSeo) {
  const fields = resolvePageHeadFields(page, siteSeo);

  document.title = fields.title;

  upsertMetaByName("description", fields.description);
  upsertMetaByName("robots", fields.robots);

  upsertMetaByProperty("og:title", fields.title);
  upsertMetaByProperty("og:description", fields.description);
  upsertMetaByProperty("og:type", fields.ogType);
  upsertMetaByProperty("og:url", fields.canonical);
  upsertMetaByProperty("og:image", fields.image);
  upsertMetaByProperty("og:site_name", siteSeo.siteName);
  upsertMetaByProperty("og:locale", siteSeo.locale);

  upsertMetaByName("twitter:card", "summary_large_image");
  upsertMetaByName("twitter:title", fields.title);
  upsertMetaByName("twitter:description", fields.description);
  upsertMetaByName("twitter:image", fields.image);
  if (siteSeo.twitterSite) {
    upsertMetaByName("twitter:site", siteSeo.twitterSite);
  }

  upsertCanonical(fields.canonical);
  upsertJsonLd(fields.jsonLd);
}

export function buildOrganizationJsonLd(siteData, siteSeo) {
  const contact = siteData?.contact ?? {};
  const booking = siteData?.booking ?? {};
  return {
    "@context": "https://schema.org",
    "@type": ["MedicalBusiness", "ProfessionalService"],
    name: siteSeo.siteName,
    url: siteSeo.siteUrl,
    image: absoluteUrl(siteSeo.siteUrl, siteSeo.defaultImage),
    description: siteSeo.defaultDescription,
    telephone: contact.phone,
    email: booking.email,
    address: contact.address
      ? {
          "@type": "PostalAddress",
          streetAddress: contact.address,
          addressLocality: "Chennai",
          addressRegion: "Tamil Nadu",
          addressCountry: "IN",
        }
      : undefined,
    areaServed: ["Chennai", "India"],
    sameAs: (siteData?.footer?.social ?? []).map((s) => s.href).filter(Boolean),
  };
}

export function buildArticleJsonLd(post, siteSeo, canonical) {
  const authorName = post?.author?.name ?? siteSeo.siteName;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.summary,
    datePublished: post.date,
    image: post.coverImage ? absoluteUrl(siteSeo.siteUrl, post.coverImage) : undefined,
    author: { "@type": "Person", name: authorName },
    publisher: {
      "@type": "Organization",
      name: siteSeo.siteName,
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl(siteSeo.siteUrl, "/images/logo.png"),
      },
    },
    mainEntityOfPage: canonical,
  };
}

export function buildEventJsonLd(event, siteSeo, canonical) {
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.summary ?? event.description,
    startDate: event.date,
    eventAttendanceMode:
      event.mode?.toLowerCase().includes("online")
        ? "https://schema.org/OnlineEventAttendanceMode"
        : "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    location:
      event.mode?.toLowerCase().includes("online")
        ? { "@type": "VirtualLocation", url: canonical }
        : {
            "@type": "Place",
            name: event.location ?? "The Mindful Heart",
            address: {
              "@type": "PostalAddress",
              addressLocality: "Chennai",
              addressRegion: "Tamil Nadu",
              addressCountry: "IN",
            },
          },
    image: event.poster ? absoluteUrl(siteSeo.siteUrl, event.poster) : undefined,
    organizer: { "@type": "Organization", name: siteSeo.siteName, url: siteSeo.siteUrl },
    url: canonical,
  };
}

export function buildPersonJsonLd(member, siteSeo, canonical) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: member.name,
    jobTitle: member.role,
    description: member.focus,
    image: member.image ? absoluteUrl(siteSeo.siteUrl, member.image) : undefined,
    url: canonical,
    worksFor: { "@type": "Organization", name: siteSeo.siteName, url: siteSeo.siteUrl },
  };
}

export function buildBreadcrumbJsonLd(crumbs, siteSeo) {
  if (!crumbs?.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(siteSeo.siteUrl, crumb.path),
    })),
  };
}

export function buildFaqPageJsonLd(faqConfig) {
  const mainEntity = [];
  for (const category of faqConfig?.categories ?? []) {
    for (const item of category?.items ?? []) {
      if (!item?.question || !item?.answer) continue;
      mainEntity.push({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      });
    }
  }
  if (!mainEntity.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity,
  };
}

/** Combine multiple schema.org objects for one JSON-LD script tag */
export function packageJsonLd(schemas) {
  const list = (schemas ?? []).filter(Boolean);
  if (!list.length) return null;
  if (list.length === 1) return list[0];
  return {
    "@context": "https://schema.org",
    "@graph": list.map((schema) => {
      const { "@context": _context, ...rest } = schema;
      return rest;
    }),
  };
}