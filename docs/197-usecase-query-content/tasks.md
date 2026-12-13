# 実装タスク: 用途を表す検索語に向けて、使い方ガイドとトップページを見直す（#197）

TDD で進める（失敗するテストを先に書く → 実装 → リファクタ）。各タスク完了ごとにチェックする。

## 0. 確認

- [x] requirements / design / 文言の下書き（`content-draft.md`）についてユーザーの承認を得る（2026-12-13、下書きどおりで承認）
- [x] ローカルの `node` が起動することを確認する（2026-12-13、v26.13.1 で起動）

## 1. ガイドの一覧

- [x] `guidePages.test.ts` の期待値を新しい title に変えて失敗させる
- [x] `guidePages.ts` の `title`・`summary` を変えてテストを通す

## 2. ガイドの静的ページ

- [x] `staticGuidePages.test.ts` に、追加する節（h2）の存在と、末尾のリンク文言が `GUIDE_PAGES` と一致することのテストを足して失敗させる
- [x] `barcode.html` を書き直す（head・JSON-LD・パンくず・h1・節の追加・末尾のリンク）
- [x] `nearby-libraries.html` を書き直す（同上）
- [x] `bookstore.html` の末尾のリンク文言を直す
- [x] 禁止語のテストを含め、全部通ることを確認する

## 3. トップページ

- [x] `regionPageHtml.test.ts` の h1 の期待値を変えて失敗させる → `renderTopRootHtml()` を直して通す
- [x] `index.html` の title・og:title・description・og:description・JSON-LD の description を直す（`index.html` を読んで検証するテストがあれば先に期待値を変える）

## 4. sitemap

- [x] sitemap の生成スクリプトを実行し、差分があれば `public/sitemap.xml` を更新する（lastmod は全ページ共通で作られるため（#194）、スクリプトで作り直さず、変えた3ページの lastmod だけを 2026-12-13 に直した）

## 5. 全体確認

- [x] `npm test`・`npx tsc -b`・`npm run build` が通る
- [x] `npm run pages:dev` で、トップと2本のガイドの配信 HTML（`curl`）が AC1〜AC3 を満たすことを確認する
- [x] ブラウザ（スマホ幅）で、トップ（未ログイン）・2本のガイドを**直接 URL を開いて**表示し、崩れがないこと、リンク文言が新しいものになっていることを確認する（Chrome のウィンドウがリサイズできなかったため、Playwright＋システム Chrome で 390×844・新規コンテキスト＝未ログインのコールドロードで確認。横スクロールなし、JS エラーなし）

## 6. PR・レビュー・リリース

- [ ] PR を作成し、セルフレビューを PR に書く
- [ ] `scripts/watch-pr.sh <PR> && gh pr merge <PR> --squash --delete-branch`
- [ ] 本番デプロイを `gh run watch` で見届け、`scripts/smoke.sh` が全部通ることを確認する
- [ ] 本番の配信 HTML で AC1〜AC4 を確認し、結果とリリース日を PR / #197 に記録する
