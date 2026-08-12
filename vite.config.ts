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
  const allowLan = env.VITE_DEV_LAN === "true";
  const allowSceneSettingsWrite = env.VITE_SCENE_SETTINGS_WRITE === "true";

  return {
    build: {
      // Scene binaries are contributor-owned data, not part of the source application bundle.
      copyPublicDir: false,
    },
    server: {
      headers: NO_STORE_HEADERS,
      host: allowLan ? "0.0.0.0" : "127.0.0.1",
      port: Number.isFinite(configuredPort) ? configuredPort : 5173,
    },
    preview: {
      headers: NO_STORE_HEADERS,
      host: allowLan ? "0.0.0.0" : "127.0.0.1",
      port: Number.isFinite(configuredPort) ? configuredPort : 5173,
    },
    plugins: [
      sceneSettingsPlugin({ allowWrite: allowSceneSettingsWrite }),
      sceneCatalogPlugin(),
      projectDocumentationPlugin(),
    ],
  };
});

function sceneCatalogPlugin(): Plugin {
  const catalogFiles = ["scenes.json", "scenes.example.json", "scenes.vercel.json"] as const;
  return {
    async generateBundle() {
      for (const fileName of catalogFiles) {
        this.emitFile({
          fileName: `config/${fileName}`,
          source: await readFile(join(process.cwd(), "public", "config", fileName), "utf8"),
          type: "asset",
        });
      }
    },
    name: "morph-lab-scene-catalogs",
  };
}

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

function sceneSettingsPlugin({ allowWrite }: { readonly allowWrite: boolean }): Plugin {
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
          if (!allowWrite) {
            response.writeHead(403, { "Content-Type": "application/json" });
            response.end(
              JSON.stringify({
                error: "Scene settings writes are disabled. Start with npm run dev:scene-editor.",
              }),
            );
            return;
          }

          const contentType = request.headers["content-type"] ?? "";
          if (!contentType.toLowerCase().startsWith("application/json")) {
            response.writeHead(415, { "Content-Type": "application/json" });
            response.end(JSON.stringify({ error: "Content-Type must be application/json." }));
            return;
          }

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
  let byteLength = 0;
  for await (const chunk of request) {
    const buffer = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
    byteLength += buffer.byteLength;
    if (byteLength > 64 * 1024) {
      throw new Error("Scene settings payload exceeds 64 KiB.");
    }
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}
