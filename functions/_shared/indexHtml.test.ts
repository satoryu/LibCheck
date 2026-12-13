import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * トップページ `/` の `<head>`（index.html、#197）の検証。
 *
 * middleware は `/` の `<head>` を書き換えないため、検索結果に出る title・description は
 * index.html の値がそのまま使われる。アプリの機能（ISBN で複数の図書館の予約可否を確認）に
 * 合う文になっていること、アプリにない機能（キーワードでの蔵書検索）を連想させないことを確かめる。
 */
const html = readFileSync(path.resolve(__dirname, '../../index.html'), 'utf-8');
const doc = new DOMParser().parseFromString(html, 'text/html');

const TITLE = 'LibCheck — ISBNで複数の図書館の予約可否を確認できるアプリ';
const DESCRIPTION =
  '本のバーコード（ISBN）を読み取るだけで、登録した複数の図書館で借りられるか・予約できるかを一度に確認できる無料アプリ。全国47都道府県の図書館に対応しています。';

const meta = (selector: string) => doc.querySelector(selector)?.getAttribute('content');

describe('index.html の <head>（#197）', () => {
  it('title と og:title が承認済みの文', () => {
    expect(doc.title).toBe(TITLE);
    expect(meta('meta[property="og:title"]')).toBe(TITLE);
  });

  it('description・og:description・JSON-LD の description が承認済みの文でそろっている', () => {
    expect(meta('meta[name="description"]')).toBe(DESCRIPTION);
    expect(meta('meta[property="og:description"]')).toBe(DESCRIPTION);
    const jsonLd = JSON.parse(
      doc.querySelector('script[type="application/ld+json"]')?.textContent ?? '{}',
    );
    expect(jsonLd.description).toBe(DESCRIPTION);
  });

  it('アプリにない機能を連想させる「蔵書をかんたん検索」「蔵書検索」を使わない', () => {
    const head = doc.head.innerHTML;
    expect(head).not.toContain('かんたん検索');
    expect(head).not.toContain('蔵書検索');
  });

  it('所有権確認タグ（google-site-verification）を残している', () => {
    expect(doc.querySelector('meta[name="google-site-verification"]')).not.toBeNull();
  });
});
