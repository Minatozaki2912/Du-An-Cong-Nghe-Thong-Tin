// Shared preset for TanStack Start, React, Tailwind, aliases and Nitro.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  nitro: { preset: "vercel" },
  plugins: process.cwd().includes("'") ? [{
    name: "escape-nitro-polyfill-paths",
    enforce: "pre",
    transform(code, id) {
      if (!id.includes("#nitro/virtual/polyfills")) return;
      // Nitro also interpolates these paths into unescaped string literals.
      return code.replace(/^import '(.+)';$/gm, (_line, path: string) =>
        `import ${JSON.stringify(path)};`,
      );
    },
  }] : [],
  tanstackStart: {
    // Disable route splitting on paths containing apostrophes.
    ...(process.cwd().includes("'")
      ? { router: { codeSplittingOptions: { defaultBehavior: [] } } }
      : {}),
    // Server entry with SSR error handling.
    server: { entry: "server" },
  },
});
