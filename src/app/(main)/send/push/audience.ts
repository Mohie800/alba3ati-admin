import { count } from "@/lib/format";

export interface Audience {
  activity?: "never" | "played";
  minGames?: number;
  maxGames?: number;
  authProvider?: "guest" | "google" | "apple";
  referred?: "yes" | "no";
  joinedFrom?: string;
  joinedTo?: string;
}

export const EMPTY_SEGMENT = {
  activity: "any",
  minGames: "",
  maxGames: "",
  authProvider: "any",
  referred: "any",
  joinedFrom: "",
  joinedTo: "",
};
export type Segment = typeof EMPTY_SEGMENT;

/** Leaves out every filter that is not set */
export function toAudience({ minGames, maxGames, ...rest }: Segment): Audience {
  const a: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(rest)) if (v && v !== "any") a[k] = v;
  if (rest.activity !== "never") {
    if (minGames !== "") a.minGames = Number(minGames);
    if (maxGames !== "") a.maxGames = Number(maxGames);
  }
  return a;
}

export function describeAudience(a: Audience) {
  const parts: string[] = [];
  if (a.activity) parts.push(a.activity === "never" ? "Never played" : "Played");
  if (a.minGames != null && a.maxGames != null) parts.push(`${a.minGames}–${a.maxGames} games`);
  else if (a.minGames != null) parts.push(`${count(a.minGames, "game")} or more`);
  else if (a.maxGames != null) parts.push(`${count(a.maxGames, "game")} or fewer`);
  if (a.authProvider) parts.push({ google: "Google", apple: "Apple", guest: "Guest" }[a.authProvider]);
  if (a.referred) parts.push(a.referred === "yes" ? "Invited" : "Not invited");
  if (a.joinedFrom) parts.push(`Joined from ${a.joinedFrom}`);
  if (a.joinedTo) parts.push(`${a.joinedFrom ? "to" : "Joined until"} ${a.joinedTo}`);
  return parts.join(" · ");
}
