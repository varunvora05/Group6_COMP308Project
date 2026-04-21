import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const configDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = configDir.replace(/\\/g, "/");
const entryHtml = path.resolve(configDir, "index.html");
const cacheDir = path.resolve(configDir, "node_modules", ".vite");

if (process.platform === "win32") {
  const originalRelative = path.relative.bind(path);

  path.relative = (from, to) => {
    const relativePath = originalRelative(from, to);

    if (!path.isAbsolute(relativePath)) {
      return relativePath;
    }

    try {
      const nativeFrom = fs.realpathSync.native(from);
      const nativeTo = fs.realpathSync.native(to);
      const normalizedRelative = originalRelative(nativeFrom, nativeTo);
      return path.isAbsolute(normalizedRelative) ? relativePath : normalizedRelative;
    } catch {
      return relativePath;
    }
  };
}

export default defineConfig({
  root: projectRoot,
  cacheDir,
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: 5173
  },
  build: {
    rollupOptions: {
      input: entryHtml
    }
  }
});
