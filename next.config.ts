import type { NextConfig } from "next";

// Old address -> new address, so saved links keep working
const MOVED: [string, string][] = [
  ["/dashboard", "/home"],
  ["/coins", "/analytics/coins"],
  ["/draws", "/analytics/draws"],
  ["/friends", "/analytics/social"],
  ["/analytics", "/analytics/growth"],
  ["/reports", "/inbox/reports"],
  ["/reports/:id", "/inbox/reports/:id"],
  ["/contacts", "/inbox/messages"],
  ["/contacts/:id", "/inbox/messages/:id"],
  ["/suspicious", "/inbox/suspicious"],
  ["/bans", "/inbox/bans"],
  ["/inbox", "/inbox/reports"],
  ["/voice-monitor", "/games/live"],
  ["/games/:id([0-9a-f]{24})", "/games/rooms/:id"],
  ["/notifications", "/send/push"],
  ["/announcements", "/send/popups"],
  ["/ads", "/send/banners"],
  ["/send", "/send/push"],
  ["/shop", "/store/items"],
  ["/profile-pictures", "/store/items?type=profilePicture"],
  ["/roles", "/store/roles"],
  ["/store", "/store/items"],
  ["/weekly", "/rewards/weekly"],
  ["/referrals", "/rewards/referrals"],
  ["/rewards", "/rewards/weekly"],
  ["/client-errors", "/errors"],
  ["/client-errors/view", "/errors/view"],
  ["/settings", "/settings/app"],
];

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // The old Games list was opened with ?room= from the dashboard
      { source: "/games", has: [{ type: "query", key: "room", value: "(?<room>.*)" }], destination: "/games/rooms?search=:room", permanent: false },
      { source: "/games", destination: "/games/live", permanent: false },
      ...MOVED.map(([source, destination]) => ({ source, destination, permanent: false })),
    ];
  },
};

export default nextConfig;
