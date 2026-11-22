import { useEffect, useState } from "react";
import type { Role, User } from "./types";

const TOKEN_KEY = "access_token";
const USER_KEY = "user";
const EVENT = "auth-changed";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw && getToken() ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function setAuth(token: string, user: User) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event(EVENT));
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event(EVENT));
}

export function isStaff(role?: Role | null) {
  return role === "TEACHER" || role === "ADMIN";
}

/** Where to land after sign-in. */
export function homeFor(user: User) {
  return isStaff(user.role) ? "/studio" : "/dashboard";
}

/** Current user, kept in sync across components and browser tabs. */
export function useAuth() {
  const [user, setUser] = useState<User | null>(getUser);

  useEffect(() => {
    const sync = () => setUser(getUser());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return user;
}
