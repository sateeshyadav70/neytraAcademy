"use client";
import { useRouter } from "next/navigation";
import { useState, useRef } from "react";
import { send, failure } from "@/lib/api/client";
import type { ActiveAttemptDTO } from "@/modules/attempt/types";
export function StartTestButton({ slug }: { slug: string }) {
  const router = useRouter();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function start() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const { data } = await send<ActiveAttemptDTO>("tests/" + slug + "/start");
      router.push("/attempt/" + data.id);
    } catch (e) {
      lock.current = false;
      setBusy(false);
      setError(failure(e));
    }
  }
  return (
    <>
      <button className="btn primary" disabled={busy} onClick={start}>
        {busy ? "Starting…" : "Start Test"}
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
