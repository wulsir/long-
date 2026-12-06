import { useState } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { articles } from "@/data/articles";
import { physicsPieces, updates as curatedUpdates } from "@/data/site";
import { SITE_UPDATES } from "virtual:site-updates";
import { cn } from "@/lib/cn";

type UpdateType = "筆記" | "分享" | "文章" | "更新";

export type UpdateItem = {
  date: string;
  type: UpdateType;
  title: string;
  href?: string;
};

/** 最後手段：打包時既拿不到 git 歷史、也抓不到 GitHub，才用手寫的策展清單。 */
const curated: UpdateItem[] = curatedUpdates.map((item) => ({
  date: item.date,
  type: (item.type as UpdateType) ?? "更新",
  title: item.title,
  href: item.href,
}));

const items: UpdateItem[] = SITE_UPDATES.length > 0 ? SITE_UPDATES : curated;

function getBadge(item: UpdateItem) {
  if (item.title.includes("實驗動畫") || item.title.includes("油滴") || item.title.includes("拉塞福")) return { label: "實驗動畫", tone: "is-lab" };
  if (item.type === "筆記" || item.title.includes("文章")) return { label: "文章摘錄", tone: "is-note" };
  if (item.title.includes("課程") || item.title.includes("教師日常")) return { label: "教學隨筆", tone: "" };
  return { label: item.type === "更新" ? "站點更新" : item.type, tone: "" };
}

function getSummary(item: UpdateItem) {
  const article = articles.find((entry) => item.title.includes(entry.title) || entry.title.includes(item.title));
  if (article) return article.excerpt;
  const piece = physicsPieces.find((entry) => item.title.includes(entry.label));
  if (piece) return piece.note;
  if (item.title.includes("實驗動畫")) return "六支物理實驗動畫已上線，包含油滴、散射、陰極射線、單擺、牛頓定律與歐姆定律。";
  if (item.title.includes("軌道時鐘")) return "首頁新增桃園時間、今日物理箋與工作室節奏，讓個人網站多一點每日更新的感覺。";
  return `這是 ${item.date} 的${item.type}紀錄。展開後可查看摘要${item.href ? "並前往完整內容" : "。"}`;
}

export function RecentUpdates() {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <section className="glass-surface scroll-reveal rounded-3xl p-5 sm:p-6" aria-label="最近動態" data-reveal>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-medium tracking-wide text-subtle">最近動態</p>
          <h2 className="mt-1 font-display text-lg text-ink">工作室留下的痕跡</h2>
        </div>
        <span className="text-xs text-subtle tabular-nums">{items.length} 則紀錄</span>
      </div>
      <ul className="mt-4 flex flex-col gap-2">
        {items.map((item) => {
          const id = `${item.date}-${item.title}`;
          const isOpen = expanded === id;
          const badge = getBadge(item);
          const summary = getSummary(item);
          const external = Boolean(item.href?.startsWith("http"));
          return (
            <li key={id}>
              <button type="button" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : id)} className="update-expand-button">
                <span className="mt-0.5 shrink-0 rounded-full bg-sage-tint px-2.5 py-1 text-xs font-medium text-sage tabular-nums">{item.date}</span>
                <span className="min-w-0 flex-1">
                  <span className={cn("update-type-badge", badge.tone)}>{badge.label}</span>
                  <span className="mt-1 block text-sm leading-snug text-ink">{item.title}</span>
                </span>
                <ChevronDown className={cn("mt-1 size-4 shrink-0 text-subtle transition-transform duration-200", isOpen && "rotate-180")} strokeWidth={1.75} />
              </button>
              {isOpen ? (
                <div className="update-expanded">
                  <p className="text-xs leading-relaxed text-muted">{summary}</p>
                  {item.href ? (
                    <a href={item.href} target={external ? "_blank" : undefined} rel={external ? "noreferrer noopener" : undefined} className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-wash px-3 text-xs font-medium text-ink hover:bg-card-hover">
                      前往完整內容 <ArrowUpRight className="size-3.5" />
                    </a>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
