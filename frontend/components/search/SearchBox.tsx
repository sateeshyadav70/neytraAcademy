"use client";
import { APP_NAME } from "@/lib/constants";
import { Search, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { motion } from "motion/react";
import type { SearchResponseData, SearchResultItem } from "@/modules/search/types";
import { failure, request } from "@/lib/api/client";

export function SearchBox({
  initial = "",
  global = false,
}: {
  initial?: string;
  global?: boolean;
}) {
  const [query, setQuery] = useState(initial);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<SearchResultItem[]>([]);
  const [status, setStatus] = useState("");
  const [index, setIndex] = useState(-1);
  const ref = useRef<HTMLInputElement>(null);
  const navigationLock = useRef(false);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const id = useId();
  const q = query.trim();
  const visible = open && q.length >= 2;
  useEffect(() => {
    if (!pending) navigationLock.current = false;
  }, [pending]);
  useEffect(() => {
    if (!global) return;
    function shortcut(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !(e.target as HTMLElement)?.closest("input,textarea,[contenteditable]")
      ) {
        e.preventDefault();
        ref.current?.focus();
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [global]);
  useEffect(() => {
    if (!visible) return;
    const controller = new AbortController();
    setStatus("Searching…");
    setItems([]);
    setIndex(-1);
    const timer = setTimeout(async () => {
      try {
        const { data } = await request<SearchResponseData>(
          "search?limit=5&q=" + encodeURIComponent(q),
          { signal: controller.signal, priority: "low" },
        );
        if (controller.signal.aborted) return;
        setItems(data.items);
        setStatus(data.items.length ? "" : "No matches");
      } catch (e) {
        if (!controller.signal.aborted) setStatus(failure(e));
      }
    }, 280);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [visible, q]);
  function go(href: string) {
    if (navigationLock.current) return;
    navigationLock.current = true;
    setOpen(false);
    ref.current?.blur();
    if (global) setQuery("");
    startTransition(() => router.push(href));
  }
  return (
    <form
      role="search"
      action="/search"
      className="searchbox"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onSubmit={(e) => {
        e.preventDefault();
        if (q.length >= 2)
          go((visible && items[index]?.href) || "/search?q=" + encodeURIComponent(q));
      }}
    >
      <button aria-label={pending ? "Searching" : "Search"} type="submit" disabled={pending}>
        {pending ? (
          <LoaderCircle className="motion-safe:animate-spin" size={20} />
        ) : (
          <Search size={20} />
        )}
      </button>
      <input
        type="search"
        ref={ref}
        name="q"
        minLength={2}
        required
        maxLength={100}
        role="combobox"
        aria-autocomplete="list"
        aria-controls={visible ? id : undefined}
        aria-expanded={visible}
        aria-activedescendant={visible && index >= 0 ? id + index : undefined}
        aria-label={global ? `Search ${APP_NAME}` : "Search content"}
        placeholder="Search topics, questions, tests..."
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setIndex(-1);
          setItems([]);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setOpen(false);
            e.preventDefault();
          }
          if (visible && items.length && ["ArrowDown", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            const next =
              e.key === "ArrowDown"
                ? (index + 1) % items.length
                : index <= 0
                  ? items.length - 1
                  : index - 1;
            setIndex(next);
            document.getElementById(id + next)?.scrollIntoView({ block: "nearest" });
          }
        }}
      />
      {global && <kbd className="hidden md:block">/</kbd>}
      {visible && (
        <motion.div
          className="popup"
          data-lenis-prevent
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div role="status">{status}</div>
          <ul id={id} role="listbox" aria-label="Suggestions">
            {items.map((item, i) => (
              <li
                key={item.id}
                role="option"
                id={id + i}
                aria-selected={i === index}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(item.href)}
              >
                <small>{item.entityType}</small>
                <span className="line-clamp-2">{item.title}</span>
              </li>
            ))}
          </ul>
        </motion.div>
      )}
    </form>
  );
}
