/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  // Phones / other computers on the same Wi-Fi open the dev server by its LAN IP (http://192.168.x.x:3000). Next 16 blocks
  // dev assets (JS chunks, HMR) for any host not listed here, so the page loads but React never starts (login seems stuck).
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*"],
  cacheComponents: true,
  // The quotation PDF is made with headless Chrome (lib/quotationPdf.js): these packages must stay outside the bundle.
  serverExternalPackages: ["puppeteer-core", "@sparticuz/chromium"],
  // ...and the pictures of the proposal (public/proposal) are read from disk by that route, so they must ship with it.
  outputFileTracingIncludes: { "/api/leads/[id]/send-quotation": ["./public/proposal/**/*"] },
  // Dev only. Turbopack's saved dev cache (.next/dev/cache) is restored on every `npm run dev`; after a restart with a
  // tab still open (and files changed meanwhile) the dev server kept rebuilding and the browser reloaded the page many
  // times. Starting without that cache is a little slower but stable. Production (build / start) is not affected.
  experimental: { turbopackFileSystemCacheForDev: false },
  // The home page is the dashboard. A config redirect, not redirect() in app/page.js: that throws NEXT_REDIRECT while the
  // route is prerendered and the dev server logged "Could not validate `instant`" for "/" (same result for the user).
  async redirects() {
    return [
      { source: "/", destination: "/dashboard", permanent: false },
      { source: "/cash-dispatch", destination: "/dispatch", permanent: false }, // merged into Dispatch
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
