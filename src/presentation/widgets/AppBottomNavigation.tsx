import { useLocation, useNavigate } from 'react-router-dom';
import { BottomNavigation, BottomNavigationAction, Paper } from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';
import LocalLibraryIcon from '@mui/icons-material/LocalLibrary';
import HistoryIcon from '@mui/icons-material/History';

interface TabDefinition {
  readonly label: string;
  readonly path: string;
  readonly icon: React.ReactNode;
  /** 上部バーに表示するタイトル（AppShell が使う）。 */
  readonly title: string;
}

export const TABS: readonly TabDefinition[] = [
  { label: 'ホーム', path: '/', icon: <HomeIcon />, title: 'LibCheck' },
  { label: '図書館', path: '/library', icon: <LocalLibraryIcon />, title: '登録図書館' },
  { label: '履歴', path: '/history', icon: <HistoryIcon />, title: '検索履歴' },
];

/**
 * 画面下部に固定する下部メニュー（ホーム・図書館・履歴）。
 *
 * ホームのシェル（AppShell）と検索結果画面（#199）で共有する。選択中のタブは
 * 今のパスから決める。`position: fixed` のため、使う側でページに下余白
 * （`pb: 7`）を付ける。
 */
export function AppBottomNavigation(): React.ReactElement {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <Paper
      component="nav"
      aria-label="メインメニュー"
      sx={{ position: 'fixed', bottom: 0, left: 0, right: 0 }}
      elevation={3}
    >
      <BottomNavigation
        showLabels
        value={resolveCurrentIndex(location.pathname)}
        onChange={(_event, newIndex: number) => {
          const tab = TABS[newIndex];
          if (tab) {
            navigate(tab.path);
          }
        }}
      >
        {TABS.map((tab) => (
          <BottomNavigationAction key={tab.path} label={tab.label} icon={tab.icon} />
        ))}
      </BottomNavigation>
    </Paper>
  );
}

/**
 * 今のパスに当たるタブの位置。どのタブにも当たらない（検索結果画面など）ときは
 * null。MUI の BottomNavigation はどの項目の値（位置）とも一致しない値を渡すと、
 * どれも選択状態にしない。
 */
export function resolveCurrentIndex(pathname: string): number | null {
  if (pathname === '/' || pathname === '') {
    return 0;
  }
  if (pathname.startsWith('/library')) {
    return 1;
  }
  if (pathname.startsWith('/history')) {
    return 2;
  }
  return null;
}
