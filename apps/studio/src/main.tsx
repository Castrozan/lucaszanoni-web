import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "@platform/design-system";
import { AppStatusBar } from "@platform/design-system/status-bar";
import "@fontsource-variable/space-grotesk";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/700.css";
import { ASSETS } from "./assets";
import { AssetPage } from "./AssetPage";
import { Gallery } from "./Gallery";
import "./globals.css";

const id = location.pathname
  .slice(import.meta.env.BASE_URL.length)
  .replace(/\/$/, "");
const asset = ASSETS.find((one) => one.id === id);
if (asset) document.title = `${asset.title} | Studio`;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <div style={{ paddingBottom: "var(--app-status-bar-height, 2rem)" }}>
        {asset ? (
          <AssetPage asset={asset} />
        ) : (
          <Gallery missing={id !== "" && id !== "index.html"} />
        )}
      </div>
      <AppStatusBar appId="studio" />
    </ThemeProvider>
  </StrictMode>,
);
