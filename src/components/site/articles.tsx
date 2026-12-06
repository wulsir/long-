import { useMemo, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { articles, searchArticles } from "@/data/articles";
import { cn } from "@/lib/cn";

const articleTags = ["全部", ...new Set(articles.flatMap((article) => article.keywords))];

function HighlightedText({ text, query }: { text: string; query: string }) {
  const needle = query.trim();
  if (!needle) return <>{text}</>;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "ig"));
  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === needle.toLowerCase()
          ? <mark key={`${index}-${part}`} className="article-highlight">{part}</mark>
          : <span key={`${index}-${part}`}>{part}</span>,
      )}
    </>
  );
}

export function ArticlesCard() {
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState("全部");

  const filtered = useMemo(
    () => searchArticles(query).filter((article) => activeTag === "全部" || article.keywords.includes(activeTag)),
    [query, activeTag],
  );

  return (
    <section className="glass-surface scroll-reveal rounded-3xl p-5 sm:p-6" aria-label="文章摘錄" data-reveal>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-subtle">文章摘錄</p>
          <p className="mt-1 text-sm text-muted">用關鍵字和標籤，找到想讀的那一篇。</p>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-subtle" strokeWidth={1.75} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜尋文章…"
            aria-label="搜尋文章標題、摘要或標籤"
            className="h-10 w-40 rounded-full border border-glass-edge bg-card/80 pr-3 pl-9 text-sm text-ink placeholder:text-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus sm:w-52"
          />
        </div>
      </div>

      <div className="article-tag-row" role="group" aria-label="依文章標籤篩選">
        {articleTags.map((tag) => (
          <button key={tag} type="button" aria-pressed={activeTag === tag} onClick={() => setActiveTag(tag)} className={cn("article-tag", activeTag === tag && "is-active")}>
            {tag}
          </button>
        ))}
        <span className="article-result-count ml-auto self-center">符合 {filtered.length} 篇</span>
      </div>

      <ul className="mt-4 flex flex-col gap-2">
        {filtered.length === 0 ? (
          <li className="rounded-2xl bg-wash px-4 py-6 text-center text-sm text-muted">
            找不到「{query}」與「{activeTag}」同時符合的文章。
          </li>
        ) : (
          filtered.map((article) => {
            const external = article.href.startsWith("http");
            return (
              <li key={article.id}>
                <a
                  href={article.href}
                  target={external ? "_blank" : undefined}
                  rel={external ? "noreferrer noopener" : undefined}
                  className="group flex min-h-14 items-start gap-3 rounded-2xl border border-line bg-card/65 px-4 py-3 transition-colors duration-200 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 rounded-full bg-sage-tint px-2 py-0.5 text-[10px] font-medium text-sage tabular-nums">{article.date}</span>
                      <span className="truncate text-sm font-medium text-ink"><HighlightedText text={article.title} query={query} /></span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted"><HighlightedText text={article.excerpt} query={query} /></p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {article.keywords.map((keyword) => (
                        <span key={keyword} className={cn("rounded-full px-2 py-0.5 text-[10px]", activeTag === keyword ? "bg-sage/15 text-sage" : "bg-wash text-subtle")}>
                          <HighlightedText text={keyword} query={query} />
                        </span>
                      ))}
                    </div>
                  </div>
                  <ArrowUpRight className="mt-1 size-4 shrink-0 text-subtle transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" strokeWidth={1.75} />
                </a>
              </li>
            );
          })
        )}
      </ul>
    </section>
  );
}
