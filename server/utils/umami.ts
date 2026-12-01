import type { H3Event } from "h3";
import { getRequestHeader, getRequestURL } from "h3";
import { useRuntimeConfig } from "nitropack/runtime";

/**
 * Sends a short-link click to Umami as a custom event. Redirects happen
 * server-side, so the tracker script never runs for them.
 *
 * Never throws, and gives up after a short timeout so a slow or unreachable
 * Umami instance can't hold up the redirect.
 */
export const trackUmamiClick = async (
  event: H3Event,
  { ip, slug, url }: { ip?: string; slug: string; url: string },
) => {
  const { umami } = useRuntimeConfig();

  if (!umami.host || !umami.websiteId) return;

  const { hostname } = getRequestURL(event);
  const userAgent = getRequestHeader(event, "user-agent");

  // Umami drops requests without a user agent
  if (!userAgent) return;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": userAgent,
  };

  // Umami reads the client IP from these headers for geo and unique visitors
  if (ip) headers["X-Forwarded-For"] = ip;

  try {
    const response = await fetch(new URL(umami.endpoint, umami.host), {
      body: JSON.stringify({
        payload: {
          data: { slug, url },
          hostname,
          language: getRequestHeader(event, "accept-language")?.split(",")[0],
          name: "link-click",
          referrer: getRequestHeader(event, "referer") ?? "",
          url: `/${slug}`,
          website: umami.websiteId,
        },
        type: "event",
      }),
      headers,
      method: "POST",
      signal: AbortSignal.timeout(1500),
    });

    if (!response.ok) {
      console.error(`Umami responded with ${response.status}`);
    }
  } catch (error) {
    console.error("Failed to send click to Umami", error);
  }
};
