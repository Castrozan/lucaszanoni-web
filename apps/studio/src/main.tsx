import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { KeybindProvider, ThemeProvider } from "@platform/design-system";
import "@fontsource-variable/space-grotesk";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/700.css";
import "./site.css";
import { Site } from "./Site";
import { startRouter } from "./router";

startRouter();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <KeybindProvider>
        <Site />
      </KeybindProvider>
    </ThemeProvider>
  </StrictMode>,
);
