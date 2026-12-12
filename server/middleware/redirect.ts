import { waitUntil } from "@vercel/functions";
import {
  defineEventHandler,
  getRequestHeader,
  getRequestIP,
  getRequestURL,
  sendRedirect,
} from "h3";
import prisma from "#server/utils/prisma";
import { recordClick } from "#server/utils/recordClick";
import { isValidSlug } from "#shared/utils/slug";

/**
 * Serves short links: GET /<slug> -> 302 to the link's URL, recording a click.
 * Anything that isn't a single-segment path matching an enabled link falls
 * through to the Nuxt app (which renders a 404 for unknown paths).
 *
 * On Vercel, proxy.ts answers most short links before they get here. This
 * covers links added since the last build, and every link on other hosts.
 */
export default defineEventHandler(async (event) => {
  if (event.method !== "GET" && event.method !== "HEAD") return;

  const { hostname, pathname } = getRequestURL(event);
  const match = /^\/([^/]+)\/?$/.exec(pathname);

  if (!match) return;

  // Valid slugs are plain ASCII, so no decoding is needed
  const slug = match[1]!.toLowerCase();

  if (!isValidSlug(slug)) return;

  const link = await prisma.link.findUnique({
    select: { id: true, url: true, enabled: true },
    where: { slug },
  });

  if (!link || !link.enabled) return;

  if (event.method === "GET") {
    // waitUntil keeps the function alive on Vercel until the click is saved,
    // without holding up the redirect. Elsewhere it does nothing, and the
    // long-running server finishes the work anyway.
    waitUntil(
      recordClick({
        country:
          getRequestHeader(event, "cf-ipcountry") ??
          getRequestHeader(event, "x-vercel-ip-country"),
        hostname,
        ip: getRequestIP(event, { xForwardedFor: true }),
        language: getRequestHeader(event, "accept-language"),
        linkId: link.id,
        referrer: getRequestHeader(event, "referer"),
        slug,
        url: link.url,
        userAgent: getRequestHeader(event, "user-agent"),
      }),
    );
  }

  // 302 (not 301) so browsers don't cache the redirect and every visit is tracked
  return sendRedirect(event, link.url, 302);
});
