import { Links } from "@/components/ui/Navigation";
import type { TestDTO } from "@/modules/test/types";
export function RelatedTests({ tests }: { tests: TestDTO[] }) {
  return (
    <Links
      title="Related online tests"
      items={tests.map((t) => [t.title, "/online-test/" + t.slug])}
    />
  );
}
