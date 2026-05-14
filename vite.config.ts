import { defineConfig, loadEnv } from "vite";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0, must-revalidate",
  Expires: "0",
  Pragma: "no-cache",
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const configuredPort = Number(env.VITE_DEV_SERVER_PORT ?? 5173);
  const allowedHosts = env.VITE_ALLOWED_HOSTS?.split(",")
    .map((host) => host.trim())
    .filter(Boolean);
  const tunnelHostConfig = allowedHosts && allowedHosts.length > 0 ? { allowedHosts } : {};

  return {
    server: {
      headers: NO_STORE_HEADERS,
      host: true,
      port: Number.isFinite(configuredPort) ? configuredPort : 5173,
      ...tunnelHostConfig,
    },
    preview: {
      headers: NO_STORE_HEADERS,
      host: true,
      port: Number.isFinite(configuredPort) ? configuredPort : 5173,
      ...tunnelHostConfig,
    },
  };
});
