export type Choice = { name: string; run: () => void };

export type Room = {
  box: HTMLElement;
  choices: (list: Choice[], first?: number) => void;
  toggle: (name: string, run: (on: boolean) => void) => (on: boolean) => void;
  animate: (draw: (time: number, dt: number) => void) => void;
};

export type Stage = (room: Room) => Promise<void> | void;

export const small = (): boolean =>
  matchMedia("(pointer: coarse), (max-width: 760px)").matches;

export function openRoom(box: HTMLElement, bar: HTMLElement): Room {
  return {
    box,
    choices(list, first = 0) {
      const buttons = list.map(({ name, run }, index) => {
        const button = document.createElement("button");
        button.textContent = name;
        button.onclick = () => {
          press(index);
          run();
        };
        return button;
      });
      const press = (index: number): void =>
        buttons.forEach((button, i) =>
          button.setAttribute("aria-pressed", String(i === index)),
        );
      press(first);
      bar.replaceChildren(...buttons);
    },
    toggle(name, run) {
      const button = document.createElement("button");
      const press = (on: boolean) =>
        button.setAttribute("aria-pressed", String(on));
      button.textContent = name;
      button.onclick = () =>
        run(button.getAttribute("aria-pressed") !== "true");
      press(false);
      bar.append(button);
      return press;
    },
    animate(draw) {
      let start = 0,
        before = 0;
      const step = (now: number): void => {
        start ||= now;
        const dt = Math.min(
          0.1,
          Math.max(0.001, (now - (before || now)) / 1000),
        );
        before = now;
        draw((now - start) / 1000, dt);
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
  };
}
