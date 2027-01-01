import { useEffect, useRef, type RefObject } from "react";
import type { MediaPlayerInstance } from "@vidstack/react";

const DRIFT = 0.08;

export type Sound = "ours" | "clip";
export type Player = RefObject<MediaPlayerInstance | null>;
export type Side = RefObject<HTMLVideoElement | null>;

function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLTextAreaElement ||
    (target instanceof HTMLInputElement && target.type === "text")
  );
}

export function clipTime(clip: HTMLVideoElement, at: number): number {
  return clip.duration ? Math.min(at, clip.duration) : at;
}

function keepInStep(ours: MediaPlayerInstance, clip: HTMLVideoElement) {
  if (clip.seeking || ours.currentTime >= ours.duration - 0.05) return;
  const want = clipTime(clip, ours.currentTime);
  if (Math.abs(clip.currentTime - want) > DRIFT) clip.currentTime = want;
  if (clip.paused && want < (clip.duration || 0) - 0.05) void clip.play();
}

export function useKeepInStep(
  player: Player,
  side: Side,
  playing: boolean,
  timeRef?: RefObject<number>,
) {
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      const ours = player.current;
      if (ours && timeRef) timeRef.current = ours.currentTime;
      if (ours && side.current) keepInStep(ours, side.current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [player, side, playing, timeRef]);
}

export function useFrameSteps(player: Player, fps?: number) {
  useEffect(() => {
    if (!fps) return;
    const press = (event: KeyboardEvent) => {
      const frames = { ",": -1, ".": 1 }[event.key];
      const ours = player.current;
      if (!frames || !ours || isTyping(event.target)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault();
      ours.pause();
      const whole = Math.floor(ours.currentTime * fps + 1e-3);
      const next = (whole + frames + 0.5) / fps;
      ours.currentTime = Math.min(Math.max(next, 0), ours.duration || 0);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [player, fps]);
}

export function useHearing(
  player: Player,
  side: Side,
  sound: Sound,
  hasClip: boolean,
) {
  const graph = useRef<{ context: AudioContext; gain: GainNode } | null>(null);

  const hear = () => {
    const ours = player.current;
    const clip = side.current;
    if (!ours || !clip) return;
    clip.volume = ours.volume;
    clip.muted = ours.muted || sound !== "clip";
  };

  useEffect(hear, [sound, hasClip]);

  useEffect(() => {
    const video = player.current?.el?.querySelector<HTMLVideoElement>(
      "[data-media-provider] video",
    );
    if (!hasClip || !video) return;
    if (!graph.current) {
      if (sound === "ours") return;
      const context = new AudioContext();
      const gain = context.createGain();
      context.createMediaElementSource(video).connect(gain);
      gain.connect(context.destination);
      graph.current = { context, gain };
    }
    graph.current.gain.gain.value = sound === "clip" ? 0 : 1;
    void graph.current.context.resume();
  }, [player, sound, hasClip]);

  return hear;
}
