const PLACE = `${import.meta.env.BASE_URL}unsent/`;
const ROUTE = `${import.meta.env.BASE_URL}dashboard/__dashboard/write`;
const PAUSE = 700;
const AGAIN = 5000;

export const WRITTEN = "studio-written";

export type Body = Readonly<Record<string, unknown>> & {
  readonly words: string;
};

interface Letter {
  readonly body: Body;
  readonly at: number;
  readonly done: boolean;
}

export interface Written {
  readonly name: string;
  readonly failure: string | null;
}

const timers = new Map<string, number>();
const sending = new Map<string, number>();

const read = (name: string): Letter | null => {
  const kept = localStorage.getItem(PLACE + name);
  return kept ? (JSON.parse(kept) as Letter) : null;
};

export const unsent = (name: string): Body | null => read(name)?.body ?? null;

const tell = (name: string, failure: string | null) =>
  dispatchEvent(
    new CustomEvent<Written>(WRITTEN, { detail: { name, failure } }),
  );

function sendIn(name: string, wait: number): void {
  clearTimeout(timers.get(name));
  timers.set(
    name,
    window.setTimeout(() => void send(name), wait),
  );
}

async function send(name: string): Promise<void> {
  clearTimeout(timers.get(name));
  const letter = read(name);
  if (!letter || sending.get(name) === letter.at) return;
  sending.set(name, letter.at);
  try {
    const response = await fetch(ROUTE, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...letter.body,
        at: letter.at,
        done: letter.done,
      }),
    });
    if (!response.ok) throw new Error(await response.text());
    if (read(name)?.at !== letter.at) return;
    localStorage.removeItem(PLACE + name);
    tell(name, null);
  } catch (error) {
    tell(name, (error as Error).message);
    if (read(name)?.at === letter.at) sendIn(name, AGAIN);
  } finally {
    if (sending.get(name) === letter.at) sending.delete(name);
  }
}

export function write(
  name: string,
  body: Body,
  when: "pause" | "now" | "done",
): void {
  const at = Math.max(Date.now(), (read(name)?.at ?? 0) + 1);
  const letter: Letter = { body, at, done: when === "done" };
  localStorage.setItem(PLACE + name, JSON.stringify(letter));
  if (when === "pause") sendIn(name, PAUSE);
  else void send(name);
}

export function sendUnsent(): void {
  for (const key of Object.keys(localStorage))
    if (key.startsWith(PLACE)) sendIn(key.slice(PLACE.length), 0);
}
