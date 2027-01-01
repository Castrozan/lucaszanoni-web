import type { Room } from "./room";

type Film = { frames: number; rate: number };

const RATES = [0.25, 0.5, 1, 1.5, 2];
const LOOP_KEY = "film-loop";

function control(label: string, text: string): HTMLButtonElement {
  const button = document.createElement("button");
  button.setAttribute("aria-label", label);
  button.textContent = text;
  return button;
}

export function playReel(
  room: Room,
  film: Film,
  drawFrame: (film: Film, frame: number) => HTMLCanvasElement,
  soundFile: string,
): void {
  const canvas = document.createElement("canvas"),
    slider = document.createElement("input"),
    frame = document.createElement("div"),
    controls = document.createElement("div"),
    play = control("Play", "▶"),
    start = control("Play", "▶"),
    clock = document.createElement("span"),
    pace = control("Speed", "1x"),
    again = control("Loop", "Loop"),
    voice = control("Mute", "Sound"),
    full = control("Full screen", "Full screen");
  canvas.width = 1920;
  canvas.height = 1080;
  slider.type = "range";
  slider.max = String(film.frames - 1);
  slider.value = "0";
  slider.setAttribute("aria-label", "Moment in the scene");
  frame.className = "reel";
  controls.className = "reel-bar";
  clock.className = "reel-time";
  controls.append(play, clock, slider, pace, again, voice, full);
  start.className = "reel-start";
  frame.append(canvas, start, controls);
  room.box.append(frame);
  const context = canvas.getContext("2d")!;
  const sound = new Audio(soundFile);
  sound.preservesPitch = false;
  const length = film.frames / film.rate;
  let at = 0,
    rate = 1,
    playing = false,
    begun = false,
    drawn = -1,
    audible = true,
    loop = localStorage.getItem(LOOP_KEY) === "on";
  const speed = () => (playing ? rate : 0);
  const follow = () => {
    if (!audible || !speed() || document.hidden) return sound.pause();
    sound.playbackRate = speed();
    sound.currentTime = at;
    sound.play().catch((error: Error) => {
      if (error.name === "AbortError") return;
      sound.pause();
      hear(false);
    });
  };
  const hear = (on: boolean) => {
    audible = on;
    voice.setAttribute("aria-label", on ? "Mute" : "Unmute");
    voice.setAttribute("aria-pressed", String(on));
    voice.textContent = on ? "Sound" : "Muted";
  };
  const repeat = (on: boolean) => {
    loop = on;
    again.setAttribute("aria-pressed", String(on));
  };
  const run = (on: boolean) => {
    playing = on;
    begun = true;
    start.hidden = playing;
    play.setAttribute("aria-label", playing ? "Pause" : "Play");
    play.textContent = playing ? "❚❚" : "▶";
    follow();
  };
  const toggle = () => {
    if (!playing && at >= length) at = 0;
    run(!playing);
  };
  const advance = (dt: number) => {
    if (!playing) return;
    at = sound.paused ? at + dt * rate : sound.currentTime;
    if (at < length) return;
    at = loop ? 0 : length;
    run(loop);
  };
  const clockText = () => `${at.toFixed(1)} / ${length.toFixed(1)} s`;
  slider.oninput = () => {
    begun = true;
    at = Number(slider.value) / film.rate;
    sound.currentTime = at;
  };
  play.onclick = toggle;
  start.onclick = toggle;
  canvas.onclick = toggle;
  pace.onclick = () => {
    rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length]!;
    pace.textContent = `${rate}x`;
    follow();
  };
  again.onclick = () => {
    repeat(!loop);
    localStorage.setItem(LOOP_KEY, loop ? "on" : "off");
  };
  voice.onclick = () => {
    hear(!audible);
    follow();
  };
  full.onclick = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void room.box.requestFullscreen();
  };
  document.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === " " || event.key === "k") {
      event.preventDefault();
      toggle();
    } else if (event.key === "m") {
      hear(!audible);
      follow();
    } else if (event.key === "f") full.click();
  });
  document.addEventListener("visibilitychange", follow);
  hear(true);
  repeat(loop);
  follow();
  room.animate((_, dt) => {
    advance(dt);
    clock.textContent = clockText();
    const moment = begun ? at : length / 6;
    const next = Math.min(film.frames - 1, Math.floor(moment * film.rate));
    if (next === drawn) return;
    drawn = next;
    context.drawImage(drawFrame(film, next), 0, 0, canvas.width, canvas.height);
    slider.value = String(begun ? next : 0);
  });
}
