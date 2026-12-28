import {
  Bell,
  Bug,
  Gamepad2,
  Gift,
  Home,
  Inbox,
  Settings,
  ShoppingCart,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface Section {
  id: string;
  label: string;
  icon: LucideIcon;
  href: string;
  tabs?: { href: string; label: string }[];
}

const tabs = (base: string, list: [string, string][]) =>
  list.map(([slug, label]) => ({ href: `${base}/${slug}`, label }));

export const SECTIONS: Section[] = [
  { id: "home", label: "Home", icon: Home, href: "/home" },
  {
    id: "inbox",
    label: "Inbox",
    icon: Inbox,
    href: "/inbox/reports",
    tabs: tabs("/inbox", [
      ["reports", "Reports"],
      ["messages", "Messages"],
      ["suspicious", "Suspicious"],
      ["bans", "Bans"],
    ]),
  },
  { id: "players", label: "Players", icon: Users, href: "/players" },
  {
    id: "games",
    label: "Games",
    icon: Gamepad2,
    href: "/games/live",
    tabs: tabs("/games", [
      ["live", "Live"],
      ["history", "History"],
      ["rooms", "Rooms"],
    ]),
  },
  {
    id: "analytics",
    label: "Analytics",
    icon: TrendingUp,
    href: "/analytics/growth",
    tabs: tabs("/analytics", [
      ["growth", "Growth"],
      ["coins", "Coins"],
      ["draws", "Draws"],
      ["social", "Social"],
    ]),
  },
  {
    id: "send",
    label: "Send",
    icon: Bell,
    href: "/send/push",
    tabs: tabs("/send", [
      ["push", "Push"],
      ["popups", "Pop-ups"],
      ["banners", "Banners"],
    ]),
  },
  {
    id: "store",
    label: "Store",
    icon: ShoppingCart,
    href: "/store/items",
    tabs: tabs("/store", [
      ["items", "Items"],
      ["roles", "Roles"],
      ["offers", "Draws and offers"],
    ]),
  },
  {
    id: "rewards",
    label: "Rewards",
    icon: Gift,
    href: "/rewards/weekly",
    tabs: tabs("/rewards", [
      ["weekly", "Weekly"],
      ["referrals", "Referrals"],
      ["amounts", "Coin amounts"],
    ]),
  },
  { id: "errors", label: "App errors", icon: Bug, href: "/errors" },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    href: "/settings/app",
    tabs: tabs("/settings", [
      ["app", "App and updates"],
      ["links", "Links"],
      ["security", "Security"],
    ]),
  },
];

/** The four pages on the phone's bottom bar; the rest are under More */
export const BAR = ["home", "inbox", "players", "games"];

export const sectionOf = (path: string) =>
  SECTIONS.find((s) => path.split("/")[1] === s.id);

/** True on a section's own page or tab, false on a detail page under it */
export const isTopPage = (path: string) => {
  const s = sectionOf(path);
  return !!s && (s.href === path || !!s.tabs?.some((t) => t.href === path));
};
