import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

/** 結果画面の `?source=`。どの画面から結果に来たか。 */
export type SearchSource = 'scan' | 'isbn';

export interface SearchFlowNavigation {
  toScan(): void;
  toIsbnInput(): void;
  toResult(isbn: string, source: SearchSource): void;
}

/**
 * 検索フロー（スキャン・ISBN入力・検索結果）内の移動（#199）。
 *
 * すべて今の履歴エントリを置き換える（replace）。何冊続けて調べても履歴が
 * 積み重ならず、「＜」やブラウザの「戻る」が1回で起点（ホーム・検索履歴）に戻る。
 * 検索フローに入る遷移（ホーム・検索履歴から）はこのフックを使わず push する。
 */
export function useSearchFlowNavigation(): SearchFlowNavigation {
  const navigate = useNavigate();

  return useMemo(
    () => ({
      toScan: () => navigate('/scan', { replace: true }),
      toIsbnInput: () => navigate('/isbn-input', { replace: true }),
      toResult: (isbn, source) =>
        navigate(`/result/${isbn}?source=${source}`, { replace: true }),
    }),
    [navigate],
  );
}
