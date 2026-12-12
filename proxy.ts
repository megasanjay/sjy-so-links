import { createHash } from "node:crypto";
import { links } from "./proxy-links.generated.js";

/**
 * Vercel Routing Middleware: serves short links close to the visitor, without
 * a database lookup. The slug map is baked in at build time by
 * scripts/generate-proxy-links.ts, and changing a link triggers a rebuild.
 *
 * Slugs that aren't in the map (e.g. a link added moments ago) continue to
 * server/middleware/redirect.ts, which looks them up in the database.
 *
 * Returning nothing lets the request continue to the app.
 *
 * Keep this file free of packages, since they add to its cold start. Even
 * @vercel/functions pulls in some 20 others.
 */
export const config = {
  // Single-segment paths made of slug characters. Files with an extension and
  // nested paths (/_nuxt/..., /api/...) never reach the proxy.
  matcher: ["/:slug([a-zA-Z0-9][a-zA-Z0-9_-]*)"],
};

const recordClick = async (request: Request, linkId: string, slug: string) => {
  const { headers } = request;

  try {
    const response = await fetch(new URL("/api/internal/click", request.url), {
      body: JSON.stringify({
        country: headers.get("x-vercel-ip-country"),
        ip: headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
        language: headers.get("accept-language"),
        linkId,
        referrer: headers.get("referer"),
        slug,
        url: links[slug]!.url,
        userAgent: headers.get("user-agent"),
      }),
      headers: {
        // Must match internalToken() in server/utils/internalToken.ts
        Authorization: `Bearer ${createHash("sha256")
          .update(`internal:${process.env.NUXT_APP_SECRET}`)
          .digest("hex")}`,
        "Content-Type": "application/json",
      },
      method: "POST",
    });

    if (!response.ok) {
      console.error(`Failed to record click: ${response.status}`);
    }
  } catch (error) {
    console.error("Failed to record click", error);
  }
};

export default function proxy(
  request: Request,
  context: { waitUntil: (promise: Promise<unknown>) => void },
) {
  if (request.method !== "GET" && request.method !== "HEAD") return;

  const slug = new URL(request.url).pathname
    .replace(/^\/|\/$/g, "")
    .toLowerCase();

  // hasOwn, so slugs like "constructor" don't match Object.prototype
  if (!Object.hasOwn(links, slug)) return;

  const { id, url } = links[slug]!;

  // Runs after the redirect has been sent
  if (request.method === "GET") {
    context.waitUntil(recordClick(request, id, slug));
  }

  // 302 (not 301) so browsers don't cache the redirect and every visit is
  // tracked. URL.href percent-encodes characters that headers can't hold.
  return new Response(null, {
    headers: { Location: new URL(url).href },
    status: 302,
  });
}
