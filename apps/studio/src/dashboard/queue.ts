import type { Board, Planned } from "./board";

const isNext = ({ state }: Planned) => state === "next" || state === "later";

export const nextOf = (rows: readonly Planned[]) => rows.filter(isNext);

export const allPlanned = ({ queue }: Board) => [
  ...queue.films,
  ...queue.system,
];

export const makerOf = (board: Board, { brief }: Planned) =>
  brief ? board.sessions.find((one) => one.brief === brief) : undefined;
