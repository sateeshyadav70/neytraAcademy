"use client";
import { useState, useEffect } from "react";
import { Clock3 } from "lucide-react";
import { formatDuration } from "@/lib/utilities/time";
export function Countdown({ deadline, expire }: { deadline: number; expire: () => void }) {
  const [seconds, setSeconds] = useState(() => Math.ceil((deadline - performance.now()) / 1000));
  useEffect(() => {
    function tick() {
      const remaining = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
      setSeconds(remaining);
      if (!remaining) expire();
    }
    tick();
    const id = setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [deadline, expire]);
  return (
    <div role="timer" className={"timer " + (seconds <= 60 ? "text-red-700" : "text-green-800")}>
      <Clock3 /> {formatDuration(seconds)} <span className="text-sm font-normal">left</span>
    </div>
  );
}
