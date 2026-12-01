import { ArrowUpRight } from "lucide-react";
import { updates as curatedUpdates } from "@/data/site";
import { SITE_UPDATES } from "virtual:site-updates";

type UpdateType = "筆記" | "分享" | "文章" | "更新";

export type UpdateItem = {
  date: string;
  type: UpdateType;
  title: string;
  href?: string;
};

/** 最後手段：打包時既拿不到 git 歷史、也抓不到 GitHub，才用這份手寫的策展清單，區塊永遠不會空。 */
const curated: UpdateItem[] = curatedUpdates.map((item) => ({
  date: item.date,
  type: (item.type as UpdateType) ?? "更新",
  title: item.title,
  href: item.href,
}));

/**
 * 清單在「打包時」就從 git 歷史產生（scripts/site-updates-plugin.mjs），
 * 所以正式站看到的一定是這次部屬的 commit——不再在瀏覽器裡即時打 GitHub API
 * （未登入每小時只有 60 次，被限流時整個區塊會退回幾個月前的舊清單）。
 */
const items: UpdateItem[] = SITE_UPDATES.length > 0 ? SITE_UPDATES : curated;

export function RecentUpdates() {
  return (
    <section aria-label="最近動態">
      <p className="text-xs font-medium tracking-wide text-subtle">最近動態</p>
      <ul className="mt-3 flex flex-col gap-2">
        {items.map((item) => {
          const inner = (
            <>
              <span className="mt-0.5 shrink-0 rounded-full bg-sage-tint px-2.5 py-1 text-xs font-medium text-sage">
                {item.date}
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-xs text-subtle">{item.type}</span>
                <span className="mt-0.5 block text-sm leading-snug text-ink">{item.title}</span>
              </span>
              {item.href ? (
                <ArrowUpRight className="mt-1 size-4 shrink-0 text-subtle" strokeWidth={1.75} />
              ) : null}
            </>
          );
          return (
            <li key={`${item.date}-${item.title}`}>
              {item.href ? (
                <a
                  href={item.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex min-h-12 items-start gap-3 rounded-2xl border border-line bg-card/80 px-4 py-3 transition-colors duration-200 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                  {inner}
                </a>
              ) : (
                <div className="flex min-h-12 items-start gap-3 rounded-2xl border border-line bg-card/80 px-4 py-3">
                  {inner}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
