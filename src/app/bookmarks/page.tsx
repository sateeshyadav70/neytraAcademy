import { Bookmarks } from "@/components/question/Bookmarks";
import { Breadcrumbs } from "@/components/ui/Navigation";
export const metadata = { title: "Bookmarks", robots: { index: false } };
export default function Page() {
  return (
    <>
      <Breadcrumbs current="Bookmarks" />
      <h1>Bookmarks</h1>
      <p className="lead">Questions saved in this browser.</p>
      <Bookmarks />
    </>
  );
}
