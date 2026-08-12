import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const excludedDirectories = new Set([".git", "dist", "node_modules", "public"]);
const markdownFiles = collectMarkdownFiles(root);
const failures = [];

for (const filePath of markdownFiles) {
  const markdown = readFileSync(filePath, "utf8");
  for (const match of markdown.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
    const rawTarget = match[1]?.trim().replace(/^<|>$/g, "");
    if (!rawTarget || /^(?:https?:|mailto:|#)/i.test(rawTarget)) continue;

    const pathWithoutAnchor = rawTarget.split(/[?#]/, 1)[0];
    if (!pathWithoutAnchor) continue;

    const decodedPath = decodeURIComponent(pathWithoutAnchor);
    const targetPath = decodedPath.startsWith("/")
      ? join(root, decodedPath.slice(1))
      : resolve(dirname(filePath), decodedPath);
    if (!existsSync(targetPath)) {
      failures.push(`${relative(root, filePath)} -> ${rawTarget}`);
    }
  }
}

if (failures.length > 0) {
  throw new Error(
    `Broken local Markdown links:\n${failures.map((item) => `- ${item}`).join("\n")}`,
  );
}

console.log(`Checked local links in ${markdownFiles.length} Markdown files.`);

function collectMarkdownFiles(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && excludedDirectories.has(entry.name)) continue;
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectMarkdownFiles(entryPath));
    } else if (extname(entry.name).toLowerCase() === ".md") {
      files.push(entryPath);
    }
  }
  return files;
}
