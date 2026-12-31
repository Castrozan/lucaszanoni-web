import type { Room } from "./room";

type Film = { frames: number; rate: number };

export function playReel(
  room: Room,
  film: Film,
  drawFrame: (film: Film, frame: number) => HTMLCanvasElement,
  soundFile: string,
): void {
  const canvas = document.createElement("canvas"),
    slider = document.createElement("input"),
    frame = document.createElement("div");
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
  const sound = new Audio(soundFile);
  sound.loop = true;
  sound.preservesPitch = false;
  let at = 0,
    speed = 1,
    drawn = -1,
    audible = true;
  const follow = () => {
    if (!audible || !speed || document.hidden) return sound.pause();
    sound.playbackRate = speed;
    sound.currentTime = at;
    sound.play().catch((error: Error) => {
      if (error.name === "AbortError") return;
      sound.pause();
      hear(false);
    });
  };
  const run = (next: number) => () => {
    speed = next;
    follow();
  };
  slider.oninput = () => {
    at = Number(slider.value) / film.rate;
    sound.currentTime = at;
  };
  room.choices([
    { name: "Full speed", run: run(1) },
    { name: "Slow", run: run(0.25) },
    { name: "Hold", run: run(0) },
  ]);
  const press = room.toggle("Sound", (on) => {
    hear(on);
    follow();
  });
  const hear = (on: boolean) => {
    audible = on;
    press(on);
  };
  document.addEventListener("visibilitychange", follow);
  hear(true);
  follow();
  room.animate((_, dt) => {
    at = sound.paused
      ? (at + dt * speed) % (film.frames / film.rate)
      : sound.currentTime;
    const next = Math.min(film.frames - 1, Math.floor(at * film.rate));
    if (next === drawn) return;
    drawn = next;
    context.drawImage(drawFrame(film, next), 0, 0, canvas.width, canvas.height);
    slider.value = String(next);
  });
}
