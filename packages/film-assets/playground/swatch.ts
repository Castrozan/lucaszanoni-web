import { Decoration, DecorationSet, EditorView, MatchDecorator, ViewPlugin, ViewUpdate, WidgetType } from "@codemirror/view";

class Swatch extends WidgetType {
  constructor(readonly colour: string) { super(); }
  eq(other: Swatch): boolean { return other.colour === this.colour; }
  toDOM(view: EditorView): HTMLElement {
    const input = document.createElement("input");
    input.type = "color";
    input.value = this.colour;
    input.setAttribute("aria-label", "Pick a colour");
    input.addEventListener("input", () => {
      const from = view.posAtDOM(input);
      view.dispatch({ changes: { from, to: from + 7, insert: input.value } });
    });
    return input;
  }
  updateDOM(dom: HTMLElement): boolean {
    (dom as HTMLInputElement).value = this.colour;
    return true;
  }
  ignoreEvent(): boolean { return true; }
}

const finder = new MatchDecorator({
  regexp: /#[0-9a-fA-F]{6}\b/g,
  decorate: (add, from, _to, match) => add(from, from, Decoration.widget({ widget: new Swatch(match[0].toLowerCase()), side: 1 })),
});

export const swatches = ViewPlugin.fromClass(class {
  decorations: DecorationSet;
  constructor(view: EditorView) { this.decorations = finder.createDeco(view); }
  update(change: ViewUpdate): void { this.decorations = finder.updateDeco(change, this.decorations); }
}, { decorations: (plugin) => plugin.decorations });
