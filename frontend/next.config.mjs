/** The browser only ever talks to this site; /api is forwarded to FastAPI. */
const api = process.env.API_URL || "http://127.0.0.1:8000";

export default {
  compress: false, // compression would buffer streamed replies
  experimental: { proxyTimeout: 120_000 },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${api}/api/:path*` }];
  },
  async headers() {
    return [{ source: "/(.*)", headers: [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ] }];
  },
};
