import { useEffect, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { useSiteData } from "../context/SiteDataContext";
import { applyPageSeo, getSeoConfig } from "../utils/seo";
import { resolveRouteSeo } from "../utils/resolveRouteSeo";

export default function RouteSeo() {
  const { pathname } = useLocation();
  const { siteData, events, blogs, team, faq } = useSiteData();

  const pageSeo = useMemo(
    () => resolveRouteSeo({ pathname, siteData, events, blogs, team, faq }),
    [pathname, siteData, events, blogs, team, faq],
  );

  const siteSeo = useMemo(() => getSeoConfig(siteData), [siteData]);

  useEffect(() => {
    applyPageSeo(pageSeo, siteSeo);
  }, [pageSeo, siteSeo]);

  return null;
}