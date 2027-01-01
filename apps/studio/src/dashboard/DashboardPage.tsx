import { useState } from "react";
import { Bars } from "./Bars";
import { NeedsYou } from "./NeedsYou";
import type { Opened } from "./opened";
import { OpenedOne } from "./OpenedOne";
import { Tiles } from "./Tiles";
import { useBoard, useNow } from "./useBoard";
import { Work } from "./Work";
import "./dashboard.css";

export function DashboardPage() {
  const { board, live } = useBoard();
  const now = useNow();
  const [opened, setOpened] = useState<Opened | null>(null);
  return (
    <main className="wall">
      {!live && (
        <p className="wall-lost" role="status">
          Not live
        </p>
      )}
      {board && board.broken.length > 0 && (
        <p className="wall-lost" role="alert" title={board.broken.join("\n")}>
          Not readable: {board.broken.join(", ")}
        </p>
      )}
      {board && (
        <>
          <Bars levels={board.levels} open={setOpened} />
          <Work
            sessions={board.sessions}
            focus={board.focus}
            now={now}
            open={setOpened}
          />
          <NeedsYou board={board} open={setOpened} />
          <Tiles board={board} open={setOpened} />
          {opened && (
            <OpenedOne
              key={"id" in opened ? opened.id : opened.kind}
              board={board}
              what={opened}
              close={() => setOpened(null)}
            />
          )}
        </>
      )}
    </main>
  );
}
