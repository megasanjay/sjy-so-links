import "dotenv/config";
import { writeFile } from "node:fs/promises";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../shared/generated/client";

/**
 * Bakes every enabled link into proxy-links.generated.js for proxy.ts.
 *
 * Without a deploy hook, nothing would rebuild the site when a link changes
 * and edited links would keep their old destination. The map is left empty in
 * that case, so every redirect uses the database instead.
 */
const OUTPUT = new URL("../proxy-links.generated.js", import.meta.url);

const getLinks = async () => {
  if (!process.env.VERCEL_DEPLOY_HOOK_URL) {
    console.warn(
      "VERCEL_DEPLOY_HOOK_URL is not set: redirects will use the database",
    );

    return [];
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });

  try {
    return await prisma.link.findMany({
      orderBy: { slug: "asc" },
      select: { id: true, slug: true, url: true },
      where: { enabled: true },
    });
  } finally {
    await prisma.$disconnect();
  }
};

// A database error fails the build on purpose: the previous deployment stays
// live rather than being replaced by one with missing links.
const links = await getLinks();

const map = Object.fromEntries(
  links.map(({ id, slug, url }) => [slug, { id, url }]),
);

await writeFile(OUTPUT, `export const links = ${JSON.stringify(map)};\n`);

console.log(`Baked ${links.length} links into the proxy`);
