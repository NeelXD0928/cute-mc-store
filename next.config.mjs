/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "mc-heads.net",
      },
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  async redirects() {
    // /payment used to be a copy of /checkout; keep old links working.
    return [{ source: "/payment", destination: "/checkout", permanent: false }];
  },
};

export default nextConfig;
