import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    '*.trycloudflare.com',
    '192.168.1.67',
    'localhost:3000',
  ],
};

export default nextConfig;
