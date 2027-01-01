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
import { PicturesPage } from "./PicturesPage";
import { ReferencesPage } from "./ReferencesPage";
import { StandingPage } from "./StandingPage";
import "./globals.css";

const id = location.pathname
  .slice(import.meta.env.BASE_URL.length)
  .replace(/\/$/, "");
const asset = ASSETS.find((one) => one.id === id);
const title =
  asset?.title ??
  {
    references: "References",
    pictures: "Pictures",
    standing: "Where video creation stands",
  }[id];
if (title) document.title = `${title} | Studio`;

function pageFor(name: string) {
  if (asset) return <AssetPage asset={asset} />;
  if (name === "references") return <ReferencesPage />;
  if (name === "standing") return <StandingPage />;
  if (name === "pictures") return <PicturesPage />;
  return <Gallery missing={name !== "" && name !== "index.html"} />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <div style={{ paddingBottom: "var(--app-status-bar-height, 2rem)" }}>
        {pageFor(id)}
      </div>
      <AppStatusBar appId="studio" />
    </ThemeProvider>
  </StrictMode>,
);
