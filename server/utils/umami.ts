import { useRuntimeConfig } from "nitropack/runtime";
import type { ClickDetails } from "#server/utils/recordClick";

/**
 * Sends a short-link click to Umami as a custom event. Redirects happen
 * server-side, so the tracker script never runs for them.
 *
 * Never throws, and gives up after a short timeout so a slow or unreachable
 * Umami instance can't keep the function running.
 */
export const trackUmamiClick = async ({
  hostname,
  ip,
  language,
  referrer,
  slug,
  url,
  userAgent,
}: ClickDetails) => {
  const { umami } = useRuntimeConfig();

  if (!umami.host || !umami.websiteId) return;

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
          language: language?.split(",")[0],
          name: "link-click",
          referrer: referrer ?? "",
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
