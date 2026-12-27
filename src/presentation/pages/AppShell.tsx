import { useLocation, Outlet } from 'react-router-dom';
import { AppBar, Box, Toolbar, Typography } from '@mui/material';
import WifiOffIcon from '@mui/icons-material/WifiOff';

import { useOnlineStatus } from '@/presentation/hooks/useOnlineStatus';
import { usePendingScanProcessor } from '@/presentation/hooks/usePendingScanProcessor';
import { AppBottomNavigation, TABS, resolveCurrentIndex } from '@/presentation/widgets/AppBottomNavigation';
import { AuthButton } from '@/presentation/widgets/AuthButton';

/**
 * 3つのタブ（ホーム・図書館・履歴）を持つシェル。
 *
 * 上部に共通の AppBar（タブごとのタイトル + 右上にアカウント/ログイン）、
 * 下部に BottomNavigation を配置する。`lib/presentation/pages/app_shell.dart`
 * の移植 + 共通上部バーの追加。
 */
export function AppShell(): React.ReactElement {
  const location = useLocation();
  const isOnline = useOnlineStatus();
  // 保留スキャン（#144）の自動検索。タブ配下のどの画面にいても復帰を拾える
  // よう、シェルで1箇所だけマウントする。
  usePendingScanProcessor();

  const currentIndex = resolveCurrentIndex(location.pathname);
  const title = currentIndex === null ? 'LibCheck' : TABS[currentIndex].title;
  // 図書館・履歴タブは #143 でオフライン時も前回取得分を表示できるようにしたため、
  // それがキャッシュであることが分かるようメッセージを補足する。
  const offlineMessage =
    currentIndex === 1 || currentIndex === 2
      ? 'オフラインです。表示中のデータは前回取得時点のものです'
      : 'オフラインです';

  return (
    <Box sx={{ pb: 7, minHeight: '100vh' }}>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            {title}
          </Typography>
          <AuthButton />
        </Toolbar>
        {!isOnline && (
          // オフライン中であることを常時分かるようにする（#145）。都度の
          // エラー表示とは別に、状態として一貫して見える位置に置く。
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 0.5,
              py: 0.5,
              bgcolor: 'warning.main',
              color: 'warning.contrastText',
            }}
          >
            <WifiOffIcon fontSize="small" />
            <Typography variant="caption">{offlineMessage}</Typography>
          </Box>
        )}
      </AppBar>
      <Outlet />
      <AppBottomNavigation />
    </Box>
  );
}
