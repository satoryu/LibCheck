import { describe, expect, test } from 'vitest';
import { screen, within } from '@testing-library/react';

import { renderWithProviders } from '@/test/testUtils';
import { AppBottomNavigation } from '@/presentation/widgets/AppBottomNavigation';

/** 選択中のタブのラベル。MUI は選択中の項目に Mui-selected を付ける。 */
function selectedTabLabels(): string[] {
  const nav = screen.getByRole('navigation');
  return within(nav)
    .getAllByRole('button')
    .filter((button) => button.classList.contains('Mui-selected'))
    .map((button) => button.textContent ?? '');
}

describe('AppBottomNavigation', () => {
  test('タブのパスでは、そのタブが選択中になる', () => {
    renderWithProviders(<AppBottomNavigation />, { route: '/history' });

    expect(selectedTabLabels()).toEqual(['履歴']);
  });

  test('どのタブにも当たらないパスでは、選択中のタブが無い', () => {
    renderWithProviders(<AppBottomNavigation />, { route: '/result/9784003101018' });

    expect(selectedTabLabels()).toEqual([]);
  });
});
