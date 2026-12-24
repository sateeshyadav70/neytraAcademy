"use client";
import type Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useState, useRef, type ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { ArrowUp } from "lucide-react";

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const path = usePathname();
  const exam = path.startsWith("/attempt/");
  const instance = useRef<Lenis | null>(null);
  const [top, setTop] = useState(false);
  useEffect(() => {
    if (exam) return;
    let active = true;
    const media = matchMedia("(prefers-reduced-motion: no-preference) and (pointer: fine)");
    function update() {
      instance.current?.destroy();
      instance.current = null;
      if (media.matches)
        void import("lenis").then(({ default: Lenis }) => {
          if (active && media.matches && !instance.current)
            instance.current = new Lenis({
              autoRaf: true,
              lerp: 0.19,
              stopInertiaOnNavigate: true,
              prevent: (node) => node.closest("dialog,[data-lenis-prevent]") !== null,
            });
        });
    }
    function scroll() {
      setTop(window.scrollY > 550);
    }
    update();
    scroll();
    media.addEventListener("change", update);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      active = false;
      instance.current?.destroy();
      instance.current = null;
      media.removeEventListener("change", update);
      window.removeEventListener("scroll", scroll);
    };
  }, [exam]);
  useEffect(() => {
    instance.current?.resize();
  }, [path]);
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.16 }}>
      {children}
      {top && !exam && (
        <a className="btn back-top primary no-print" href="#top" aria-label="Back to top">
          <ArrowUp />
        </a>
      )}
    </MotionConfig>
  );
}
