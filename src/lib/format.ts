type When = string | number | Date;

/** 27 Dec 2026, 14:05 */
export const fmtDateTime = (d: When) =>
  `${fmtDate(d)}, ${new Date(d).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;

/** 27 Dec 2026 */
export const fmtDate = (d: When) =>
  new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"} ago`;

/** "5 min ago" for the last day, the full date before that */
export function fmtAgo(d: When) {
  const min = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
  if (min < -1) return fmtDateTime(d);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  if (min < 24 * 60) return plural(Math.floor(min / 60), "hour");
  return fmtDateTime(d);
}

export const num = (n: number | null | undefined) => (n ?? 0).toLocaleString("en-US");

export const count = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;

/** Value for a datetime-local input, in local time */
export function toLocalInput(d: When | null | undefined) {
  if (!d) return "";
  const date = new Date(d);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
