import {codes} from "@/lib/atlas-copy";
import {stories} from "@/lib/stories";
import type { MetadataRoute } from "next";
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").href.replace(/\/$/, "");
  return ["/", "/atlas/", "/stories/", ...codes.map(c=>"/atlas/"+c.toLowerCase()+"/"), ...stories.map(s=>"/stories/"+s.slug+"/"), "/guide/", "/about/", "/sources/", "/privacy/", "/legal/"].map(
    (path) => ({ url: `${base}${path}`, changeFrequency: "monthly" as const }),
  );
}
