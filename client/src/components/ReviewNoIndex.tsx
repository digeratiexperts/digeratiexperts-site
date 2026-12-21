import { useEffect } from "react";
import { Helmet } from "react-helmet-async";

/**
 * Review-only pages (/store-old, /store-v3) stay out of search results. The page
 * underneath may set its own robots tag through useSEO, so keep re-applying
 * noindex while the review page is mounted.
 */
export default function ReviewNoIndex() {
  useEffect(() => {
    const apply = () => {
      const tags = document.head.querySelectorAll<HTMLMetaElement>('meta[name="robots"]');
      if (tags.length === 0) {
        const meta = document.createElement("meta");
        meta.name = "robots";
        meta.content = "noindex, nofollow";
        document.head.appendChild(meta);
        return;
      }
      tags.forEach((tag) => {
        if (tag.content !== "noindex, nofollow") tag.content = "noindex, nofollow";
      });
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: ["content"] });
    return () => observer.disconnect();
  }, []);
  return (
    <Helmet>
      <meta name="robots" content="noindex, nofollow" />
    </Helmet>
  );
}
