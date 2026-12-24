import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSiteData } from "../context/SiteDataContext";
import { findEventBySlug, getEventPoster, isEventUpcoming } from "../utils/eventSlugs";
import { imageAlt } from "../utils/helpers";

export default function HomePromoOverlay() {
  const { siteData, events } = useSiteData();
  const promo = siteData?.homePromo;
  const [visible, setVisible] = useState(false);

  const event = promo?.eventSlug ? findEventBySlug(events, promo.eventSlug) : null;
  const showPromo =
    promo?.enabled &&
    event &&
    (promo.requireUpcoming === false || isEventUpcoming(event.date));

  useEffect(() => {
    if (!showPromo) {
      setVisible(false);
      return;
    }
    const key = promo.dismissStorageKey ?? `tmh-home-promo-${promo.eventSlug}`;
    try {
      if (localStorage.getItem(key) === "1") return;
    } catch {
      /* private browsing */
    }
    setVisible(true);
  }, [showPromo, promo?.dismissStorageKey, promo?.eventSlug]);

  if (!showPromo || !visible) return null;

  const poster = promo.image ?? getEventPoster(event);
  const href = promo.href ?? `/events/${promo.eventSlug}`;
  const title = promo.title ?? event.title;
  const summary = promo.summary ?? event.summary;
  const eyebrow = promo.eyebrow ?? "Upcoming";
  const ctaLabel = promo.ctaLabel ?? "Learn more";

  const dismiss = () => {
    const key = promo.dismissStorageKey ?? `tmh-home-promo-${promo.eventSlug}`;
    try {
      localStorage.setItem(key, "1");
    } catch {
      /* ignore */
    }
    setVisible(false);
  };

  return (
    <div
      className="fixed bottom-4 left-4 right-4 z-[120] sm:left-auto sm:right-6 sm:max-w-sm"
      role="dialog"
      aria-labelledby="home-promo-title"
      aria-describedby="home-promo-summary"
    >
      <div className="soft-panel flex gap-3 border border-brand-sky/40 p-3 shadow-lg sm:p-4">
        {poster ? (
          <Link to={href} className="hidden shrink-0 sm:block" onClick={dismiss}>
            <img
              src={poster}
              alt={imageAlt(title, "Course poster")}
              className="h-20 w-16 rounded-lg object-contain bg-brand-rose/15"
              loading="lazy"
            />
          </Link>
        ) : null}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-sky-800">{eyebrow}</p>
            <button
              type="button"
              onClick={dismiss}
              className="-mr-1 -mt-1 rounded-full px-2 py-0.5 text-lg leading-none text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Dismiss announcement"
            >
              ×
            </button>
          </div>
          <p id="home-promo-title" className="font-heading text-base leading-snug text-slate-900">
            <Link to={href} className="hover:text-sky-800" onClick={dismiss}>
              {title}
            </Link>
          </p>
          {summary ? (
            <p id="home-promo-summary" className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600">
              {summary}
            </p>
          ) : null}
          <Link
            to={href}
            onClick={dismiss}
            className="mt-2 inline-block text-sm font-semibold text-sky-800 underline decoration-brand-sky/50 underline-offset-2 hover:text-sky-950"
          >
            {ctaLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}