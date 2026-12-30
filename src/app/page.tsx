import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BookOpen,
  Layers,
  Timer,
  ClipboardList,
  ChevronRight,
  BriefcaseBusiness,
  MessagesSquare,
  Newspaper,
  FileText,
  GraduationCap,
} from "lucide-react";
import { categories, topics, metadataFor } from "@/lib/api/catalog";
import { Directory } from "@/components/home/Directory";
import { Faq } from "@/components/home/Faq";
import { articleService } from "@/modules/article/service";
import { testService } from "@/modules/test/service";
import { articlePath } from "@/lib/utilities/routes";
import { formatMinutesLabel } from "@/lib/utilities/time";
import { APP_NAME, ARTICLE_TYPE_LABELS } from "@/lib/constants";
import { Empty } from "@/components/ui/Navigation";
export const dynamic = "force-dynamic";
export const metadata = metadataFor(
  `Aptitude & Interview Practice | ${APP_NAME}`,
  "/",
  "Practice original questions with explanations and prepare for placements with timed tests, interview guides and discussion topics.",
);

export default async function Home() {
  const [cats, all, tests, articles] = await Promise.all([
    categories(),
    topics(),
    testService.listTests({ page: 1, limit: 50 }),
    articleService.listArticles({ page: 1, limit: 4 }),
  ]);
  const questions = all.reduce((n, t) => n + (t.questionCount ?? 0), 0);
  const featured = cats
    .map(
      (c) =>
        tests.items
          .filter((t) => t.categoryId === c.id)
          .sort((a, b) => a.durationSeconds - b.durationSeconds)[0],
    )
    .filter((t) => !!t)
    .slice(0, 3);
  return (
    <>
      <section className="intro">
        <div>
          <h1>
            Aptitude &amp; <span>Interview Practice</span>
          </h1>
          <p>Prepare for placements and competitive exams with solved questions and timed tests.</p>
          <div className="stats">
            <span>
              <BookOpen />
              <b>{questions}</b> Questions
            </span>
            <span>
              <Layers />
              <b>{all.length}</b> Topics
            </span>
            <span>
              <Timer />
              <b>{tests.meta.total}</b> Online Tests
            </span>
          </div>
          <div className="home-student-actions">
            <Link className="btn primary" href="/coding-practice/two-sum">Try a coding problem <ArrowRight size={16} /></Link>
            <Link className="btn" href="/coding-assessment">Browse coding practice</Link>
          </div>
        </div>
        <Image
          src="/study.svg"
          alt=""
          width={380}
          height={176}
          fetchPriority="high"
          loading="eager"
        />
      </section>
      <div className="home-grid">
        <section>
          <div className="section-head">
            <h2>Practice by Category</h2>
            <Link href="/practice">
              All topics <ArrowRight size={16} />
            </Link>
          </div>
          {cats.length ? (
            <Directory categories={cats} topics={all} />
          ) : (
            <Empty>No categories are available yet.</Empty>
          )}
        </section>
        <aside className="stack">
          <section className="panel quick-tests">
            <h2 className="panel-title">
              <Timer />
              Online Tests
            </h2>
            {featured.map((t) => (
              <Link className="row-link" key={t.id} href={"/online-test/" + t.slug}>
                <div>
                  <h3>{t.title}</h3>
                  <p className="muted text-sm mt-1">
                    {t.questionCount} questions · {formatMinutesLabel(t.durationSeconds)}
                  </p>
                </div>
                <ChevronRight size={17} />
              </Link>
            ))}
            <Link href="/online-test" className="btn outline-green">
              View all tests <ArrowRight />
            </Link>
          </section>
          <section className="panel">
            <h2 className="panel-title">
              <BriefcaseBusiness />
              Placement Prep
            </h2>
            {(
              [
                ["Interview Questions", "/interview", GraduationCap],
                ["Group Discussion", "/group-discussion", MessagesSquare],
                ["Placement Papers", "/placement-papers", FileText],
                ["Current Affairs", "/current-affairs", Newspaper],
                ["Technical Interview", "/technical-interview", ClipboardList],
              ] as const
            ).map(([name, url, Icon]) => (
              <Link key={url} href={url} className="row-link">
                <Icon size={18} />
                {name}
                <ChevronRight size={16} />
              </Link>
            ))}
          </section>
          <section className="panel">
            <h2 className="panel-title">
              <Newspaper />
              Featured Articles
            </h2>
            {articles.items.map((a) => (
              <Link key={a.id} className="block listing pad" href={articlePath(a)}>
                <small className="eyebrow">{ARTICLE_TYPE_LABELS[a.type]}</small>
                <h3>{a.title}</h3>
              </Link>
            ))}
            <Link href="/articles" className="row-link more">
              All articles <ArrowRight size={16} />
            </Link>
          </section>
        </aside>
      </div>
      <div className="section-head mt-9">
        <h2>Frequently Asked Questions</h2>
      </div>
      <Faq />
    </>
  );
}
