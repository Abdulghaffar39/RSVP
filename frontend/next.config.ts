import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export: this app is a pure client-rendered SPA hosted on S3 + CloudFront.
  // All data comes from the backend REST API (see src/lib/api-client.ts) — there is
  // no Next.js server at runtime, so no Server Actions, middleware, or API routes.
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
