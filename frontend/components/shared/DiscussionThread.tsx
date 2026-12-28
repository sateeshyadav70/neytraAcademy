"use client";
import { useRef, useState, useEffect, type FormEvent } from "react";
import type { DiscussionDTO } from "@/modules/discussion/types";
import { request, send, failure } from "@/lib/api/client";
import { CommentsSkeleton } from "@/components/ui/LoadingSkeleton";

function Comments({
  items,
  reply,
}: {
  items: DiscussionDTO[];
  reply: (item: DiscussionDTO) => void;
}) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item.id} className={"comment " + (item.parentId ? "reply" : "")}>
          <strong>{item.displayName}</strong>{" "}
          <time className="muted text-xs" dateTime={item.createdAt}>
            {new Date(item.createdAt).toLocaleString()}
          </time>
          <p className="whitespace-pre-wrap">{item.message}</p>
          <button className="more py-2" onClick={() => reply(item)}>
            Reply
          </button>
          {!!item.replies?.length && <Comments items={item.replies} reply={reply} />}
        </li>
      ))}
    </ul>
  );
}
export default function DiscussionThread({ questionId }: { questionId: string }) {
  const [items, setItems] = useState<DiscussionDTO[]>([]);
  const [page, setPage] = useState(1),
    [pages, setPages] = useState(1);
  const [revision, reload] = useState(0);
  const [loading, setLoading] = useState(true),
    [posting, setPosting] = useState(false);
  const [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [parent, setParent] = useState<DiscussionDTO>();
  const message = useRef<HTMLTextAreaElement>(null);
  const postingLock = useRef(false);
  const path = "questions/" + questionId + "/discussions";
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    request<DiscussionDTO[]>(path + "?limit=5&page=" + page, {
      signal: controller.signal,
      priority: "low",
    })
      .then((body) => {
        if (!controller.signal.aborted) {
          setItems(body.data);
          setPages(body.meta?.totalPages ?? 1);
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(failure(e));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page, path, revision]);
  async function post(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (postingLock.current) return;
    const form = new FormData(e.currentTarget);
    const displayName = String(form.get("displayName")).trim(),
      text = String(form.get("message")).trim();
    setNotice("");
    if (displayName.length < 2 || text.length < 3) {
      setError("Enter at least two characters for your name and three for the message.");
      return;
    }
    postingLock.current = true;
    setPosting(true);
    setError("");
    try {
      await send(path, { displayName, message: text, parentId: parent?.id ?? null });
      setNotice(parent ? "Reply posted." : "Comment posted.");
      if (!parent) setPage(1);
      setParent(undefined);
      if (message.current) message.current.value = "";
      reload((v) => v + 1);
    } catch (e) {
      setError(failure(e));
    } finally {
      postingLock.current = false;
      setPosting(false);
    }
  }
  return (
    <section className="mt-5 border-t border-slate-200 pt-4">
      <h3>Discussion</h3>
      {loading ? (
        <CommentsSkeleton />
      ) : items.length ? (
        <Comments
          items={items}
          reply={(item) => {
            setParent(item);
            message.current?.focus();
          }}
        />
      ) : (
        !error && <p>No comments yet. Share your approach.</p>
      )}
      {pages > 1 && (
        <div className="actions">
          <button
            className="btn"
            disabled={page === 1 || loading}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          {page} of {pages}
          <button
            className="btn"
            disabled={page === pages || loading}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
      <form onSubmit={post} className="stack mt-3">
        {parent && (
          <div>
            Replying to {parent.displayName}{" "}
            <button type="button" className="btn" onClick={() => setParent(undefined)}>
              Cancel reply
            </button>
          </div>
        )}
        <label>
          Display name
          <input className="field" name="displayName" required minLength={2} maxLength={60} />
        </label>
        <label>
          Comment
          <textarea
            className="field"
            name="message"
            ref={message}
            required
            minLength={3}
            maxLength={1500}
          />
        </label>
        {error && (
          <p role="alert">
            {error}{" "}
            <button type="button" onClick={() => reload((v) => v + 1)}>
              Reload discussion
            </button>
          </p>
        )}
        <div className="actions">
          <button className="btn primary" disabled={loading || posting}>
            {posting ? "Posting…" : parent ? "Post reply" : "Post comment"}
          </button>
          <span role="status">{notice}</span>
        </div>
      </form>
    </section>
  );
}
