import { useState, useEffect, useCallback } from 'react';
import type { LiveGame, MLBLiveGameResponse } from '../lib/types';
import { fetchMLBData } from '../services/api';
import { mapLiveGameData } from '../lib/utils';

// 配信側のキャッシュが10秒なので、これより短くしても新しいデータは取れない
export const POLLING_INTERVAL = 10_000;
const MAX_RETRY_ATTEMPTS = 3;
const RETRY_BASE_DELAY = 5000;

export function useLiveGame(gamePk?: number) {
  const [live, setLive] = useState<LiveGame | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retrySignal, setRetrySignal] = useState(0);

  // 別の試合に切り替えたとき、前の試合のスコアを残さない
  useEffect(() => {
    setLive(null);
    setError(null);
  }, [gamePk]);

  useEffect(() => {
    if (!gamePk) return;

    let cancelled = false;
    let timer: number | undefined;
    let failures = 0;
    let waitingForVisible = false;

    const load = async () => {
      try {
        const data = await fetchMLBData<MLBLiveGameResponse>(`/api/v1.1/game/${gamePk}/feed/live`);
        if (cancelled) return;
        const mapped = mapLiveGameData(data);
        setLive(mapped);
        setError(null);
        failures = 0;
        if (mapped.stage !== 'final') schedule(POLLING_INTERVAL);
      } catch (e) {
        if (cancelled) return;
        const message = e instanceof Error ? e.message : '';
        console.error('Failed to fetch live game data:', e);

        if (failures < MAX_RETRY_ATTEMPTS) {
          failures++;
          setError(`データ取得に失敗しました（${failures}/${MAX_RETRY_ATTEMPTS}回目リトライ中）。${message}`);
          schedule(RETRY_BASE_DELAY * 2 ** (failures - 1));
        } else {
          setError(`データ取得に失敗しました。ネットワークをご確認のうえ、再試行してください。${message}`);
        }
      }
    };

    const schedule = (delay: number) => {
      timer = window.setTimeout(() => {
        // 見えていないタブでは通信せず、表示されたときに再開する
        if (document.hidden) waitingForVisible = true;
        else load();
      }, delay);
    };

    const handleVisibilityChange = () => {
      if (document.hidden || !waitingForVisible) return;
      waitingForVisible = false;
      load();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    load();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [gamePk, retrySignal]);

  const retry = useCallback(() => {
    setError(null);
    setRetrySignal(s => s + 1);
  }, []);

  return { live, error, retry };
}
