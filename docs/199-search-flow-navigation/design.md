# #199 設計

## Architecture Overview

変更は2つ。

1. **検索フロー内の移動を1つのフックにまとめる。** フック内の遷移はすべて replace にする。各画面は `navigate()` を直接呼ばず、このフックを使う。
2. **下部メニューを `AppShell` から切り出す。** 切り出したコンポーネントをホームのシェルと検索結果画面で共有する。

「＜」の実装（`useBackNavigation`）は変えない。検索フロー内で履歴が積み重ならなくなるので、今の `navigate(-1)` で起点に戻る。

```mermaid
flowchart LR
  Home["ホーム /"] -- push --> Scan["スキャン /scan"]
  Home -- push --> Isbn["ISBN入力 /isbn-input"]
  History["検索履歴 /history"] -- push --> Result["検索結果 /result/:isbn"]
  subgraph flow["検索フロー（1つの履歴エントリを置き換えながら移動）"]
    Scan -- replace --> Result
    Isbn -- replace --> Result
    Isbn -- replace --> Scan
    Scan -- replace --> Isbn
    Result -- replace --> Scan
    Result -- replace --> Isbn
  end
```

### 履歴スタックの変化（AC1）

| 操作 | 変更前 | 変更後 |
| --- | --- | --- |
| ホームで「スキャン」 | `/`, `/scan` | `/`, `/scan` |
| 読み取り成功 | `/`, `/scan`, `/result/A` | `/`, `/result/A` |
| 「別の本をスキャンする」 | `/`, `/scan`, `/result/A`, `/scan` | `/`, `/scan` |
| 読み取り成功 | …, `/scan`, `/result/B` | `/`, `/result/B` |
| 「＜」 | `/scan` に戻る | `/` に戻る |

### 直接開いた場合（AC5）

`useBackNavigation` は `window.history.state.idx` で履歴の有無を判定する。replace では `idx` が変わらないので、`/result/A` を直接開いた（`idx` = 0）あと検索フロー内を何度移動しても `idx` は 0 のままである。そのため「＜」はホームへフォールバックする。

`location.key === 'default'` による判定に変えることはしない。replace でキーが変わるため、直接開いたあとに移動すると「履歴あり」と誤判定し、アプリの外へ戻ってしまう。

## Component Design

### `useSearchFlowNavigation`（新規、`src/presentation/hooks/useSearchFlowNavigation.ts`）

検索フロー内の遷移先と replace を、この1か所に集める。

```ts
export interface SearchFlowNavigation {
  toScan(): void;
  toIsbnInput(): void;
  toResult(isbn: string, source: SearchSource): void;
}

export type SearchSource = 'scan' | 'isbn';
```

- 3つの関数はすべて `navigate(path, { replace: true })` で移動する。
- `toResult` は `/result/${isbn}?source=${source}` を組み立てる。今は呼び出し側2か所で、それぞれクエリ文字列を書いている。

利用箇所（すべて置き換える）:

| ファイル | 今の呼び出し | 変更後 |
| --- | --- | --- |
| `BarcodeScannerPage.tsx` `goManualInput` | `navigate('/isbn-input', { replace: true })` | `toIsbnInput()` |
| `BarcodeScannerPage.tsx` 読み取り成功 | `navigate(\`/result/${isbn}?source=scan\`)` | `toResult(isbn, 'scan')` |
| `IsbnInputPage.tsx` `onSubmit` | `navigate(\`/result/${isbn}?source=isbn\`)` | `toResult(isbn, 'isbn')` |
| `IsbnInputPage.tsx` `navigateToScan` | `navigate('/scan')` | `toScan()` |
| `BookSearchResultPage.tsx` `ScanAnotherButton` | `navigate(isScan ? '/scan' : '/isbn-input')` | `isScan ? toScan() : toIsbnInput()` |

次の遷移は検索フローに入る遷移なので、push のまま変えない。

- `HomePage.tsx` の `/scan`・`/isbn-input` ボタン
- `SearchHistoryPage.tsx` の項目タップ（`/result/${entry.isbn}`）

### `AppBottomNavigation`（新規、`src/presentation/widgets/AppBottomNavigation.tsx`）

`AppShell.tsx` から `TABS`・`resolveCurrentIndex`・`<Paper><BottomNavigation>` を移す。

- 選択中のタブは、今までどおり `location.pathname` から決める。
- `resolveCurrentIndex` は、どのタブにも当たらないパスでは「選択なし」を返す。MUI の `BottomNavigation` で選択なしにするには、`value` にどの `BottomNavigationAction` とも一致しない値を渡す。採用する値は実装時に MUI のドキュメントで確認する。
  - 今は当たらないパスで `0`（ホーム）を返している。ただし `AppShell` の配下には `/`・`/library`・`/history` しか無いので、この変更でホームのシェルの表示は変わらない。
- `AppShell` の上部バーのタイトルも `TABS` から引いている。`TABS` と `resolveCurrentIndex` は新しいファイルから export して、`AppShell` が import する。

### `BookSearchResultPage`

- ログイン済みの本文（`AuthenticatedResult`）を描画するときだけ `<AppBottomNavigation />` を出す。未ログインと復元中は出さない。
- 下部メニューは `position: fixed` なので、そのぶんの下余白をページに付ける（`AppShell` の `pb: 7` と同じ値）。

### `AppShell`

`AppBottomNavigation` を使うように置き換える。上部バーと `usePendingScanProcessor` はそのまま残す。

## Data Flow

```mermaid
sequenceDiagram
  participant U as 利用者
  participant R as 検索結果画面
  participant F as useSearchFlowNavigation
  participant H as ブラウザ履歴
  U->>R: 「別の本をスキャンする」
  R->>F: toScan()
  F->>H: replace(/scan)
  Note over H: [/, /scan]（積み足さない）
  U->>R: 「＜」（SubPageAppBar）
  R->>H: navigate(-1)
  Note over H: [/] ホームに戻る
```

## Domain Models

新しいドメインモデルは無い。presentation 層だけの変更である。

- `SearchSource = 'scan' | 'isbn'`: 結果画面の `?source=` と同じ値。結果画面は今も `source === 'scan'` を文字列で比較している。型はフックから export するが、結果画面のクエリ解析は変えない。

## テスト方針

- `useSearchFlowNavigation`: 単体テストは書かない。中身は `navigate` の薄い包みで、振る舞いは画面のテストで確かめる。
- 画面テスト（`createMemoryRouter` で履歴を持たせて描画する）:
  - `/`, `/result/A?source=scan` の履歴で「別の本をスキャンする」を押す。そのあと `router.navigate(-1)` で戻ると `/` になる（積み足していないことの確認）。
  - ISBN入力画面とスキャン画面の各遷移も、同じ方法で確かめる。
  - スキャン画面の読み取り成功は、既存の `BarcodeScannerPage.test.tsx` のデコーダの差し替えを使う。
- 下部メニュー:
  - ログイン中の結果画面に `navigation` ロールが表示され、選択中のタブが無い。「履歴」を押すと `/history` に移る。
  - 未ログインの結果画面とスキャン画面には表示されない。
  - `AppShell` の既存テストがそのまま通る。
- ブラウザ（Playwright とシステム Chrome、390×844）:
  - AC1〜AC5 を実際の履歴で確かめる。スキャンには擬似カメラを使う。
  - AC8 の表示崩れを確かめる。
  - `/result/<isbn>` を直接開いた場合（未ログイン）も確かめる。
