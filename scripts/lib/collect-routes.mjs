export function getPostSlug(post) {
  return post?.slug ?? post?.id ?? "";
}

export function getEventsList(config) {
  if (Array.isArray(config?.events) && config.events.length > 0) return config.events;
  return [...(config?.ongoing ?? []), ...(config?.completed ?? [])];
}

/** Public pathnames for sitemap + static HTML prerender */
export function collectRoutePaths({ events, blogs, team }) {
  const paths = ["/", "/our-story", "/services", "/team", "/resources", "/events", "/blogs", "/book"];

  getEventsList(events).forEach((event) => {
    const slug = event.slug ?? event.id;
    if (slug) paths.push(`/events/${slug}`);
  });

  (blogs?.posts ?? []).forEach((post) => {
    const slug = getPostSlug(post);
    if (slug) paths.push(`/blogs/${slug}`);
  });

  (team ?? []).forEach((member) => {
    if (member.slug) paths.push(`/team/${member.slug}`);
  });

  return [...new Set(paths)];
}