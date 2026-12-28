"use client";
import { useBookmarks } from "@/hooks/useBookmarks";
import { Empty } from "@/components/ui/Navigation";
import { BookmarkSkeleton } from "@/components/ui/LoadingSkeleton";
import Link from "next/link";
export function Bookmarks() {
  const { bookmarks, loaded, removeBookmark, error } = useBookmarks();
  if (!loaded) return <BookmarkSkeleton />;
  return (
    <div className="stack">
      {error && <p role="alert">{error}</p>}
      {!bookmarks.length && (
        <Empty>
          No bookmarks yet. <Link href="/practice">Find a question to save</Link>
        </Empty>
      )}
      {bookmarks.map((b) => (
        <article className="panel pad" key={b.id}>
          <h2>{b.topicName}</h2>
          <p className="my-3">{b.questionText}</p>
          <div className="actions">
            <Link className="btn primary" href={"/topics/" + b.topicId + "?question=" + b.id}>
              Open question
            </Link>
            <button className="btn" onClick={() => removeBookmark(b.id)}>
              Remove
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
