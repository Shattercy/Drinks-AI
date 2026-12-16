import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

function nextConfig(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    return {
      devIndicators: false,
      ...(process.env.DRINK_GUIDE_PREVIEW_THREADS === "1" ? { experimental: { workerThreads: true } } : {}),
    };
  }

  return {};
}

export default nextConfig;
