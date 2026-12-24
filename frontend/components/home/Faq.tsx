"use client";
import { motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { useIntersectionReveal } from "@/hooks/useIntersectionReveal";

const questions = [
  [
    "How do I check an answer?",
    "Select an option to check it and read the explanation. Use Try again for another attempt, or View Answer to go straight to the solution.",
  ],
  [
    "Can I resume a timed test?",
    "Reopen the attempt link in the same browser with cookies enabled. Your saved responses will be restored. The timer keeps running while you are away.",
  ],
  [
    "Where are my bookmarks stored?",
    "Bookmarks stay in this browser on this device. Clearing site data removes them.",
  ],
  [
    "How can I practice offline?",
    "Open a topic and choose Print worksheet. You can print the current exercise or save it as a PDF from the print dialog.",
  ],
];
export function Faq() {
  const { ref, isVisible } = useIntersectionReveal();
  const [active, setActive] = useState("");
  return (
    <div className="panel" ref={ref}>
      {questions.map(([q = "", a]) => (
        <details
          key={q}
          className="listing"
          onToggle={(e) => {
            if (e.currentTarget.open) setActive(q);
          }}
        >
          <summary className="row-link">
            {q}
            <ChevronDown size={18} />
          </summary>
          <motion.p
            initial={false}
            animate={active === q && isVisible ? { opacity: [0.5, 1], y: [-3, 0] } : {}}
            className="px-5 pb-5 muted"
          >
            {a}
          </motion.p>
        </details>
      ))}
    </div>
  );
}
