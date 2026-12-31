import type { Room } from "./room";

type Film = { frames: number; rate: number };

export function playReel(room: Room, film: Film, drawFrame: (film: Film, frame: number) => HTMLCanvasElement): void {
  const canvas = document.createElement("canvas"), slider = document.createElement("input"), frame = document.createElement("div");
  canvas.width = 1920;
  canvas.height = 1080;
  slider.type = "range";
  slider.max = String(film.frames - 1);
  slider.value = "0";
  slider.setAttribute("aria-label", "Moment in the scene");
  frame.className = "reel";
  frame.append(canvas, slider);
  room.box.append(frame);
  const context = canvas.getContext("2d")!;
  let at = 0, speed = 1, drawn = -1;
  slider.oninput = () => { at = Number(slider.value) / film.rate; };
  room.choices([
    { name: "Full speed", run: () => { speed = 1; } },
    { name: "Slow", run: () => { speed = 0.25; } },
    { name: "Hold", run: () => { speed = 0; } },
  ]);
  room.animate((_, dt) => {
    at = (at + dt * speed) % (film.frames / film.rate);
    const next = Math.min(film.frames - 1, Math.floor(at * film.rate));
    if (next === drawn) return;
    drawn = next;
    context.drawImage(drawFrame(film, next), 0, 0, canvas.width, canvas.height);
    slider.value = String(next);
  });
}
