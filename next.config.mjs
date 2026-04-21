/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverComponentsExternalPackages: ["openai"],
  },
  webpack: (config) => {
    // Monaco ships its own workers; make sure Next/Webpack doesn't try to parse
    // them as modules when imported via @monaco-editor/react (which loads them
    // from the CDN by default, but we still guard against bundling issues).
    config.module.rules.push({
      test: /\.ttf$/,
      type: "asset/resource",
    });
    return config;
  },
};

export default nextConfig;
