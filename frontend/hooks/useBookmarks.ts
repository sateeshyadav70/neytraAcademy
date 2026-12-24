"use client";

import { useCallback, useEffect, useState } from "react";

export interface BookmarkedQuestion {
  id: string;
  topicId: string;
  topicName: string;
  questionText: string;
  difficulty: string;
  savedAt: string;
}

const STORAGE_KEY = "prepbix_bookmarks_v1";

function readBookmarks(): BookmarkedQuestion[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BookmarkedQuestion[]) : [];
  } catch {
    return [];
  }
}

export function useBookmarks() {
  const [bookmarks, setBookmarks] = useState<BookmarkedQuestion[]>([]);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    function sync() {
      setBookmarks(readBookmarks());
    }
    sync();
    window.addEventListener("storage", sync);
    setLoaded(true);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const persist = useCallback((next: BookmarkedQuestion[]) => {
    setError("");
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setBookmarks(next);
    } catch {
      setError("Unable to save bookmarks. Check browser storage permissions.");
    }
  }, []);

  const isBookmarked = useCallback(
    (questionId: string) => bookmarks.some((b) => b.id === questionId),
    [bookmarks],
  );

  const toggleBookmark = useCallback(
    (item: Omit<BookmarkedQuestion, "savedAt">) => {
      const exists = bookmarks.some((b) => b.id === item.id);
      if (exists) {
        persist(bookmarks.filter((b) => b.id !== item.id));
      } else {
        persist([{ ...item, savedAt: new Date().toISOString() }, ...bookmarks]);
      }
    },
    [bookmarks, persist],
  );

  const removeBookmark = useCallback(
    (questionId: string) => {
      persist(bookmarks.filter((b) => b.id !== questionId));
    },
    [bookmarks, persist],
  );

  return { error, bookmarks, loaded, isBookmarked, toggleBookmark, removeBookmark };
}
