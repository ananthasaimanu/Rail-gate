import type { NextConfig } from "next";

// Static export so the site can be hosted anywhere that serves static files,
// including GitHub Pages (see .github/workflows/pages.yml). Set
// NEXT_PUBLIC_BASE_PATH to the repo/path prefix when the site is served from
// a subpath — GitHub Pages project sites live at https://<user>.github.io/<repo>/.
// Leave it unset for root hosting (Vercel, a custom domain, or `npm run dev`).
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  ...(basePath ? { basePath } : {}),
};

export default nextConfig;
