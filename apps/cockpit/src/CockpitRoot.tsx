import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import { ThemeProvider, KeybindProvider } from "@platform/design-system";
import { COCKPIT_MOUNT_PATH } from "@platform/config";
import { CockpitShell } from "./layout/CockpitShell";
import { CockpitRoutes } from "./CockpitRoutes";
import { CockpitWorkspaceProvider } from "./workspace/cockpit-workspace-context";
import { CockpitStatusBar } from "./workspace/CockpitStatusBar";

const cockpitQueryClient = new QueryClient();

export interface CockpitRootProps {
  readonly queryClient?: QueryClient;
}

export function CockpitRoot({
  queryClient = cockpitQueryClient,
}: CockpitRootProps = {}) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <KeybindProvider>
          <CockpitWorkspaceProvider>
            <BrowserRouter basename={COCKPIT_MOUNT_PATH}>
              <CockpitShell>
                <CockpitRoutes />
              </CockpitShell>
              <CockpitStatusBar />
            </BrowserRouter>
          </CockpitWorkspaceProvider>
        </KeybindProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
