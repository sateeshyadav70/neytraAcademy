"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  BrainCircuit,
  BriefcaseBusiness,
  Bookmark,
  Calculator,
  ChevronDown,
  Code2,
  FileText,
  Globe2,
  House,
  Menu,
  MessagesSquare,
  Timer,
  X,
  type LucideIcon,
} from "lucide-react";
import { APP_NAME, BRAND_PARTS } from "@/lib/constants";
import { SearchBox } from "@/components/search/SearchBox";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

type SidebarItem = {
  name: string;
  url: string;
  section: string;
  icon: LucideIcon;
  children?: [string, string][];
};

const links: SidebarItem[] = [
  { name: "Home", url: "/", section: "Overview", icon: House },
  {
    name: "Aptitude",
    url: "/practice/arithmetic-aptitude",
    section: "Learn & practice",
    icon: Calculator,
    children: [
      ["Arithmetic Aptitude", "/practice/arithmetic-aptitude"],
      ["Data Interpretation", "/practice/data-interpretation"],
    ],
  },
  {
    name: "Reasoning",
    url: "/practice/logical-reasoning",
    section: "Learn & practice",
    icon: BrainCircuit,
    children: [
      ["Logical Reasoning", "/practice/logical-reasoning"],
      ["Verbal Reasoning", "/practice/verbal-reasoning"],
      ["Non-Verbal Reasoning", "/practice/non-verbal-reasoning"],
    ],
  },
  { name: "Verbal Ability", url: "/practice/verbal-ability", section: "Learn & practice", icon: BookOpen },
  {
    name: "General Knowledge",
    url: "/practice/general-knowledge",
    section: "Learn & practice",
    icon: Globe2,
    children: [
      ["General Knowledge", "/practice/general-knowledge"],
      ["Current Affairs", "/current-affairs"],
    ],
  },
  {
    name: "Programming",
    url: "/practice/programming",
    section: "Learn & practice",
    icon: Code2,
    children: [
      ["Programming", "/practice/programming"],
      ["Computer Science", "/practice/computer-science"],
      ["Engineering", "/practice/engineering"],
    ],
  },
  { name: "Online Tests", url: "/online-test", section: "Prepare", icon: Timer },
  {
    name: "Interview",
    url: "/interview",
    section: "Prepare",
    icon: MessagesSquare,
    children: [
      ["Interview Questions", "/interview"],
      ["Technical Interview", "/technical-interview"],
      ["Group Discussion", "/group-discussion"],
    ],
  },
  { name: "Placement Papers", url: "/placement-papers", section: "Prepare", icon: BriefcaseBusiness },
  { name: "Bookmarks", url: "/bookmarks", section: "Your space", icon: Bookmark },
  { name: "Articles", url: "/articles", section: "Your space", icon: FileText },
];

function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <Link className="brand" href="/" aria-label={`${APP_NAME} home`} onClick={onClick}>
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
  );
}

export function Navbar() {
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  const [expanded, setExpanded] = useState("");
  const toggle = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  const exam = path.startsWith("/attempt/");

  useEffect(() => {
    const activeGroup = links.find((item) =>
      item.children?.some(([, href]) => path === href || path.startsWith(href + "/")),
    );
    setExpanded(activeGroup?.name ?? "");
    setMenu(false);
  }, [path]);

  useEffect(() => {
    function closeOnDesktop() {
      if (window.innerWidth > 880) setMenu(false);
    }
    window.addEventListener("resize", closeOnDesktop);
    return () => window.removeEventListener("resize", closeOnDesktop);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const firstLink = sidebar.current?.querySelector<HTMLElement>("a, button");
    firstLink?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenu(false);
        toggle.current?.focus();
        return;
      }
      if (event.key === "Tab") {
        const focusable = Array.from(
          sidebar.current?.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled])',
          ) ?? [],
        );
        const first = focusable[0];
        const last = focusable.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menu]);

  useEffect(() => {
    document.body.style.overflow = menu ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menu]);

  const closeMenu = () => {
    setMenu(false);
    if (window.matchMedia("(max-width: 880px)").matches) toggle.current?.focus();
  };

  return (
    <>
      <header className="mobile-topbar">
        {!exam && (
          <button
            ref={toggle}
            className="mobile-menu-button"
            aria-label={menu ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menu}
            aria-controls="site-sidebar"
            onClick={() => setMenu((open) => !open)}
          >
            {menu ? <X size={21} /> : <Menu size={21} />}
          </button>
        )}
        <Brand onClick={closeMenu} />
        {exam && <span className="exam-label">Timed test</span>}
        {!exam && <ThemeToggle />}
      </header>

      {!exam && menu && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation menu"
          onClick={closeMenu}
        />
      )}

      <aside
        ref={sidebar}
        id="site-sidebar"
        className={`app-sidebar${menu ? " is-open" : ""}${exam ? " exam-sidebar" : ""}`}
        aria-label="Main navigation"
      >
        <div className="sidebar-brand">
          <Brand onClick={closeMenu} />
          {!exam && (
            <button
              className="sidebar-close-button"
              type="button"
              aria-label="Close navigation menu"
              onClick={closeMenu}
            >
              <X size={19} />
            </button>
          )}
        </div>
        {exam ? (
          <div className="sidebar-exam-note"><Timer size={18} /> Timed test in progress</div>
        ) : (
          <>
            <div className="sidebar-search"><SearchBox global key={path} /></div>
            <nav className="sidebar-nav" aria-label="Main navigation links">
              {links.map((item, index) => {
                const Icon = item.icon;
                const isActive =
                  item.url === path ||
                  path.startsWith(item.url + "/") ||
                  item.children?.some(([, href]) => path === href || path.startsWith(href + "/"));
                const showSection = index === 0 || links[index - 1]?.section !== item.section;
                const isExpanded = expanded === item.name;
                return (
                  <div className="sidebar-item-wrap" key={item.name}>
                    {showSection && <p className="sidebar-section-label">{item.section}</p>}
                    <div className={`sidebar-item${isActive ? " active" : ""}`}>
                      <Link
                        className="sidebar-link"
                        href={item.url}
                        aria-current={item.url === path ? "page" : undefined}
                        onClick={closeMenu}
                      >
                        <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
                        <span>{item.name}</span>
                      </Link>
                      {item.children && (
                        <button
                          className="sidebar-expand"
                          type="button"
                          aria-label={`${isExpanded ? "Collapse" : "Expand"} ${item.name}`}
                          aria-expanded={isExpanded}
                          onClick={() => setExpanded(isExpanded ? "" : item.name)}
                        >
                          <ChevronDown size={16} />
                        </button>
                      )}
                    </div>
                    {item.children && isExpanded && (
                      <div className="sidebar-submenu">
                        {item.children.map(([label, href]) => (
                          <Link
                            key={href}
                            href={href}
                            className={path === href || path.startsWith(href + "/") ? "active" : ""}
                            aria-current={path === href ? "page" : undefined}
                            onClick={closeMenu}
                          >
                            {label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
            <div className="sidebar-bottom">
              <Link href="/online-test" className="sidebar-cta" onClick={closeMenu}>
                <span className="sidebar-cta-icon"><Timer size={18} /></span>
                <span><strong>Ready to practice?</strong><small>Start a quick test</small></span>
                <ArrowUpRight size={17} />
              </Link>
              <div className="sidebar-settings"><ThemeToggle /><span className="sidebar-version">Study smarter, every day</span></div>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
