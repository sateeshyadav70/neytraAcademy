import { categories, topics, metadataFor } from "@/lib/api/catalog";
import { Directory } from "@/components/home/Directory";
import { Breadcrumbs } from "@/components/ui/Navigation";
export const dynamic = "force-dynamic";
export const metadata = metadataFor("All practice topics", "/practice");
export default async function Practice() {
  const [cats, all] = await Promise.all([categories(), topics()]);
  return (
    <>
      <Breadcrumbs current="Practice" />
      <h1>All practice topics</h1>
      <p className="lead">
        Choose a topic to practice. The number beside it shows how many questions are available.
      </p>
      <Directory full categories={cats} topics={all} />
    </>
  );
}
