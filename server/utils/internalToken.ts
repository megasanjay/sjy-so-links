import { createHash } from "node:crypto";
import { useRuntimeConfig } from "nitropack/runtime";

/**
 * Token proxy.ts sends to /api/internal/*. Derived from the app secret, so the
 * secret itself is never sent. Undefined when no secret is configured.
 */
export const internalToken = () => {
  const { appSecret } = useRuntimeConfig();

  return appSecret
    ? createHash("sha256").update(`internal:${appSecret}`).digest("hex")
    : undefined;
};
