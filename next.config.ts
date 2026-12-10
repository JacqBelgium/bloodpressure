import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The legal pages read these files at request time, so they must be deployed along.
  outputFileTracingIncludes: {
    "/privacy": ["./content/legal/*.md"],
    "/terms": ["./content/legal/*.md"],
  },
};

export default nextConfig;
