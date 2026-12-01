/**
 * `virtual:site-updates`：打包時由 `scripts/site-updates-plugin.mjs` 從 git 歷史產生
 * 的「最近動態」清單（見 src/components/recent-updates.tsx）。
 */
declare module "virtual:site-updates" {
  export type SiteUpdateType = "筆記" | "分享" | "文章" | "更新";

  export interface SiteUpdate {
    /** `MM-DD`，以台灣時間計算 */
    date: string;
    type: SiteUpdateType;
    /** commit 標題（已去掉 feat: / fix: 這類前綴） */
    title: string;
    /** GitHub 上的 commit 頁 */
    href?: string;
  }

  export const SITE_UPDATES: SiteUpdate[];
}
