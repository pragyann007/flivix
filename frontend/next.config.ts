import type { NextConfig } from "next";

const apiTarget =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  skipTrailingSlashRedirect: true,
  async rewrites() {
  return [
    {
      source: "/api/auth/sync",
      destination: `${apiTarget}/api/auth/sync/`,
    },
    {
      source: "/api/auth/sync/",
      destination: `${apiTarget}/api/auth/sync/`,
    },
    {
      source: "/api/auth/me",
      destination: `${apiTarget}/api/auth/me/`,
    },
    {
      source: "/api/auth/me/",
      destination: `${apiTarget}/api/auth/me/`,
    },
    {
      source: "/api/knowledge",
      destination: `${apiTarget}/api/knowledge/`,
    },
    {
      source: "/api/knowledge/",
      destination: `${apiTarget}/api/knowledge/`,
    },
    {
      source: "/api/knowledge/persona",
      destination: `${apiTarget}/api/knowledge/persona/`,
    },
    {
      source: "/api/knowledge/persona/",
      destination: `${apiTarget}/api/knowledge/persona/`,
    },
    {
      source: "/api/knowledge/:id",
      destination: `${apiTarget}/api/knowledge/:id/`,
    },
    {
      source: "/api/knowledge/:id/",
      destination: `${apiTarget}/api/knowledge/:id/`,
    },
    {
      source: "/api/ebooks",
      destination: `${apiTarget}/api/ebooks/`,
    },
    {
      source: "/api/ebooks/",
      destination: `${apiTarget}/api/ebooks/`,
    },
    {
      source: "/api/ebooks/:id",
      destination: `${apiTarget}/api/ebooks/:id/`,
    },
    {
      source: "/api/ebooks/:id/",
      destination: `${apiTarget}/api/ebooks/:id/`,
    },
    {
      source: "/api/ebooks/:id/outline_approval",
      destination: `${apiTarget}/api/ebooks/:id/outline_approval/`,
    },
    {
      source: "/api/ebooks/:id/outline_approval/",
      destination: `${apiTarget}/api/ebooks/:id/outline_approval/`,
    },
    {
      source: "/api/ebooks/:id/retry",
      destination: `${apiTarget}/api/ebooks/:id/retry/`,
    },
    {
      source: "/api/ebooks/:id/retry/",
      destination: `${apiTarget}/api/ebooks/:id/retry/`,
    },
    {
      source: "/api/ebooks/:id/themes",
      destination: `${apiTarget}/api/ebooks/:id/themes/`,
    },
    {
      source: "/api/ebooks/:id/themes/",
      destination: `${apiTarget}/api/ebooks/:id/themes/`,
    },
    {
      source: "/api/ebooks/:id/themes/:themeId",
      destination: `${apiTarget}/api/ebooks/:id/themes/:themeId/`,
    },
    {
      source: "/api/ebooks/:id/themes/:themeId/",
      destination: `${apiTarget}/api/ebooks/:id/themes/:themeId/`,
    },
    {
      source: "/api/ebooks/:id/preview",
      destination: `${apiTarget}/api/ebooks/:id/preview/`,
    },
    {
      source: "/api/ebooks/:id/preview/",
      destination: `${apiTarget}/api/ebooks/:id/preview/`,
    },
    {
      source: "/api/ebooks/:id/download",
      destination: `${apiTarget}/api/ebooks/:id/download/`,
    },
    {
      source: "/api/ebooks/:id/download/",
      destination: `${apiTarget}/api/ebooks/:id/download/`,
    },
  ];
},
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
