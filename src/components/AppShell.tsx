"use client";

import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Headphones, LogOut, Menu, Search, Square, Volume2 } from "lucide-react";
import AuthGuard from "@/components/AuthGuard";
import BackButton, { parentOf } from "@/components/BackButton";
import { ConfirmHost, confirmAction } from "@/components/Confirm";
import PlayerSearch from "@/components/PlayerSearch";
import ThemeToggle from "@/components/ThemeToggle";
import { VoiceProvider, useVoice } from "@/components/VoiceProvider";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAttention } from "@/lib/attention";
import { removeToken } from "@/lib/auth";
import { BAR, SECTIONS, isTopPage, sectionOf, type Section } from "@/lib/nav";
import { lastSectionUrl, lastUrl, markReturning, noteOpened, rememberUrl, saveScroll, takeScroll } from "@/lib/navMemory";
import { cn } from "@/lib/utils";

/** Remembers the URL and scroll of every page, and restores them on the way back */
function useNavMemory() {
  const path = usePathname();
  const search = useSearchParams().toString();
  const current = useRef<string | null>(null);
  const pushed = useRef(false);

  useLayoutEffect(() => {
    history.scrollRestoration = "manual";
    // On "back" the page changes without a push. A popstate listener can run too late for this.
    const push = history.pushState;
    const wrapped: typeof push = (...args) => {
      pushed.current = true;
      push.apply(history, args);
    };
    history.pushState = wrapped;
    const onScroll = () => {
      if (current.current) saveScroll(current.current, window.scrollY);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (history.pushState === wrapped) history.pushState = push;
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useLayoutEffect(() => {
    if (current.current === path) return;
    if (current.current && !pushed.current) markReturning();
    pushed.current = false;
    noteOpened(path, current.current);
    current.current = path;
    window.scrollTo(0, takeScroll(path));
  }, [path]);

  useEffect(() => {
    rememberUrl(path, search ? `${path}?${search}` : path);
  }, [path, search]);
}

/** Opens a page as it was left; the page already open scrolls to the top */
function useReturnTo() {
  const path = usePathname();
  const router = useRouter();
  return (e: React.MouseEvent, url: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (url.split("?")[0] === path) return window.scrollTo({ top: 0, behavior: "smooth" });
    markReturning();
    router.push(url, { scroll: false });
  };
}

function Count({ n, className }: { n: number; className?: string }) {
  if (!n) return null;
  return (
    <span className={cn("min-w-5 rounded-full bg-red-600 px-1.5 text-center text-[11px] leading-5 font-semibold text-white tabular-nums", className)}>
      {n > 99 ? "99+" : n}
    </span>
  );
}

function useCounts() {
  const { data } = useAttention();
  const tabs: Record<string, number> = {
    "/inbox/reports": data?.reports ?? 0,
    "/inbox/messages": data?.messages ?? 0,
    "/inbox/suspicious": (data?.suspicious ?? 0) + (data?.frozen ?? 0),
  };
  const sections: Record<string, number> = {
    inbox: Object.values(tabs).reduce((a, b) => a + b, 0),
    errors: data?.newErrors ?? 0,
  };
  return { tabs, sections };
}

const useLogout = () => {
  const router = useRouter();
  return async () => {
    if (!(await confirmAction({ title: "Log out?", confirm: "Log out", destructive: true }))) return;
    removeToken();
    router.push("/login");
  };
};

function Sidebar({ onSearch }: { onSearch: () => void }) {
  const active = sectionOf(usePathname())?.id;
  const returnTo = useReturnTo();
  const { sections } = useCounts();
  const logout = useLogout();
  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r bg-card lg:flex">
      <p className="px-5 pt-5 pb-3 text-sm font-semibold">Alba3ati Admin</p>
      <div className="px-3 pb-2">
        <Button variant="outline" size="sm" onClick={onSearch} className="w-full justify-start text-muted-foreground">
          <Search />
          Find a player
        </Button>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Pages">
        {SECTIONS.map((s) => (
          <Link
            key={s.id}
            href={s.href}
            onClick={(e) => returnTo(e, lastSectionUrl(s.id, s.href))}
            aria-current={active === s.id ? "page" : undefined}
            className={cn(
              "flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium",
              active === s.id ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
            )}
          >
            <s.icon size={17} />
            <span className="flex-1">{s.label}</span>
            <Count n={sections[s.id] ?? 0} />
          </Link>
        ))}
      </nav>
      <div className="flex items-center justify-between border-t p-3">
        <ThemeToggle />
        <Button variant="ghost" size="sm" onClick={logout}>
          <LogOut />
          Log out
        </Button>
      </div>
    </aside>
  );
}

function BottomBar() {
  const path = usePathname();
  const active = sectionOf(path)?.id;
  const returnTo = useReturnTo();
  const { sections } = useCounts();
  const logout = useLogout();
  const [more, setMore] = useState(false);
  const bar = BAR.map((id) => SECTIONS.find((s) => s.id === id)!);
  const rest = SECTIONS.filter((s) => !BAR.includes(s.id));
  const item = "relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium";
  const tone = (on: boolean) => (on ? "text-foreground" : "text-muted-foreground");
  const open = (e: React.MouseEvent, s: Section) => {
    setMore(false);
    returnTo(e, lastSectionUrl(s.id, s.href));
  };
  return (
    <>
      <nav
        aria-label="Pages"
        className="fixed inset-x-0 bottom-0 z-40 flex h-[calc(3.5rem+env(safe-area-inset-bottom))] border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden [@media(max-height:480px)_and_(orientation:portrait)]:hidden"
      >
        {bar.map((s) => (
          <Link key={s.id} href={s.href} onClick={(e) => open(e, s)} aria-current={active === s.id ? "page" : undefined} className={cn(item, tone(active === s.id))}>
            <s.icon size={21} strokeWidth={active === s.id ? 2.4 : 1.8} />
            {s.label}
            <Count n={sections[s.id] ?? 0} className="absolute top-1 left-1/2 ml-1.5 leading-4" />
          </Link>
        ))}
        <button type="button" onClick={() => setMore(true)} className={cn(item, tone(rest.some((s) => s.id === active)))}>
          <Menu size={21} strokeWidth={rest.some((s) => s.id === active) ? 2.4 : 1.8} />
          More
          <Count n={sections.errors} className="absolute top-1 left-1/2 ml-1.5 leading-4" />
        </button>
      </nav>
      <Dialog open={more} onOpenChange={setMore}>
        <DialogContent aria-describedby={undefined} className="top-auto bottom-0 max-w-none translate-y-0 rounded-b-none lg:hidden">
          <DialogHeader>
            <DialogTitle>More</DialogTitle>
          </DialogHeader>
          <div className="pb-[max(1rem,env(safe-area-inset-bottom))]">
            <ul className="-mx-2">
              {rest.map((s) => (
                <li key={s.id}>
                  <Link
                    href={s.href}
                    onClick={(e) => open(e, s)}
                    aria-current={active === s.id ? "page" : undefined}
                    className={cn("flex h-12 items-center gap-3 rounded-md px-3 text-[15px] font-medium active:bg-accent", active === s.id && "bg-accent")}
                  >
                    <s.icon size={19} className="text-muted-foreground" />
                    <span className="flex-1">{s.label}</span>
                    <Count n={sections[s.id] ?? 0} />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between border-t pt-3">
              <ThemeToggle />
              <Button variant="ghost" onClick={logout}>
                <LogOut />
                Log out
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Keeps the listen session in reach on every page */
function VoiceBar() {
  const { roomId, live, audioBlocked, enableAudio, stop } = useVoice();
  if (!roomId) return null;
  const speaking = live.filter((p) => p.speaking).map((p) => p.name);
  return (
    <div className="fixed inset-x-0 bottom-[calc(var(--bar)-3rem)] z-30 flex h-12 items-center gap-1 border-t bg-indigo-600 pl-4 text-sm text-white lg:left-56">
      <Link href={`/games/live?room=${roomId}`} className="flex h-full min-w-0 flex-1 items-center gap-2">
        <Headphones size={16} className="shrink-0" />
        <span className="truncate">
          Room <span className="font-mono">{roomId}</span>
          {" · "}
          <bdi>{speaking.length ? speaking.join(", ") : `${live.length} in voice`}</bdi>
        </span>
      </Link>
      {audioBlocked && (
        <button type="button" onClick={enableAudio} className="flex h-full items-center gap-1.5 px-3 font-medium">
          <Volume2 size={16} />
          Turn on sound
        </button>
      )}
      <button type="button" onClick={stop} className="flex h-full items-center gap-1.5 px-4 font-medium">
        <Square size={13} fill="currentColor" />
        Stop
      </button>
    </div>
  );
}

function Tabs({ section }: { section: Section }) {
  const path = usePathname();
  const returnTo = useReturnTo();
  const { tabs } = useCounts();
  return (
    <nav aria-label={section.label} className="flex h-11 border-b">
      {section.tabs!.map((t) => {
        const on = path === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            onClick={(e) => returnTo(e, lastUrl(t.href))}
            aria-current={on ? "page" : undefined}
            className={cn(
              "flex flex-auto items-center justify-center gap-1.5 border-b-2 px-1.5 text-sm font-medium whitespace-nowrap lg:flex-none lg:px-4",
              on ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
            {!!tabs[t.href] && <span className="text-xs text-red-600 tabular-nums dark:text-red-400">{tabs[t.href]}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  useNavMemory();
  const path = usePathname();
  const section = sectionOf(path);
  const top = isTopPage(path);
  const { roomId } = useVoice();
  const [searching, setSearching] = useState(false);

  return (
    <div
      className={cn(
        "flex min-h-dvh bg-background [@media(max-height:480px)_and_(orientation:portrait)]:[--bar:0px]",
        roomId
          ? "[--bar:calc(6.5rem+env(safe-area-inset-bottom))] lg:[--bar:3rem]"
          : "[--bar:calc(3.5rem+env(safe-area-inset-bottom))] lg:[--bar:0px]",
      )}
    >
      <Sidebar onSearch={() => setSearching(true)} />
      <div className="min-w-0 flex-1 pb-(--bar)">
        <header className="sticky top-0 z-30 bg-background lg:static">
          <div className="flex h-14 items-center gap-2 border-b pr-1 pl-4 lg:hidden">
            {top ? (
              <span className="flex-1 truncate text-lg font-semibold">{section?.label}</span>
            ) : (
              <BackButton className="-ml-2 flex-1 text-base font-medium text-foreground">{parentOf(path).label}</BackButton>
            )}
            <Button variant="ghost" size="icon" onClick={() => setSearching(true)} aria-label="Find a player">
              <Search className="size-5" />
            </Button>
          </div>
          {top && section && (
            <div className="lg:mx-auto lg:max-w-6xl lg:px-8 lg:pt-6">
              <h1 className="hidden text-2xl font-bold tracking-tight lg:mb-2 lg:block">{section.label}</h1>
              {section.tabs && <Tabs section={section} />}
            </div>
          )}
        </header>
        <main className="px-4 pt-3 pb-6 lg:mx-auto lg:max-w-6xl lg:px-8">{children}</main>
      </div>
      <VoiceBar />
      <BottomBar />
      <PlayerSearch open={searching} onOpenChange={setSearching} />
      <ConfirmHost />
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <Suspense>
        <VoiceProvider>
          <Shell>{children}</Shell>
        </VoiceProvider>
      </Suspense>
    </AuthGuard>
  );
}
