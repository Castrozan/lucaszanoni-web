import type { Level } from "./board";
import { typeName } from "./names";
import type { Open } from "./opened";

const STEPS = [4, 3, 2, 1];

export function Bars({
  levels,
  open,
}: {
  readonly levels: readonly Level[];
  readonly open: Open;
}) {
  return (
    <section className="board-bars" aria-label="Our level in each type">
      {levels.map(({ id, name, level }) => (
        <button
          key={id}
          type="button"
          data-level={level}
          aria-label={`${name}, level ${level} of 4`}
          onClick={() => open({ kind: "type", id })}
        >
          <span className="bar">
            {STEPS.map((step) => (
              <i key={step} data-lit={step <= level || undefined} />
            ))}
          </span>
          <span className="bar-name">{typeName(id, name)}</span>
        </button>
      ))}
    </section>
  );
}
