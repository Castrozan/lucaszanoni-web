import type { Level } from "./board";
import { typeName } from "./names";
import { Icon } from "./Icon";
import { to } from "./places";

const STEPS = [4, 3, 2, 1];

export function Bars({ levels }: { readonly levels: readonly Level[] }) {
  return (
    <section className="board-bars" aria-label="Our level in each type">
      {levels.map(({ id, name, level }) => (
        <a
          key={id}
          data-level={level}
          aria-label={`${name}, level ${level} of 4`}
          href={to("type", id)}
        >
          <span className="bar">
            {STEPS.map((step) => (
              <i key={step} data-lit={step <= level || undefined} />
            ))}
          </span>
          <span className="bar-name">
            {typeName(id, name)}
            <Icon name="next" />
          </span>
        </a>
      ))}
    </section>
  );
}
