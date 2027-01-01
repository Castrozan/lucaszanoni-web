import type { Board } from "./board";

export interface Ask {
  readonly words: string;
  readonly session: string | null;
}

export const asksOf = ({ focus, sessions, choices }: Board): Ask[] =>
  [
    ...(focus?.needs_lucas ?? []).map((words) => ({ words, session: null })),
    ...sessions
      .filter(
        ({ state, words }) =>
          (state === "you" && words) ||
          (state === "stopped" && words.endsWith("?")),
      )
      .map(({ id, words }) => ({ words, session: id })),
  ].filter(
    ({ words, session }) =>
      !choices.some(
        (one) =>
          one.kind === "answer" &&
          one.name === words &&
          one.session === session,
      ),
  );
