import { defineConfig, mergeConfig } from "vite";

import baseConfig from "./vite.config.js";

const tempCacheDir = `${process.env.TEMP.replace(/\\/g, "/")}/civiccase-vite-cache`;

export default mergeConfig(
  baseConfig,
  defineConfig({
    cacheDir: tempCacheDir
  })
);
