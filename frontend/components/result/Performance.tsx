"use client";
import { motion } from "motion/react";
export default function Performance({ parts }: { parts: number[] }) {
  const sum = parts.reduce((n, m) => n + m, 0);
  return (
    <motion.div
      className="flex overflow-hidden rounded h-3 origin-left"
      initial={{ scaleX: 0 }}
      animate={{ scaleX: 1 }}
    >
      {parts.map((value, i) => (
        <span
          key={i}
          style={{
            width: (value * 100) / sum + "%",
            background: ["#15803d", "#c62828", "#94a3b8"][i],
          }}
        />
      ))}
    </motion.div>
  );
}
