# #199 タスク

## 0. 準備

- [x] Issue #199 を作る
- [x] ブランチ `feature/199-search-flow-navigation` を作る
- [x] requirements / design / tasks を書く
- [x] ユーザーの承認をもらう（2026-12-27）

## 1. 検索フロー内の移動を replace にする（FR1〜FR4）

- [x] 失敗するテストを書く: 結果画面の「別の本をスキャンする」「別の本を検索する」のあと、戻ると起点に戻る
- [x] 失敗するテストを書く: ISBN入力画面の検索とスキャンへの移動のあと、戻ると起点に戻る
- [x] 失敗するテストを書く: スキャン画面の読み取り成功のあと、戻ると起点に戻る
- [x] `useSearchFlowNavigation` を作り、3画面の遷移を置き換える
- [x] ホームと検索履歴からの遷移が push のままであることをテストで確かめる

## 2. 下部メニューを切り出す（NFR1）

- [x] `AppBottomNavigation` を作り、`AppShell` から `TABS`・`resolveCurrentIndex` を移す
- [x] `AppShell` の既存テストが通ることを確かめる
- [x] 失敗するテストを書く: どのタブにも当たらないパスでは選択中のタブが無い

## 3. 検索結果画面に下部メニューを出す（FR5〜FR7、NFR2）

- [x] 失敗するテストを書く: ログイン中の結果画面に下部メニューがあり、「履歴」で `/history` に移る
- [x] 失敗するテストを書く: 未ログインの結果画面とスキャン画面には下部メニューが無い
- [x] `BookSearchResultPage` に下部メニューと下余白を足す

## 4. 確認

- [x] `npm test`
- [x] `npx tsc -b`
- [x] `npm run build`
- [x] ブラウザ（Playwright、390×844）で AC1〜AC8 を確かめる。スキャンは擬似カメラで行い、直接 URL を開く場合も含める

## 5. PR・レビュー・リリース

- [x] PR を作る
- [x] セルフレビューを PR に書く
- [x] `scripts/watch-pr.sh <PR> && gh pr merge <PR> --squash --delete-branch`
- [x] デプロイを `gh run watch` で見届ける
- [x] `scripts/smoke.sh` が全項目通る
- [x] 本番で AC を確かめ、結果を PR と Issue に書く
- [x] #197 の `tasks.md` の「6. PR・レビュー・リリース」のチェックを付ける（前回の積み残し）
