import { clearCache } from "@/lib/cache";
import { clearNavMemory } from "@/lib/navMemory";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("admin_token");
}

export function setToken(token: string) {
  localStorage.setItem("admin_token", token);
}

export function removeToken() {
  localStorage.removeItem("admin_token");
  clearCache();
  clearNavMemory();
}

export function isAuthenticated(): boolean {
  return !!getToken();
}
