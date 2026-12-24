import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { Reveal } from "@/components/shared/Reveal";
import type { CategoryDTO } from "@/modules/category/types";
import type { TopicDTO } from "@/modules/topic/types";
import { topicPath } from "@/lib/utilities/routes";

export function Directory({
  categories,
  topics,
  full = false,
}: {
  categories: CategoryDTO[];
  topics: TopicDTO[];
  full?: boolean;
}) {
  const preferred = [
    "Calculator",
    "BrainCircuit",
    "BookOpen",
    "Globe",
    "Code2",
    "BarChart3",
    "Cpu",
    "Wrench",
    "MessageSquareText",
    "Shapes",
  ];
  const order = (c: CategoryDTO) => preferred.indexOf(c.icon);
  return (
    <div className={"directory " + (full ? "full" : "")}>
      {[...categories]
        .sort((a, b) => order(a) - order(b))
        .map((category) => {
          const list = topics.filter((t) => t.categoryId === category.id);
          const href = "/practice/" + category.slug;
          return (
            <Reveal key={category.id}>
              <section className="panel directory-card">
                <h3>
                  <Link href={href}>
                    <span className={"tile " + category.icon}>
                      <CategoryIcon name={category.icon} />
                    </span>
                    {category.name}
                  </Link>
                </h3>
                <ul>
                  {list.slice(0, full ? undefined : 4).map((t) => (
                    <li key={t.id}>
                      <Link href={topicPath(t)} prefetch={false}>
                        <ChevronRight size={15} />
                        {t.name}
                        {full && <span className="ml-auto muted text-xs">{t.questionCount}</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link className="more" href={href}>
                  {full ? "Open category" : "View all " + list.length + " topics"}{" "}
                  <ArrowRight size={16} />
                </Link>
              </section>
            </Reveal>
          );
        })}
    </div>
  );
}
