import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const configuredPort = Number(env.VITE_DEV_SERVER_PORT ?? 5173);
  const allowedHosts = env.VITE_ALLOWED_HOSTS?.split(",")
    .map((host) => host.trim())
    .filter(Boolean);
  const tunnelHostConfig = allowedHosts && allowedHosts.length > 0 ? { allowedHosts } : {};

  return {
    server: {
      host: true,
      port: Number.isFinite(configuredPort) ? configuredPort : 5173,
      ...tunnelHostConfig,
    },
    preview: {
      host: true,
      port: Number.isFinite(configuredPort) ? configuredPort : 5173,
      ...tunnelHostConfig,
    },
  };
});
