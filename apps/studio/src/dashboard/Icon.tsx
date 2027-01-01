import type { OpenSession } from "./board";

const PATHS = {
  next: "m9 5 7 7-7 7-2-2 5-5-5-5z",
  back: "m15 5-7 7 7 7 2-2-5-5 5-5z",
  play: "M7 4v16l13-8z",
  talk: "M3 4h18v13h-9l-5 4v-4H3z",
  working: "M12 3a9 9 0 1 0 9 9h-3a6 6 0 1 1-6-6z",
  stopped: "M6 4h4v16H6zM14 4h4v16h-4z",
  you: "M10 3h4v11h-4zM10 17h4v4h-4z",
  job: "M5 3h14v4l-5 5 5 5v4H5v-4l5-5-5-5z",
  up: "M12 4l10 16H2z",
  down: "M12 20L2 4h20z",
  question:
    "M7 8a5 5 0 1 1 7.6 4.3c-.8.5-1.1.9-1.1 1.7v1h-3v-1.2c0-1.9 1-2.9 2.3-3.7A2 2 0 1 0 10 8zM10.5 17.5h3v3h-3z",
  check: "M9.5 20L2 12.5l2.6-2.6 4.9 4.9L19.4 5 22 7.6z",
  cross:
    "M5 2.5L12 9.500l7-7L21.500 5l-7 7 7 7-2.500 2.500-7-7-7 7L2.500 19l7-7-7-7z",
} as const;

export function Icon({
  name,
  label,
}: {
  readonly name: keyof typeof PATHS;
  readonly label?: string;
}) {
  return (
    <svg
      className="board-icon"
      viewBox="0 0 24 24"
      data-icon={name}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

export const STATE: Record<OpenSession["state"], string> = {
  working: "Working",
  you: "Waiting for you",
  job: "Waiting for its own job",
  stopped: "Finished its turn",
};
