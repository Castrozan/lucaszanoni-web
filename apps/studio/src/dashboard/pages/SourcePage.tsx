import { useEffect, useState } from "react";
import type { Board } from "../board";
import { textAt } from "../useBoard";
import { Page } from "./Page";
import { Say } from "./Say";

export function SourcePage({ board }: { readonly board: Board }) {
  const query = new URLSearchParams(location.search);
  const address = textAt(query);
  const name = query.get("file") ?? "Your words";
  const [text, setText] = useState("");
  useEffect(() => {
    let left = false;
    void fetch(address)
      .then((response) => response.text())
      .catch((error: Error) => error.message)
      .then((found) => {
        if (!left) setText(found);
      });
    return () => {
      left = true;
    };
  }, [address]);
  return (
    <Page
      title={name.split("/").at(-1)!}
      act={
        <Say
          label="Say what is wrong here"
          given={{ kind: "words", about: name, name }}
          choices={board.choices}
        />
      }
    >
      <pre>{text}</pre>
    </Page>
  );
}
