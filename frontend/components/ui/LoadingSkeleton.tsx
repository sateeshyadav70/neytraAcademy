type SkeletonVariant =
  | "home"
  | "directory"
  | "category"
  | "article-list"
  | "article-detail"
  | "practice"
  | "test-list"
  | "test-detail"
  | "search"
  | "bookmarks"
  | "exam"
  | "result";

function Block({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`skeleton-block ${className}`} />;
}

function CardLines({ count = 4 }: { count?: number }) {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <Block className="skeleton-line skeleton-line-medium" />
      {Array.from({ length: count - 1 }, (_, index) => (
        <Block
          className={`skeleton-line ${index === count - 2 ? "skeleton-line-short" : ""}`}
          key={index}
        />
      ))}
    </div>
  );
}

function Cards({ count, className = "" }: { count: number; className?: string }) {
  return (
    <div className={`skeleton-cards ${className}`} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div className="skeleton-card" key={index}>
          <Block className="skeleton-line skeleton-line-medium" />
          <Block className="skeleton-line" />
          <Block className="skeleton-line skeleton-line-short" />
          <Block className="skeleton-card-action" />
        </div>
      ))}
    </div>
  );
}

function PageHeader({ lead = true }: { lead?: boolean }) {
  return (
    <>
      <Block className="skeleton-crumb" />
      <Block className="skeleton-title" />
      {lead && <Block className="skeleton-lead" />}
    </>
  );
}

function ArticleRows() {
  return (
    <div className="skeleton-card skeleton-article-rows" aria-hidden="true">
      {[0, 1, 2, 3].map((item) => (
        <div className="skeleton-article-row" key={item}>
          <Block className="skeleton-line skeleton-line-short" />
          <Block className="skeleton-line skeleton-line-medium" />
          <Block className="skeleton-line" />
          <Block className="skeleton-line skeleton-line-medium" />
        </div>
      ))}
    </div>
  );
}

function QuestionRows({ count = 3 }: { count?: number }) {
  return (
    <div className="skeleton-question-list" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div className="skeleton-card" key={index}>
          <Block className="skeleton-line skeleton-line-short" />
          <Block className="skeleton-line" />
          <Block className="skeleton-line skeleton-line-medium" />
          <Block className="skeleton-option" />
          <Block className="skeleton-option" />
        </div>
      ))}
    </div>
  );
}

function FilterRow() {
  return (
    <div className="skeleton-filter-row" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((item) => (
        <Block className="skeleton-filter" key={item} />
      ))}
    </div>
  );
}

function HomeSkeleton() {
  return (
    <>
      <section className="skeleton-home-hero" aria-hidden="true">
        <div className="skeleton-home-copy">
          <Block className="skeleton-home-title" />
          <Block className="skeleton-line" />
          <Block className="skeleton-line skeleton-line-medium" />
          <div className="skeleton-home-stats">
            <Block className="skeleton-line skeleton-line-short" />
            <Block className="skeleton-line skeleton-line-short" />
            <Block className="skeleton-line skeleton-line-short" />
          </div>
        </div>
        <Block className="skeleton-home-image" />
      </section>
      <div className="skeleton-home-grid" aria-hidden="true">
        <div>
          <Block className="skeleton-section-title" />
          <Cards count={6} className="skeleton-home-directory" />
        </div>
        <div className="skeleton-home-sidebar">
          <CardLines count={3} />
          <CardLines count={4} />
          <CardLines count={3} />
        </div>
      </div>
      <Block className="skeleton-section-title skeleton-faq-title" />
      <CardLines count={4} />
    </>
  );
}

function DirectorySkeleton() {
  return (
    <>
      <PageHeader />
      <Cards count={9} className="skeleton-directory-grid" />
    </>
  );
}

function CategorySkeleton() {
  return (
    <>
      <Block className="skeleton-crumb" />
      <div className="skeleton-two-column">
        <div>
          <Block className="skeleton-title" />
          <Block className="skeleton-lead" />
          <Block className="skeleton-section-title" />
          <Block className="skeleton-line" />
          <div className="skeleton-card skeleton-link-list" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <Block className="skeleton-line" key={item} />
            ))}
          </div>
        </div>
        <div className="skeleton-category-sidebar">
          <CardLines count={3} />
          <CardLines count={5} />
        </div>
      </div>
    </>
  );
}

function ArticleListSkeleton() {
  return (
    <>
      <Block className="skeleton-crumb" />
      <div className="skeleton-two-column">
        <div>
          <Block className="skeleton-title" />
          <ArticleRows />
          <Block className="skeleton-pagination" />
        </div>
        <CardLines count={6} />
      </div>
    </>
  );
}

function ArticleDetailSkeleton() {
  return (
    <>
      <Block className="skeleton-crumb" />
      <div className="skeleton-two-column">
        <article className="skeleton-reading" aria-hidden="true">
          <Block className="skeleton-line skeleton-line-short" />
          <Block className="skeleton-title" />
          <Block className="skeleton-lead" />
          {[0, 1, 2, 3, 4, 5, 6].map((item) => (
            <Block
              className={`skeleton-line ${item % 3 === 2 ? "skeleton-line-medium" : ""}`}
              key={item}
            />
          ))}
        </article>
        <CardLines count={6} />
      </div>
    </>
  );
}

function PracticeSkeleton() {
  return (
    <>
      <Block className="skeleton-crumb" />
      <div className="skeleton-two-column">
        <div>
          <div className="skeleton-practice-heading">
            <Block className="skeleton-title" />
            <Block className="skeleton-filter" />
          </div>
          <Block className="skeleton-lead" />
          <CardLines count={3} />
          <FilterRow />
          <FilterRow />
          <QuestionRows />
          <Block className="skeleton-pagination" />
        </div>
        <div className="skeleton-practice-sidebar">
          <CardLines count={5} />
          <CardLines count={3} />
        </div>
      </div>
    </>
  );
}

function TestListSkeleton() {
  return (
    <>
      <PageHeader />
      <FilterRow />
      <Cards count={6} className="skeleton-test-grid" />
      <Block className="skeleton-pagination" />
    </>
  );
}

function TestDetailSkeleton() {
  return (
    <>
      <Block className="skeleton-crumb" />
      <div className="skeleton-two-column skeleton-test-detail">
        <div>
          <Block className="skeleton-title" />
          <Block className="skeleton-lead" />
          <div className="skeleton-card">
            <Block className="skeleton-line skeleton-line-medium" />
            {[0, 1, 2, 3, 4].map((item) => (
              <Block className="skeleton-line" key={item} />
            ))}
          </div>
        </div>
        <div className="skeleton-card">
          <Block className="skeleton-line skeleton-line-medium" />
          <Block className="skeleton-line" />
          <Block className="skeleton-line" />
          <Block className="skeleton-line skeleton-line-short" />
          <Block className="skeleton-card-action" />
        </div>
      </div>
    </>
  );
}

function SearchSkeleton() {
  return (
    <>
      <Block className="skeleton-crumb" />
      <Block className="skeleton-title" />
      <Block className="skeleton-searchbox" />
      <FilterRow />
      <ArticleRows />
    </>
  );
}

function BookmarkListSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Loading bookmarks</span>
      <PageHeader />
      <div className="bookmark-skeleton-list">
        {[0, 1, 2].map((item) => (
          <div className="skeleton-card bookmark-skeleton-card" aria-hidden="true" key={item}>
            <Block className="skeleton-line skeleton-line-medium" />
            <Block className="skeleton-line" />
            <Block className="skeleton-line skeleton-line-short" />
            <div className="skeleton-button-row">
              <Block className="skeleton-button" />
              <Block className="skeleton-button skeleton-button-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ExamSkeleton() {
  return (
    <>
      <Block className="skeleton-title" />
      <div className="skeleton-exam-grid" aria-hidden="true">
        <div className="skeleton-card skeleton-exam-main">
          <Block className="skeleton-line skeleton-line-short" />
          <Block className="skeleton-line" />
          <Block className="skeleton-line" />
          <Block className="skeleton-line skeleton-line-medium" />
          <Block className="skeleton-option" />
          <Block className="skeleton-option" />
          <Block className="skeleton-option" />
        </div>
        <div className="skeleton-card skeleton-exam-side">
          <Block className="skeleton-line skeleton-line-medium" />
          <div className="skeleton-number-grid">
            {Array.from({ length: 15 }, (_, index) => (
              <Block className="skeleton-number" key={index} />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function ResultSkeleton() {
  return (
    <>
      <Block className="skeleton-crumb" />
      <Block className="skeleton-line skeleton-line-short" />
      <Block className="skeleton-title" />
      <div className="skeleton-score-grid" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div className="skeleton-card" key={item}>
            <Block className="skeleton-line skeleton-line-short" />
            <Block className="skeleton-score-value" />
          </div>
        ))}
      </div>
      <FilterRow />
      <QuestionRows count={2} />
    </>
  );
}

const variants: Record<SkeletonVariant, () => React.ReactNode> = {
  home: HomeSkeleton,
  directory: DirectorySkeleton,
  category: CategorySkeleton,
  "article-list": ArticleListSkeleton,
  "article-detail": ArticleDetailSkeleton,
  practice: PracticeSkeleton,
  "test-list": TestListSkeleton,
  "test-detail": TestDetailSkeleton,
  search: SearchSkeleton,
  bookmarks: BookmarkListSkeleton,
  exam: ExamSkeleton,
  result: ResultSkeleton,
};

export function PageSkeleton({ variant }: { variant: SkeletonVariant }) {
  const Content = variants[variant];
  return (
    <section
      className={`page-skeleton page-skeleton-${variant}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="sr-only">Loading page content</span>
      <Content />
    </section>
  );
}

export function HomeLoading() {
  return <PageSkeleton variant="home" />;
}
export function DirectoryLoading() {
  return <PageSkeleton variant="directory" />;
}
export function CategoryLoading() {
  return <PageSkeleton variant="category" />;
}
export function ArticleListLoading() {
  return <PageSkeleton variant="article-list" />;
}
export function ArticleDetailLoading() {
  return <PageSkeleton variant="article-detail" />;
}
export function PracticeLoading() {
  return <PageSkeleton variant="practice" />;
}
export function TestListLoading() {
  return <PageSkeleton variant="test-list" />;
}
export function TestDetailLoading() {
  return <PageSkeleton variant="test-detail" />;
}
export function SearchLoading() {
  return <PageSkeleton variant="search" />;
}
export function BookmarksLoading() {
  return <PageSkeleton variant="bookmarks" />;
}
export function ExamLoading() {
  return <PageSkeleton variant="exam" />;
}
export function ResultLoading() {
  return <PageSkeleton variant="result" />;
}

export function CommentsSkeleton() {
  return (
    <div className="comments-skeleton" role="status" aria-busy="true">
      <span className="sr-only">Loading comments</span>
      {[0, 1].map((item) => (
        <div className="comment-skeleton-card" aria-hidden="true" key={item}>
          <Block className="skeleton-line skeleton-line-short" />
          <Block className="skeleton-line" />
          <Block className="skeleton-line skeleton-line-medium" />
        </div>
      ))}
    </div>
  );
}

export function BookmarkSkeleton() {
  return <BookmarkListSkeleton />;
}
