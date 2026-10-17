import type { Config } from "@react-router/dev/config";

export default {
  // Every page is rendered on the server (directive §13.7, punch list §1).
  ssr: true,
} satisfies Config;
