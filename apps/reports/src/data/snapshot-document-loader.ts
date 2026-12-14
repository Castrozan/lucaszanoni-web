import { useEffect, useState } from "react";
import {
  transitionSnapshotLoadState,
  type SnapshotUnloadedState,
} from "./ingested-snapshot-state";

export type ReadySnapshotDocumentState = { readonly status: "ready" };

export type SnapshotDocumentLoadState<
  ReadyState extends ReadySnapshotDocumentState,
> = SnapshotUnloadedState | ReadyState;

async function observeSnapshotDocument<
  ReadyState extends ReadySnapshotDocumentState,
>(
  documentUrl: string,
  readReadyState: (value: unknown) => ReadyState | null,
  signal: AbortSignal,
): Promise<SnapshotDocumentLoadState<ReadyState>> {
  let response: Response;
  try {
    response = await fetch(documentUrl, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(30_000)]),
      cache: "no-store",
    });
  } catch {
    return { status: "unavailable" };
  }
  if (response.status === 404) return { status: "missing" };
  if (!response.ok) return { status: "unavailable" };
  try {
    return readReadyState(await response.json()) ?? { status: "malformed" };
  } catch {
    return { status: "malformed" };
  }
}

export function useSnapshotDocument<
  ReadyState extends ReadySnapshotDocumentState,
>(
  documentUrl: string,
  readReadyState: (value: unknown) => ReadyState | null,
): SnapshotDocumentLoadState<ReadyState> {
  const [state, setState] = useState<SnapshotDocumentLoadState<ReadyState>>({
    status: "loading",
  });
  useEffect(() => {
    const requestGeneration = new AbortController();
    setState((current) =>
      transitionSnapshotLoadState<SnapshotDocumentLoadState<ReadyState>>(
        current,
        { status: "loading" },
      ),
    );
    void observeSnapshotDocument(
      documentUrl,
      readReadyState,
      requestGeneration.signal,
    ).then((observed) => {
      if (!requestGeneration.signal.aborted)
        setState((current) => transitionSnapshotLoadState(current, observed));
    });
    return () => requestGeneration.abort();
  }, [documentUrl, readReadyState]);
  return state;
}
