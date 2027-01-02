import { Tile } from "./Tiles";
import { useMeter, wasted } from "./useMeter";

const SHOWN = 20;

export function CostTile() {
  const { answer } = useMeter("bill", 120_000);
  if (!answer) return null;
  const films = answer.films.slice(-SHOWN);
  const longest = Math.max(...films.map((one) => one.work), 1);
  return (
    <Tile name="Wasted" what="cost">
      <span className="tile-number">
        {wasted(answer.films).now}
        <small>%</small>
      </span>
      <span className="tile-bars">
        {films.map((one) => (
          <i
            key={one.title}
            data-lost
            style={{
              height: `${(100 * one.work) / longest}%`,
              ["--lost" as string]: `${(100 * one.lost) / Math.max(one.work, 1)}%`,
            }}
          />
        ))}
      </span>
    </Tile>
  );
}
