import type {
  CockpitLifecycleReply,
  CockpitLifecycleRequest,
  CockpitLifecycleSessionInventory,
} from "../../../workspace/src/workspace/lifecycle/cockpit-lifecycle-transport";

export type FeedState = "loading" | "live" | "unavailable";
export type SocketState = "connecting" | "open" | "refused";

export interface FakeCockpitServerState {
  readonly usage: FeedState;
  readonly identity: { readonly email: string; readonly name: string } | null;
  readonly sockets: SocketState;
  readonly sessions: readonly CockpitLifecycleSessionInventory[];
}

export const signedInOwner = { email: "owner@example.test", name: "Ada" };

export const claudeSession: CockpitLifecycleSessionInventory = {
  sessionName: "build",
  windows: [
    {
      windowIdentifier: "@1",
      windowTitle: "claude",
      agentDriver: "claude",
      terminalIdentifier: "%1",
    },
  ],
};

const machineSnapshot = {
  account_label: "personal",
  machine_label: "kira",
  schema_version: 1,
  model_usage_totals: {
    "claude-opus-5": {
      input_tokens: 1_000_000,
      output_tokens: 500_000,
      cache_read_input_tokens: 10_000_000,
      cache_creation_input_tokens: 500_000,
      cost_usd: 128,
    },
  },
  daily_model_tokens: [
    { date: "2026-07-27", tokens_by_model: { "claude-opus-5": 400_000 } },
    { date: "2026-07-28", tokens_by_model: { "claude-opus-5": 2_500_000 } },
  ],
  stats_first_session_date: "2026-01-04",
  stats_last_computed_date: "2026-07-28",
};

export class FakeCockpitServer {
  readonly state: FakeCockpitServerState;
  readonly connections: FakeWebSocket[] = [];
  readonly requests: CockpitLifecycleRequest[] = [];
  private sessions: CockpitLifecycleSessionInventory[];

  constructor(state: Partial<FakeCockpitServerState>) {
    this.state = {
      usage: "live",
      identity: signedInOwner,
      sockets: "open",
      sessions: [],
      ...state,
    };
    this.sessions = [...this.state.sessions];
  }

  readonly fetch = async (input: RequestInfo | URL): Promise<Response> => {
    const url = String(input);
    if (url.includes("/cdn-cgi/access/get-identity")) {
      return this.state.identity
        ? Response.json(this.state.identity)
        : new Response(null, { status: 401 });
    }
    if (url.includes("usage-snapshots")) {
      if (this.state.usage === "loading") {
        return new Promise(() => {});
      }
      return this.state.usage === "live"
        ? Response.json([machineSnapshot])
        : new Response(null, { status: 503 });
    }
    throw new Error(`the fake cockpit server has no answer for ${url}`);
  };

  accept(connection: FakeWebSocket) {
    this.connections.push(connection);
    if (this.state.sockets === "open") {
      queueMicrotask(() => connection.open());
    }
    if (this.state.sockets === "refused") {
      queueMicrotask(() => connection.drop("refused"));
    }
  }

  receive(connection: FakeWebSocket, frame: string) {
    const message = JSON.parse(frame) as CockpitLifecycleRequest;
    if (!("operation" in message)) {
      return;
    }
    this.requests.push(message);
    connection.deliver(JSON.stringify(this.reply(message)));
  }

  private reply(request: CockpitLifecycleRequest): CockpitLifecycleReply {
    if (request.operation === "list-sessions") {
      return { operation: "list-sessions", sessions: this.sessions };
    }
    if (request.operation === "open-session") {
      this.sessions = [
        ...this.sessions,
        { sessionName: request.sessionName, windows: [] },
      ];
    }
    return { operation: request.operation, exitCode: 0, standardError: "" };
  }
}

export class FakeWebSocket extends EventTarget {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;
  static server: FakeCockpitServer;

  readonly url: string;
  readonly sentFrames: (string | Uint8Array)[] = [];
  binaryType = "blob";
  readyState = FakeWebSocket.CONNECTING;
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;

  constructor(url: string) {
    super();
    this.url = url;
    this.addEventListener("open", (event) => this.onopen?.(event));
    this.addEventListener("message", (event) =>
      this.onmessage?.(event as MessageEvent),
    );
    this.addEventListener("close", (event) =>
      this.onclose?.(event as CloseEvent),
    );
    this.addEventListener("error", (event) => this.onerror?.(event));
    FakeWebSocket.server.accept(this);
  }

  open() {
    if (this.readyState !== FakeWebSocket.CONNECTING) {
      return;
    }
    this.readyState = FakeWebSocket.OPEN;
    this.dispatchEvent(new Event("open"));
  }

  deliver(data: string) {
    queueMicrotask(() =>
      this.dispatchEvent(new MessageEvent("message", { data })),
    );
  }

  drop(reason: string) {
    if (this.readyState === FakeWebSocket.CLOSED) {
      return;
    }
    this.readyState = FakeWebSocket.CLOSED;
    this.dispatchEvent(new CloseEvent("close", { reason }));
  }

  send(frame: string | Uint8Array) {
    this.sentFrames.push(frame);
    if (typeof frame === "string") {
      FakeWebSocket.server.receive(this, frame);
    }
  }

  close() {
    this.drop("closed by client");
  }
}
