/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable typed routes for compile-time safety
  typedRoutes: true,

  webpack: (config) => {
    // Handle PDF.js worker
    config.resolve.alias.canvas = false;

    // Configure WebAssembly support
    config.experiments = {
      ...config.experiments,
      asyncWebAssembly: true,
    };

    return config;
  },

  // Allow loading worker from CDN
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Cross-Origin-Embedder-Policy",
            value: "require-corp",
          },
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin",
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
