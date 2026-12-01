// https://nuxt.com/docs/api/configuration/nuxt-config
const umamiHost = "https://umami.sanjaysoundarajan.dev";
const umamiWebsiteId = "94d622a6-b9bc-480b-bdb5-4d40c78080f7";

export default defineNuxtConfig({
  compatibilityDate: "2025-01-16",

  app: {
    head: {
      script: [
        {
          defer: true,
          src: `${umamiHost}/mushroom`,
          "data-website-id": umamiWebsiteId,
        },
      ],
    },
  },

  css: ["~/assets/css/main.css"],

  devtools: { enabled: true },

  explicitImports: {
    mode: { imports: "strict", components: "strict", server: "strict" },
  },

  modules: [
    "@nuxt/ui",
    "nuxt-auth-utils",
    "dayjs-nuxt",
    "@nuxt/eslint",
    "nuxt-explicit-imports",
  ],

  runtimeConfig: {
    // Server-side click tracking for short-link redirects.
    // Override with NUXT_UMAMI_HOST / NUXT_UMAMI_WEBSITE_ID / NUXT_UMAMI_ENDPOINT
    umami: {
      endpoint: "/api/send",
      host: umamiHost,
      websiteId: umamiWebsiteId,
    },

    public: {
      enableSignup: false,
    },
  },

  // The homepage goes to the personal site in production, and to the admin
  // page in `nuxt dev`
  $development: {
    routeRules: {
      "/": { redirect: { statusCode: 302, to: "/links" } },
    },
  },

  $production: {
    routeRules: {
      "/": {
        redirect: { statusCode: 302, to: "https://sanjaysoundarajan.dev" },
      },
    },
  },

  routeRules: {
    "/**": {
      headers: {
        "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
      },
    },
  },

  eslint: {},

  vite: {
    optimizeDeps: {
      include: [
        "@vue/devtools-core",
        "@vue/devtools-kit",
        "dayjs", // CJS
        "dayjs/plugin/updateLocale", // CJS
        "dayjs/plugin/relativeTime", // CJS
        "dayjs/plugin/utc", // CJS
      ],
    },
  },
});
