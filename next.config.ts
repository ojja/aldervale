import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fully static export: the page has no server runtime, so it can be served
  // from any static host (Cloudflare Pages, GitHub Pages, Netlify, ...).
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
