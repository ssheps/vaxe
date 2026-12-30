"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useLanguage } from "../../i18n/language";
import { useLocalState } from "../use-local-state";
import { eventApi, loadMe, signOut } from "./api";
import { likesKey, noLikes, parseLikes } from "./draft";
import { isMember, type Me } from "./model";

type Session = {
  /** Null until the server has answered. */
  me: Me | null;
  update: (me: Me) => void;
  refresh: () => Promise<void>;
  leave: () => Promise<void>;
  /** Likes of a guest, kept in this browser. */
  likes: string[];
  keepLikes: (ids: string[]) => void;
};
const MeContext = createContext<Session | null>(null);

export function MeProvider({ children }: { children: ReactNode }) {
  const { locale } = useLanguage();
  const [me, update] = useState<Me | null>(null);
  const { value: likes, save: keepLikes } = useLocalState(
    likesKey,
    noLikes,
    parseLikes,
  );
  const refresh = useCallback(async () => {
    try {
      update(await loadMe());
    } catch {
      // The city works without accounts; the next visit to the tab asks again.
    }
  }, []);
  useEffect(() => {
    const look = () => {
      if (!document.hidden) void refresh();
    };
    look();
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, [refresh]);
  // The server refuses likes until the documents are accepted.
  const signed = isMember(me);
  useEffect(() => {
    if (!signed || !likes.length) return;
    void Promise.allSettled(
      likes.map((id) => eventApi(locale, id).like(true)),
    ).then(() => keepLikes([]));
  }, [signed, likes, keepLikes, locale]);
  async function leave() {
    await signOut().catch(() => null);
    await refresh();
  }
  return (
    <MeContext.Provider
      value={{ me, update, refresh, leave, likes, keepLikes }}
    >
      {children}
    </MeContext.Provider>
  );
}

export function useMe() {
  const session = useContext(MeContext);
  if (!session) throw new Error("Missing MeProvider");
  return session;
}
