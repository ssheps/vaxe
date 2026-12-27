import type { NextConfig } from "next";

const config: NextConfig = {
  devIndicators: false,
  // The dev server refuses its scripts to unknown hosts, and a phone comes by the address of the computer.
  allowedDevOrigins: process.env.PHONE_HOST ? [process.env.PHONE_HOST] : [],
  agentRules: false,
  experimental: { agentUpgrade: false },
  // The names of pictures do not change with their content: a day is safe, and
  // after it the old picture is shown while the new one is on its way. While the
  // scenes are being drawn, the new picture must be seen at once.
  headers: async () =>
    process.env.NODE_ENV !== "production"
      ? []
      : [
          {
            source: "/:picture([a-z-]+).webp",
            headers: [
              {
                key: "Cache-Control",
                value: "public, max-age=86400, stale-while-revalidate=604800",
              },
            ],
          },
        ],
};

export default config;
