import { APP_NAME } from "@/lib/constants";
import Link from "next/link";
export function Footer() {
  return (
    <footer>
      <div className="wrap flex flex-wrap justify-between gap-6">
        <div>
          <strong>{APP_NAME}</strong>
          <p>Independent educational demo</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link href="/practice">Practice</Link>
          <Link href="/online-test">Online Tests</Link>
          <Link href="/articles">All articles</Link>
          <Link href="/group-discussion">Group Discussion</Link>
          <Link href="/current-affairs">Current Affairs</Link>
          <Link href="/bookmarks">Bookmarks</Link>
        </nav>
      </div>
    </footer>
  );
}
