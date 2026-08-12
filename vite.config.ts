import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { type Plugin, defineConfig, loadEnv } from "vite";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0, must-revalidate",
  Expires: "0",
  Pragma: "no-cache",
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const configuredPort = Number(env.VITE_DEV_SERVER_PORT ?? 5173);

  return {
    server: {
      headers: NO_STORE_HEADERS,
      host: true,
      port: Number.isFinite(configuredPort) ? configuredPort : 5173,
    },
    preview: {
      headers: NO_STORE_HEADERS,
      host: true,
      port: Number.isFinite(configuredPort) ? configuredPort : 5173,
    },
    plugins: [sceneSettingsPlugin(), projectDocumentationPlugin()],
  };
});

function projectDocumentationPlugin(): Plugin {
  const documentationFiles = ["fractal-effects.md", "porting-fractal-effects-to-3dgs.md"] as const;
  const readDocumentation = (root: string, fileName: (typeof documentationFiles)[number]) =>
    readFile(join(root, "docs", fileName), "utf8");
  return {
    configureServer(server) {
      for (const fileName of documentationFiles) {
        server.middlewares.use(`/docs/${fileName}`, async (_request, response) => {
          try {
            response.writeHead(200, { "Content-Type": "text/markdown; charset=utf-8" });
            response.end(await readDocumentation(server.config.root, fileName));
          } catch {
            response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
            response.end("Project documentation was not found.");
          }
        });
      }
    },
    async generateBundle() {
      for (const fileName of documentationFiles) {
        this.emitFile({
          fileName: `docs/${fileName}`,
          source: await readDocumentation(process.cwd(), fileName),
          type: "asset",
        });
      }
    },
    name: "morph-lab-project-documentation",
  };
}

function sceneSettingsPlugin(): Plugin {
  return {
    configureServer(server) {
      server.middlewares.use("/api/scene-settings", async (request, response) => {
        const sceneId = decodeURIComponent(request.url?.replace(/^\/+/, "") ?? "");
        if (!/^[a-z0-9-]+$/.test(sceneId)) {
          response.writeHead(400, { "Content-Type": "application/json" });
          response.end(JSON.stringify({ error: "Invalid scene id." }));
          return;
        }

        const settingsPath = join(
          server.config.root,
          "public",
          "assets",
          "world-labs-scenes",
          sceneId,
          "scene.json",
        );

        if (request.method === "GET") {
          try {
            response.writeHead(200, { "Content-Type": "application/json" });
            response.end(await readFile(settingsPath, "utf8"));
          } catch {
            response.writeHead(404, { "Content-Type": "application/json" });
            response.end(JSON.stringify({ error: "Scene settings not found." }));
          }
          return;
        }

        if (request.method === "PUT") {
          try {
            const body = await readRequestBody(request);
            await writeFile(settingsPath, `${JSON.stringify(JSON.parse(body), null, 2)}\n`, "utf8");
            response.writeHead(204);
            response.end();
          } catch {
            response.writeHead(400, { "Content-Type": "application/json" });
            response.end(JSON.stringify({ error: "Invalid scene settings payload." }));
          }
          return;
        }

        response.writeHead(405, { Allow: "GET, PUT" });
        response.end();
      });
    },
    name: "morph-lab-scene-settings",
  };
}

async function readRequestBody(request: import("node:http").IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}
