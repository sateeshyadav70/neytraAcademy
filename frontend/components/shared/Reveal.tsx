"use client";
import { motion, useReducedMotion } from "motion/react";
import { useIntersectionReveal } from "@/hooks/useIntersectionReveal";
export function Reveal({ children }: { children: React.ReactNode }) {
  const { ref, isVisible } = useIntersectionReveal();
  const reduced = useReducedMotion();
  return (
    <motion.div
      className="min-w-0"
      ref={ref}
      initial={false}
      animate={isVisible && !reduced ? { y: [5, 0], opacity: [0.88, 1] } : {}}
    >
      {children}
    </motion.div>
  );
}
