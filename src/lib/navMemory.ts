import { isTopPage, sectionOf } from "@/lib/nav";

// Where each page was left: its URL with filters, and how far it was scrolled.
const urls = new Map<string, string>();
const scrolls = new Map<string, number>();
const openedFrom = new Map<string, string>();
let returning = false;

const urlKey = (path: string) => `listUrl:${path}`;

export function rememberUrl(path: string, url: string) {
  if (!isTopPage(path)) return;
  const section = sectionOf(path)!.id;
  urls.set(path, url);
  urls.set(section, path);
  try {
    sessionStorage.setItem(urlKey(path), url);
    sessionStorage.setItem(urlKey(section), path);
  } catch {
    /* storage unavailable: memory still works until a reload */
  }
}

const stored = (key: string) => {
  try {
    return urls.get(key) ?? sessionStorage.getItem(urlKey(key)) ?? undefined;
  } catch {
    return urls.get(key);
  }
};

/** A list page as it was left, filters included */
export const lastUrl = (path: string) => stored(path) ?? path;

/** The tab a section was left on, as it was left */
export const lastSectionUrl = (id: string, fallback: string) => lastUrl(stored(id) ?? fallback);

export const saveScroll = (path: string, y: number) => scrolls.set(path, y);

/** Call before going back to a page, so it opens where it was scrolled */
export const markReturning = () => {
  returning = true;
};

export function takeScroll(path: string) {
  const y = returning ? (scrolls.get(path) ?? 0) : 0;
  returning = false;
  return y;
}

/** Remembers which page opened this one, unless we came back to it */
export function noteOpened(path: string, from: string | null) {
  if (!returning && from) openedFrom.set(path, from);
}
export const wasOpenedInApp = (path: string) => openedFrom.has(path);

export function clearNavMemory() {
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith("listUrl:")) sessionStorage.removeItem(key);
    }
  } catch {
    /* storage unavailable */
  }
  urls.clear();
  scrolls.clear();
  openedFrom.clear();
}
