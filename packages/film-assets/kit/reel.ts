import type { Room } from "./room";

type Film = { frames: number; rate: number };

const RATES = [0.25, 0.5, 1, 1.5, 2];
const LOOP_KEY = "film-loop";

const ICONS = {
  play: '<path d="M7 4.5v15l12.5-7.5z"/>',
  pause: '<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>',
  sound:
    '<path d="M3 9v6h4l5 4.5v-15L7 9z"/><path d="M15 8.5a5 5 0 0 1 0 7M17.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2"/>',
  muted:
    '<path d="M3 9v6h4l5 4.5v-15L7 9z"/><path d="m15.5 9.5 5 5m0-5-5 5" stroke="currentColor" stroke-width="2"/>',
  loop: '<path d="M4 11V9a3 3 0 0 1 3-3h11m-3-3 3 3-3 3M20 13v2a3 3 0 0 1-3 3H6m3 3-3-3 3-3" fill="none" stroke="currentColor" stroke-width="2"/>',
  speed:
    '<path d="M5 18a9 9 0 1 1 14 0M12 14l4-5" fill="none" stroke="currentColor" stroke-width="2"/>',
  full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.4"/>',
};

function draw(button: HTMLButtonElement, icon: keyof typeof ICONS): void {
  button.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICONS[icon]}</svg>`;
}

function control(label: string, icon: keyof typeof ICONS): HTMLButtonElement {
  const button = document.createElement("button");
  button.setAttribute("aria-label", label);
  draw(button, icon);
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
    play = control("Play", "play"),
    start = control("Play", "play"),
    clock = document.createElement("span"),
    pace = control("Speed, normal", "speed"),
    voice = control("Mute", "sound"),
    again = control("Loop", "loop"),
    full = control("Full screen", "full");
  canvas.width = 1920;
  canvas.height = 1080;
  slider.type = "range";
  slider.max = String(film.frames - 1);
  slider.value = "0";
  slider.setAttribute("aria-label", "Moment in the scene");
  frame.className = "reel";
  controls.className = "reel-bar";
  clock.className = "reel-time";
  controls.append(play, voice, clock, slider, pace, again, full);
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
    if (!audible || !speed() || document.hidden || at >= sound.duration)
      return sound.pause();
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
    draw(voice, on ? "sound" : "muted");
  };
  const repeat = (on: boolean) => {
    loop = on;
    again.setAttribute("aria-pressed", String(on));
  };
  const run = (on: boolean) => {
    playing = on;
    begun = true;
    start.hidden = true;
    play.setAttribute("aria-label", playing ? "Pause" : "Play");
    draw(play, playing ? "pause" : "play");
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
    draw(pace, "speed");
    if (rate !== 1) pace.append(`${rate}×`);
    pace.setAttribute(
      "aria-label",
      rate === 1 ? "Speed, normal" : `Speed, ${rate}`,
    );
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
