import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  base: "./",
  build: {
    rolldownOptions: {
      input: {
        index: resolve(projectRoot, "index.html"),
        kalkulator: resolve(projectRoot, "kalkulator.html"),
      },
    },
  },
});
