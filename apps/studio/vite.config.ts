import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";
import { completeFilms } from "./dev/completeFilms";
import { dashboardPlugin } from "./dev/dashboardPlugin";
import { reviewPlugin } from "./dev/reviewPlugin";
import appRegistry from "../../packages/config/src/app-registry.json" with { type: "json" };

const mountPath = appRegistry.find((entry) => entry.id === "studio")?.mountPath;
if (!mountPath) {
  throw new Error("no app-registry entry with id studio");
}

function withoutDashboard(): Plugin {
  return {
    name: "without-dashboard",
    apply: (_, { command, mode }) => command === "build" && mode !== "owner",
    enforce: "pre",
    transform(code, id) {
      if (!id.endsWith("/app-registry.json")) return null;
      const apps = JSON.parse(code) as typeof appRegistry;
      return JSON.stringify(apps.filter(({ id }) => id !== "studio-dashboard"));
    },
  };
}

export default defineConfig(({ command, mode }) => ({
  define: {
    __OWNER__: command === "serve" || mode === "owner",
    __SCOPE__: JSON.stringify(
      mode === "owner" ? `${mountPath}dashboard` : mountPath,
    ),
  },
  base: mountPath,
  plugins: [
    completeFilms(),
    withoutDashboard(),
    react(),
    tailwindcss(),
    reviewPlugin(),
    dashboardPlugin(),
  ],
  server: { host: "localhost" },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      input: mode === "owner" ? ["index.html"] : ["index.html", "stage.html"],
    },
  },
}));
