import { indentWithTab } from "@codemirror/commands";
import { javascript } from "@codemirror/lang-javascript";
import { ensureSyntaxTree } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { oneDark } from "@codemirror/theme-one-dark";
import { keymap } from "@codemirror/view";
import interact from "@replit/codemirror-interact";
import { EditorView, basicSetup } from "codemirror";
import { Doll } from "../girl/doll";
import type { Stage } from "../kit/room";
import { LESSONS, Lesson } from "./lessons";
import { Mistake, Theatre } from "./theatre";
import { swatches } from "./swatch";
import "./playground.css";

const key = (lesson: Lesson): string => `studio-playground:${lesson.id}`;

function brokenLine(state: EditorState): number | undefined {
  let line: number | undefined;
  ensureSyntaxTree(state, state.doc.length, 200)?.iterate({ enter: (node) => { if (node.type.isError) line ??= state.doc.lineAt(node.from).number; } });
  return line;
}

const stage: Stage = async (room) => {
  const make = (name: string, parent: HTMLElement): HTMLElement => {
    const made = document.createElement("div");
    made.className = name;
    parent.append(made);
    return made;
  };
  const split = make("playground", room.box), scene = make("scene", split), desk = make("desk", split);
  const hint = make("hint", desk), code = make("code", desk), fault = make("fault", desk);
  fault.setAttribute("role", "alert");
  fault.hidden = true;

  const show = (error?: Mistake): void => {
    fault.hidden = error === undefined;
    fault.textContent = error === undefined ? "" : `${error.line === undefined ? "" : `Line ${error.line}: `}${error.message}. Still showing the last scene that worked.`;
  };
  const theatre = new Theatre(scene, show);
  theatre.meet(await Doll.make());
  let lesson = LESSONS[1], waiting = 0;

  function play(): void {
    const text = editor.state.doc.toString();
    try {
      theatre.play(text);
      show();
      if (text === lesson.code) localStorage.removeItem(key(lesson));
      else localStorage.setItem(key(lesson), text);
    } catch (error) {
      const told = error as Mistake;
      show(told.line === undefined || told.line < 1 ? new Mistake(told.message, brokenLine(editor.state)) : told);
    }
  }

  const extensions = [
    basicSetup, keymap.of([indentWithTab]), javascript(), oneDark, swatches, EditorView.lineWrapping,
    EditorView.contentAttributes.of({ "aria-label": "Code of this scene" }),
    interact({
      rules: [{
        regexp: /(?<![#\w.])-?\d+(?:\.\d+)?\b/g,
        cursor: "ew-resize",
        onDrag: (text, setText, event) => {
          const places = Math.max(text.split(".")[1]?.length ?? 0, Math.abs(Number(text)) < 10 ? 2 : 0);
          const value = Number(text) + event.movementX * 10 ** -places;
          if (Number.isFinite(value)) setText(value.toFixed(places));
        },
      }],
    }),
    EditorView.updateListener.of((update) => {
      if (!update.docChanged) return;
      cancelAnimationFrame(waiting);
      waiting = requestAnimationFrame(play);
    }),
  ];
  const editor = new EditorView({ parent: code });

  function open(next: Lesson): void {
    lesson = next;
    hint.textContent = next.hint;
    show();
    cancelAnimationFrame(waiting);
    theatre.open(next.girl);
    editor.setState(EditorState.create({ doc: localStorage.getItem(key(next)) ?? next.code, extensions }));
    play();
  }

  const again = document.createElement("button");
  again.className = "again";
  again.textContent = "Start this one again";
  again.onclick = () => editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: lesson.code } });
  desk.append(again);
  room.choices(LESSONS.map((each) => ({ name: each.name, run: () => open(each) })), 1);
  open(lesson);
};

export default stage;
