/**
 * 使い方ガイド（#184）の一覧。#197 で、検索される語（ISBN・横断）に合わせて見出しを変えた。本文は静的ページ `public/guide/{slug}.html`。
 *
 * トップ・市区町村ページからのリンクを、配信 HTML（functions/_shared/regionPageHtml.js）と
 * SPA の両方でここから作る。Functions からも import するため `@/` エイリアスは使わない。
 * ページを足したら `public/guide/` に HTML を追加すること（sitemap は HTML の
 * ファイル一覧から生成され、テストで一覧とファイルの一致を確認している）。
 */

export interface GuidePage {
  slug: string;
  /** ページの h1 と同じ。リンクの文言にも使う。 */
  title: string;
  /** リンクに添える一言。 */
  summary: string;
}

export const GUIDE_PAGES: readonly GuidePage[] = [
  {
    slug: 'bookstore',
    title: '本屋で見つけた本が、図書館で借りられるか調べる',
    summary: '買う前に、近くの図書館にあるかをその場で確かめる',
  },
  {
    slug: 'barcode',
    title: '図書館の本を ISBN で調べる — バーコードを読むだけで予約可否がわかる',
    summary: 'ISBN の読み取り方と、結果の見方',
  },
  {
    slug: 'nearby-libraries',
    title: '複数の図書館を ISBN で横断して調べる — 近くの図書館をまとめて登録',
    summary: '自宅と職場の近くなど、市区町村をまたいで一度に調べる',
  },
];

/**
 * ガイドへのリンク先。拡張子なしの URL は本番の Pages にしか存在せずローカルの
 * Vite では 404 になるため `.html` 付きにする（本番は 308 で拡張子なしへ転送）。
 */
export function guideHref(slug: string): string {
  return `/guide/${slug}.html`;
}
