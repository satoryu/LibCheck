# 設計: 用途を表す検索語に向けて、使い方ガイドとトップページを見直す（#197）

## Architecture Overview

文言を変えるだけで、仕組みは変えない。変更する箇所は、ページが配信される経路ごとに次のとおり。

```mermaid
flowchart LR
  subgraph Pages["Cloudflare Pages（静的配信）"]
    IDX["index.html<br/>title / description / OGP / JSON-LD"]
    G1["public/guide/barcode.html"]
    G2["public/guide/nearby-libraries.html"]
  end
  subgraph Fn["Pages Functions（_middleware.js）"]
    TOP["renderTopRootHtml()<br/>トップの #root に本文を差し込む（h1）"]
    REG["市区町村ページの本文<br/>（ガイドへのリンク）"]
  end
  GP["src/presentation/guide/guidePages.ts<br/>GUIDE_PAGES（title / summary）"]
  SPA["SPA: GuideLinks ウィジェット<br/>（LandingPage・LibraryListPage）"]

  GP --> TOP
  GP --> REG
  GP --> SPA
  IDX -->|"/"| TOP
  G1 -.->|"h1 と GUIDE_PAGES.title の一致をテストで確認"| GP
  G2 -.-> GP
```

- ガイドの h1 は `GUIDE_PAGES.title` と一致することが、テスト（`staticGuidePages.test.ts`）で決まっている。そのため、HTML と `GUIDE_PAGES` を同時に変える。
- リンクの文言（トップ・市区町村ページ・ガイド末尾の「ほかの使い方ガイド」・SPA の `GuideLinks`）は `GUIDE_PAGES` から作られる。ガイド末尾のリンクだけは各 HTML に直接書かれているので、3本すべての HTML を直す（「本屋」ガイドの本文は変えないが、末尾のリンク文言は変わる）。

## Component Design

| ファイル | 変更内容 |
|---|---|
| `index.html` | title・og:title・meta description・og:description・JSON-LD（`SoftwareApplication`）の description を `content-draft.md` の文に変える |
| `functions/_shared/regionPageHtml.js` | `renderTopRootHtml()` の h1 を「LibCheck — 本のバーコードで図書館の予約可否を確認」に変える |
| `functions/_shared/regionPageHtml.test.ts` | h1 の期待値を変える（先にテストを変えて失敗させる） |
| `src/presentation/guide/guidePages.ts` | `barcode`・`nearby-libraries` の `title`・`summary` を変える |
| `src/presentation/guide/guidePages.test.ts` | title の期待値を変える（先に変えて失敗させる） |
| `public/guide/barcode.html` | title・description・og:title・og:description・JSON-LD（パンくずの name・Article の headline / description / dateModified）・パンくずの現在地・h1 を変え、「ISBN で調べるメリット」の節を足す。末尾のリンク文言を変える |
| `public/guide/nearby-libraries.html` | 同上。「一般的な横断検索との違い」の節を足す |
| `public/guide/bookstore.html` | 末尾の「ほかの使い方ガイド」のリンク文言だけ変える |
| `src/presentation/guide/staticGuidePages.test.ts` | 追加した節が入っていることを確かめるテストを足す（h2 の文言で確認）。末尾のリンク文言が `GUIDE_PAGES` と一致することのテストがなければ足す |
| `public/sitemap.xml` | ガイドの `lastmod` が HTML から決まる場合は、スクリプトで作り直す（#193 の CI が作り直し忘れを検知する） |

### 変えないもの

- URL・ページ構成・CSS
- `vite.config.ts` の manifest の `name`（ホーム画面に追加済みの利用者の表示名が変わるため。要件の Constraints を参照）
- `HomePage.tsx`（ログイン後の画面で、検索エンジンには出ない）

## Data Flow

検索エンジンから見た流れは今と同じ。

```mermaid
sequenceDiagram
  participant G as Googlebot
  participant MW as _middleware.js
  participant A as 静的ファイル（Pages）

  G->>MW: GET /
  MW->>A: index.html
  A-->>MW: title / description（変更後）
  MW-->>G: #root に renderTopRootHtml()（h1 変更後・ガイドへのリンク）を差し込んだ HTML

  G->>MW: GET /guide/barcode
  MW->>A: /guide/barcode.html
  A-->>MW: 静的 HTML（変更後）
  MW-->>G: そのまま返す（routeMeta の static）
```

## Domain Models

ドメイン層の変更はない。表示用のデータ `GuidePage`（`slug` / `title` / `summary`）の値だけが変わる。

## 効果の測り方

- リリース日を #197 に記録する。
- リリースから4〜6週間後に、Search Console で次を比べる（比較の相手はリリース前の同じ長さの期間）。
  - `/guide/barcode`・`/guide/nearby-libraries`・`/` の表示回数・クリック数
  - 「isbn」「横断」「アプリ」を含むクエリの表示回数
- #196（市区町村ページの見直し）を同じ時期に出すと効果を見分けにくくなるので、#196 のリリースはこの計測期間と重ねない。

## リスク

- **トップページの title を変えると、指名検索（「libcheck」）の CTR が一時的に変わることがある**。指名検索は title の先頭の「LibCheck」で受けるので、影響は小さいと見ている。
- **「横断検索」で来た人が、キーワード検索を期待してすぐ離れる**。追加する節で、できることとできないこと、代わりの方法を最初に示すことで、誤解したまま登録させない。
