/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config) => {
    // Handle pdf-parse and other binary modules
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      path: false,
      crypto: false,
    };

    // Ignore test files and data directories
    config.resolve.alias = {
      ...config.resolve.alias,
    };

    return config;
  },
  serverExternalPackages: ['pdf-parse', 'mammoth']
};

export default nextConfig;
