import { createHash } from "node:crypto";
import { useRuntimeConfig } from "nitropack/runtime";
import prisma from "#server/utils/prisma";
import { trackUmamiClick } from "#server/utils/umami";

export type ClickDetails = {
  country?: string | null;
  hostname: string;
  ip?: string | null;
  language?: string | null;
  linkId: string;
  referrer?: string | null;
  slug: string;
  url: string;
  userAgent?: string | null;
};

const truncate = (value: string | null | undefined, max: number) =>
  value ? value.slice(0, max) : null;

/** Stores a click and sends it to Umami. Never throws. */
export const recordClick = async (click: ClickDetails) => {
  // The app secret (NUXT_APP_SECRET) doubles as the IP-hash salt
  const salt = String(useRuntimeConfig().appSecret ?? "");

  const saveClick = prisma.click
    .create({
      data: {
        country: truncate(click.country, 8),
        ipHash: click.ip
          ? createHash("sha256").update(`${salt}:${click.ip}`).digest("hex")
          : null,
        linkId: click.linkId,
        referrer: truncate(click.referrer, 2048),
        userAgent: truncate(click.userAgent, 512),
      },
    })
    .catch((error) => console.error("Failed to record click", error));

  await Promise.all([saveClick, trackUmamiClick(click)]);
};
