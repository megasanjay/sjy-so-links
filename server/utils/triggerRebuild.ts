import { waitUntil } from "@vercel/functions";

/**
 * Redeploys the site so proxy.ts picks up a link change. Runs after the
 * response is sent, and does nothing when no deploy hook is configured.
 */
export const triggerRebuild = () => {
  const hookUrl = process.env.VERCEL_DEPLOY_HOOK_URL;

  if (!hookUrl) return;

  waitUntil(
    fetch(hookUrl, { method: "POST", signal: AbortSignal.timeout(10_000) })
      .then((response) => {
        if (!response.ok) {
          console.error(`Deploy hook responded with ${response.status}`);
        }
      })
      // Only the error's name: the hook URL is a secret
      .catch((error) =>
        console.error("Failed to trigger a rebuild", error?.name),
      ),
  );
};
