import type { Choice } from "./board";
import { ROOT } from "./useBoard";

const post = async (route: string, body: object) => {
  const response = await fetch(`${ROOT}${route}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(await response.text());
  return (await response.json()) as { readonly told: boolean };
};

export type Given = Pick<Choice, "kind" | "about" | "name"> &
  Partial<Pick<Choice, "choice" | "words" | "session">>;

export const choose = (given: Given) =>
  post("choose", { ...given, page: location.pathname });

export const judge = (title: string, word: "good" | "bad", words: string) =>
  post("judge", { title, word, words });
