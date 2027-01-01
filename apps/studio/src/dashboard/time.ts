const CLOCK = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
});
const DAY = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});

export const clock = (time: string | number) => CLOCK.format(new Date(time));

const momentOf = (time: string | number) =>
  new Date(
    typeof time === "string" && /^\d{4}-\d\d-\d\d$/.test(time)
      ? `${time}T00:00`
      : time,
  );

export const day = (time: string | number) => DAY.format(momentOf(time));

export const minutesBetween = (from: string, to: string) =>
  Math.max(0, (Date.parse(to) - Date.parse(from)) / 60_000);

export function lasting(minutes: number): string {
  const whole = Math.round(minutes);
  if (whole < 1) return "under a minute";
  if (whole < 60) return `${whole} min`;
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  if (hours < 24) return rest ? `${hours} h ${rest} min` : `${hours} h`;
  const days = Math.floor(hours / 24);
  return hours % 24 ? `${days} d ${hours % 24} h` : `${days} d`;
}

export function brief(minutes: number): string {
  const whole = Math.max(0, Math.round(minutes));
  if (whole < 60) return `${whole}m`;
  const hours = Math.round(whole / 60);
  return hours < 48 ? `${hours}h` : `${Math.round(hours / 24)}d`;
}
