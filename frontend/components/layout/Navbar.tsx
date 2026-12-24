"use client";
import { APP_NAME, BRAND_PARTS } from "@/lib/constants";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Menu, X, House, ChevronDown, Clock3 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { SearchBox } from "@/components/search/SearchBox";

const links: [string, string, [string, string][]?][] = [
  ["Home", "/"],
  [
    "Aptitude",
    "/practice/arithmetic-aptitude",
    [
      ["Arithmetic Aptitude", "/practice/arithmetic-aptitude"],
      ["Data Interpretation", "/practice/data-interpretation"],
    ],
  ],
  [
    "Reasoning",
    "/practice/logical-reasoning",
    [
      ["Logical Reasoning", "/practice/logical-reasoning"],
      ["Verbal Reasoning", "/practice/verbal-reasoning"],
      ["Non-Verbal Reasoning", "/practice/non-verbal-reasoning"],
    ],
  ],
  ["Verbal Ability", "/practice/verbal-ability"],
  [
    "General Knowledge",
    "/practice/general-knowledge",
    [
      ["General Knowledge", "/practice/general-knowledge"],
      ["Current Affairs", "/current-affairs"],
    ],
  ],
  [
    "Programming",
    "/practice/programming",
    [
      ["Programming", "/practice/programming"],
      ["Computer Science", "/practice/computer-science"],
      ["Engineering", "/practice/engineering"],
    ],
  ],
  ["Online Tests", "/online-test"],
  [
    "Interview",
    "/interview",
    [
      ["Interview Questions", "/interview"],
      ["Technical Interview", "/technical-interview"],
      ["Group Discussion", "/group-discussion"],
    ],
  ],
  ["Placement Papers", "/placement-papers"],
];
export function Navbar() {
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  const [drop, setDrop] = useState("");
  const root = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  function close() {
    setDrop("");
    setMenu(false);
  }
  useEffect(() => {
    close();
    function outside(e: Event) {
      if (!root.current?.contains(e.target as Node)) close();
    }
    window.addEventListener("pointerdown", outside);
    return () => window.removeEventListener("pointerdown", outside);
  }, [path]);
  const exam = path.startsWith("/attempt/");
  return (
    <header
      ref={root}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a")) close();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          if (drop) {
            document.getElementById("toggle-" + drop.replaceAll(" ", "-"))?.focus();
            setDrop("");
          } else if (menu) {
            close();
            toggle.current?.focus();
          }
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <div className="wrap mast">
        <Link className="brand" href="/" aria-label={`${APP_NAME} home`}>
          <svg width="42" height="42" viewBox="0 0 44 44" aria-hidden="true">
            <path fill="#149453" d="M2 10Q12 10 21 16V39Q13 33 2 33Z" />
            <path fill="#106638" d="M42 10Q32 10 23 16V39Q31 33 42 33Z" />
            <path stroke="white" strokeWidth="7" fill="none" d="m13 16 8 8L36 5" />
            <path
              stroke="#149453"
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeWidth="4.5"
              fill="none"
              d="m14 15 7 7L36 4"
            />
          </svg>
          <span>
            {BRAND_PARTS[0]}<b>{BRAND_PARTS[1]}</b>
          </span>
        </Link>
        {!exam && (
          <>
            <SearchBox global key={path} />
            <Link href="/bookmarks" className="shortcut" aria-label="Bookmarks">
              <Bookmark size={19} />
              <span>Bookmarks</span>
            </Link>
            <Link href="/online-test" className="btn primary tests-link">
              <Clock3 /> Online Tests
            </Link>
            <button
              ref={toggle}
              className="hamburger"
              aria-label="Toggle navigation menu"
              aria-expanded={menu}
              aria-controls="navigation"
              onClick={() => {
                setMenu(!menu);
                setDrop("");
              }}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </>
        )}
        {exam && <span className="muted ml-auto">Timed test</span>}
      </div>
      {!exam && (
        <div className={"nav-bar " + (menu ? "expanded" : "")} id="navigation">
          <motion.nav
            initial={false}
            animate={menu ? { opacity: [0.4, 1], y: [-6, 0] } : { opacity: 1, y: 0 }}
            className="wrap"
            aria-label="Main navigation"
          >
            {links.map(([name, url, children]) => (
              <div
                key={name}
                className={
                  url === path ||
                  path.startsWith(url + "/") ||
                  children?.some(([, u]) => path.startsWith(u))
                    ? "active"
                    : ""
                }
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) setDrop("");
                }}
              >
                <Link href={url} aria-current={path === url ? "page" : undefined}>
                  {url === "/" && <House size={17} />}
                  {name}
                </Link>
                {children && (
                  <>
                    <button
                      id={"toggle-" + name.replaceAll(" ", "-")}
                      aria-label={name + " menu"}
                      aria-expanded={drop === name}
                      onClick={() => setDrop(drop === name ? "" : name)}
                    >
                      <ChevronDown size={15} />
                    </button>
                    <AnimatePresence>
                      {drop === name && (
                        <motion.div
                          initial={{ opacity: 0, y: -5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="popup"
                        >
                          {children.map(([label, href]) => (
                            <Link key={href} href={href}>
                              {label}
                            </Link>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </>
                )}
              </div>
            ))}
          </motion.nav>
        </div>
      )}
    </header>
  );
}
