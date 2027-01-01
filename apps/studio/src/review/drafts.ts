export interface Verdict {
  readonly verdict: "good" | "bad";
  readonly note: string;
  readonly time: number;
}

export interface Version {
  readonly n: number;
  readonly url: string;
  readonly note: string;
  readonly made: string;
  readonly fps: number;
  readonly verdict: Verdict | null;
}

export interface Draft {
  readonly id: string;
  readonly title: string;
  readonly clip: string | null;
  readonly versions: readonly Version[];
}

const ROOT = `${import.meta.env.BASE_URL}__review/`;

async function checked(response: Response): Promise<Response> {
  if (response.ok) return response;
  const { error } = await response.json();
  throw new Error(error);
}

export async function loadDrafts(): Promise<readonly Draft[]> {
  return (await checked(await fetch(`${ROOT}drafts`))).json();
}

export async function sendVerdict(body: {
  readonly draft: string;
  readonly version: number;
  readonly verdict: "good" | "bad";
  readonly note: string;
  readonly time: number;
}): Promise<void> {
  await checked(
    await fetch(`${ROOT}verdict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}
