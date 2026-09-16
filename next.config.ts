import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets the dev server (HMR, route handlers, etc.) accept requests coming
  // through an ngrok tunnel during testing - ngrok gives you a new random
  // subdomain each session, so this is a wildcard rather than one fixed
  // hostname. Dev-only; doesn't apply to production builds.
  allowedDevOrigins: ["*.ngrok-free.app", "*.ngrok-free.dev"],
};

export default nextConfig;
