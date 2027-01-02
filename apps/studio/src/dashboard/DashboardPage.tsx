import { useEffect, type ReactNode } from "react";
import { returnToPlace } from "../router";
import { Bars } from "./Bars";
import type { Board } from "./board";
import { NeedsYou } from "./NeedsYou";
import { Next } from "./Next";
import { AnswerPage } from "./pages/ChoicePages";
import { NextPage, PlannedPage } from "./pages/NextPages";
import { FilmPage } from "./pages/FilmPage";
import { Missing } from "./pages/Missing";
import {
  CreditsPage,
  LikedPage,
  ModelPage,
  ModelsPage,
  SpeedPage,
} from "./pages/NumberPages";
import { useTitle } from "./pages/Page";
import { SessionPage } from "./pages/SessionPage";
import { CostPage, RunningPage } from "./pages/CostPages";
import { SourcePage } from "./pages/SourcePage";
import { TypePage, WayPage } from "./pages/TypePages";
import { Tiles } from "./Tiles";
import { useBoard, useNow } from "./useBoard";
import { Work } from "./Work";
import "./dashboard.css";

function Wall({ board }: { readonly board: Board }) {
  const now = useNow();
  useTitle("Dashboard");
  return (
    <main className="wall">
      <Bars levels={board.levels} />
      <Work sessions={board.sessions} focus={board.focus} now={now} />
      <Next board={board} />
      <NeedsYou board={board} />
      <Tiles board={board} />
    </main>
  );
}

const PAGES: Record<
  string,
  (board: Board, id: string, part: string | undefined) => ReactNode
> = {
  type: (board, id, way) =>
    way ? (
      <WayPage board={board} id={id} way={way} />
    ) : (
      <TypePage board={board} id={id} />
    ),
  session: (board, id) => <SessionPage board={board} id={id} />,
  film: (board, id) => <FilmPage board={board} id={id} />,
  model: (board, id) => <ModelPage board={board} id={id} />,
  next: (board, id) =>
    id ? <PlannedPage board={board} id={id} /> : <NextPage board={board} />,
  answer: (board) => <AnswerPage board={board} />,
  liked: (board) => <LikedPage board={board} />,
  speed: (board) => <SpeedPage board={board} />,
  models: (board) => <ModelsPage board={board} />,
  credits: (board) => <CreditsPage board={board} />,
  cost: () => <CostPage />,
  running: () => <RunningPage />,
  source: (board) => <SourcePage board={board} />,
};

function pageAt(board: Board, [place, id = "", part]: readonly string[]) {
  if (!place) return <Wall board={board} />;
  return PAGES[place]?.(board, id, part) ?? <Missing />;
}

export function DashboardPage({ at }: { readonly at: readonly string[] }) {
  const { board, live } = useBoard();
  const ready = board !== null;
  useEffect(() => {
    if (ready) returnToPlace();
  }, [ready]);
  return (
    <>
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
        <div key={at.join("/")} className="place">
          {pageAt(board, at)}
        </div>
      )}
    </>
  );
}
