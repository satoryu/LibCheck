import { useEffect, useRef, useState } from 'react';
import { enqueueSnackbar } from 'notistack';
import { BrowserMultiFormatReader } from '@zxing/browser';
import type { IScannerControls } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import FlashOnIcon from '@mui/icons-material/FlashOn';
import FlashOffIcon from '@mui/icons-material/FlashOff';
import KeyboardIcon from '@mui/icons-material/Keyboard';

import { trackIsbnScanSuccess } from '@/analytics/events';
import { interpretScannedBarcode } from '@/presentation/utils/scanInterpreter';
import { stopScannerSafely } from '@/presentation/utils/stopScannerSafely';
import { usePendingScanMutations } from '@/presentation/hooks/usePendingScans';
import { useSearchFlowNavigation } from '@/presentation/hooks/useSearchFlowNavigation';
import { CameraErrorWidget } from '@/presentation/widgets/CameraErrorWidget';
import { CameraPermissionErrorWidget } from '@/presentation/widgets/CameraPermissionErrorWidget';
import { ScanOverlayWidget } from '@/presentation/widgets/ScanOverlayWidget';
import { SubPageAppBar } from '@/presentation/widgets/SubPageAppBar';

type CameraErrorType = 'permission' | 'error';

/**
 * バーコードスキャン画面。
 *
 * `lib/presentation/pages/barcode_scanner_page.dart` の移植。
 * `mobile_scanner` の代わりに `@zxing/browser` を使用する。
 * カメラ起動に失敗した場合はエラー種別に応じたウィジェットを表示する。
 */
export function BarcodeScannerPage(): JSX.Element {
  const { toIsbnInput, toResult } = useSearchFlowNavigation();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const isProcessingRef = useRef(false);
  // ISBN以外のバーコード（価格コード等）を読んだ際の通知をスロットルするための時刻。
  const lastNonIsbnNoticeRef = useRef(0);
  // オフライン保留（#144）は遷移せずスキャンを継続するため、同じバーコードを
  // 毎フレーム読み続ける。同一 ISBN の連続保留・連続通知をスロットルする。
  const lastOfflineQueueRef = useRef({ isbn: '', at: 0 });
  const { add: addPendingScan } = usePendingScanMutations();

  const [errorType, setErrorType] = useState<CameraErrorType | null>(null);
  const [isFlashOn, setIsFlashOn] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const goManualInput = (): void => {
    toIsbnInput();
  };

  const stopCamera = (): void => {
    if (controlsRef.current !== null) {
      stopScannerSafely(controlsRef.current);
      controlsRef.current = null;
    }
  };

  useEffect(() => {
    let cancelled = false;
    isProcessingRef.current = false;

    const handleDecoded = (rawValue: string): void => {
      if (isProcessingRef.current) return;
      const interpretation = interpretScannedBarcode(rawValue);
      if (interpretation.kind === 'isbn') {
        // オフライン中は検索できないため、保留キューに入れてスキャンを継続する
        // （#144）。useOnlineStatus の値は effect のクロージャに固定されて
        // しまうため、デコード時点の navigator.onLine を直接参照する。
        if (!navigator.onLine) {
          const now = Date.now();
          if (
            lastOfflineQueueRef.current.isbn === interpretation.isbn &&
            now - lastOfflineQueueRef.current.at < 3000
          ) {
            return;
          }
          lastOfflineQueueRef.current = { isbn: interpretation.isbn, at: now };
          navigator.vibrate?.(50);
          addPendingScan({ isbn: interpretation.isbn, scannedAt: new Date() })
            .then((updated) => {
              enqueueSnackbar(
                `オフラインのため保留しました（${updated.length}件）`,
                { variant: 'info' },
              );
            })
            .catch(() => {
              enqueueSnackbar('保留リストへの保存に失敗しました', {
                variant: 'warning',
              });
            });
          return;
        }
        isProcessingRef.current = true;
        // 計測（#169）は遷移の直前・ガードの内側で行う。zxing は同じコードを
        // 毎フレーム読むため、このガードの外に置くと二重計測になる。
        // オフライン保留パス（上）では送らない（送信できないうえ、スロットル
        // 間隔を超えると同じ ISBN で複数回発火し得るため）。
        trackIsbnScanSuccess();
        navigator.vibrate?.(50);
        stopCamera();
        toResult(interpretation.isbn, 'scan');
        return;
      }
      // ISBN以外（日本の書籍下段の価格・分類コード `192…` 等）を読み取った場合。
      // 読み取りは継続したまま、上段のISBNバーコードを映すよう促す。
      // 同じコードを毎フレーム読むため、通知は一定間隔に絞る。
      const now = Date.now();
      if (now - lastNonIsbnNoticeRef.current > 3000) {
        lastNonIsbnNoticeRef.current = now;
        enqueueSnackbar('ISBNのバーコード（978で始まる上段）を映してください', {
          variant: 'info',
        });
      }
    };

    const startCamera = async (): Promise<void> => {
      const mediaDevices = navigator.mediaDevices;
      // jsdom などで mediaDevices が存在しない場合はエラー表示にフォールバックする。
      if (
        mediaDevices === undefined ||
        typeof mediaDevices.getUserMedia !== 'function'
      ) {
        if (!cancelled) setErrorType('error');
        return;
      }
      try {
        const video = videoRef.current;
        if (video === null) return;
        // 書籍のISBNバーコードはEAN-13。対象フォーマットをEAN-13に絞ることで
        // フレーム毎のデコード負荷を下げて認識を速め、TRY_HARDERで斜めや
        // 低解像度のカメラ映像でも読み取りやすくする。
        const hints = new Map<DecodeHintType, unknown>();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13]);
        hints.set(DecodeHintType.TRY_HARDER, true);
        const reader = new BrowserMultiFormatReader(hints);
        const controls = await reader.decodeFromVideoDevice(
          undefined,
          video,
          (result) => {
            if (result) {
              handleDecoded(result.getText());
            }
          },
        );
        if (cancelled) {
          stopScannerSafely(controls);
          return;
        }
        controlsRef.current = controls;
      } catch (e) {
        if (cancelled) return;
        const name = (e as { name?: string }).name;
        if (name === 'NotAllowedError') {
          setErrorType('permission');
        } else {
          setErrorType('error');
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  const retryCamera = (): void => {
    setErrorType(null);
    setIsFlashOn(false);
    setAttempt((a) => a + 1);
  };

  const toggleFlash = async (): Promise<void> => {
    const controls = controlsRef.current;
    // トーチ非対応端末では switchTorch が存在しない。その場合に state を更新
    // すると、実際には切り替わっていないのにアイコンだけ点灯してしまうため、
    // 切り替えに成功したときのみ state を更新する。
    if (controls?.switchTorch === undefined) return;
    const next = !isFlashOn;
    try {
      await controls.switchTorch(next);
      setIsFlashOn(next);
    } catch {
      // best-effort: torch may be unsupported or fail at runtime
    }
  };

  if (errorType === 'permission') {
    return (
      <Box sx={{ minHeight: '100vh' }}>
        <SubPageAppBar title="バーコードスキャン" />
        <CameraPermissionErrorWidget
          onRetry={retryCamera}
          onManualInput={goManualInput}
        />
      </Box>
    );
  }

  if (errorType === 'error') {
    return (
      <Box sx={{ minHeight: '100vh' }}>
        <SubPageAppBar title="バーコードスキャン" />
        <CameraErrorWidget
          onRetry={retryCamera}
          onManualInput={goManualInput}
        />
      </Box>
    );
  }

  return (
    <Box
      sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}
    >
      <SubPageAppBar
        title="バーコードスキャン"
        trailing={
          <IconButton
            color="inherit"
            aria-label="flash"
            onClick={() => {
              void toggleFlash();
            }}
          >
            {isFlashOn ? <FlashOnIcon /> : <FlashOffIcon />}
          </IconButton>
        }
      />
      <Box sx={{ position: 'relative', flex: 1, backgroundColor: '#000' }}>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
        <ScanOverlayWidget />
      </Box>
      <Box sx={{ p: 2 }}>
        <Button
          variant="outlined"
          startIcon={<KeyboardIcon />}
          onClick={goManualInput}
          sx={{ width: '100%' }}
        >
          ISBNを手動入力する
        </Button>
      </Box>
    </Box>
  );
}
