import { timingSafeEqual } from "node:crypto";
import {
  createError,
  defineEventHandler,
  getRequestHeader,
  getRequestURL,
  readValidatedBody,
  setResponseStatus,
} from "h3";
import { z } from "zod";
import { internalToken } from "#server/utils/internalToken";
import { recordClick } from "#server/utils/recordClick";

const clickSchema = z.object({
  country: z.string().nullish(),
  ip: z.string().nullish(),
  language: z.string().nullish(),
  linkId: z.string(),
  referrer: z.string().nullish(),
  slug: z.string(),
  url: z.string(),
  userAgent: z.string().nullish(),
});

/** Records a click for a redirect that proxy.ts has already served. */
export default defineEventHandler(async (event) => {
  const token = internalToken();
  const expected = Buffer.from(`Bearer ${token}`);
  const received = Buffer.from(getRequestHeader(event, "authorization") ?? "");

  if (
    !token ||
    received.length !== expected.length ||
    !timingSafeEqual(received, expected)
  ) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }

  const click = await readValidatedBody(event, clickSchema.parse);

  await recordClick({ ...click, hostname: getRequestURL(event).hostname });

  setResponseStatus(event, 204);

  return null;
});
