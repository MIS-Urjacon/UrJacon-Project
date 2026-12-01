/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  // Phones / other computers on the same Wi-Fi open the dev server by its LAN IP (http://192.168.x.x:3000). Next 16 blocks
  // dev assets (JS chunks, HMR) for any host not listed here, so the page loads but React never starts (login seems stuck).
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*"],
  cacheComponents: true,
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
