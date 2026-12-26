import { useState, useEffect, useCallback } from 'react';
import type { GameListItem, MLBScheduleResponse } from '../lib/types';
import { fetchMLBData } from '../services/api';
import { toJstDateStr, addDays, filterGamesToJstDate, extractGameList } from '../lib/utils';

const MAX_RETRY_ATTEMPTS = 3;
const RETRY_BASE_DELAY = 5000;

async function fetchGamesOfJstDate(now: Date): Promise<GameListItem[]> {
  const today = toJstDateStr(now);
  const yesterday = toJstDateStr(addDays(now, -1));

  // 日程APIの日付は現地（米国）基準なので、日本の「今日」の試合は前日と当日の両方に分かれる。
  // 片方だけ取れた一覧は試合が欠けているため、どちらかが失敗したら全体を失敗として扱う。
  const schedules = await Promise.all(
    [yesterday, today].map(date =>
      fetchMLBData<MLBScheduleResponse>(`/api/v1/schedule?sportId=1&date=${date}`),
    ),
  );

  const games = filterGamesToJstDate(schedules.flatMap(extractGameList), today);
  return Array.from(new Map(games.map(game => [game.gamePk, game])).values());
}

export function useTodayGamesJST() {
  const [games, setGames] = useState<GameListItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [retrySignal, setRetrySignal] = useState(0);

  const retry = useCallback(() => {
    setRetrySignal(s => s + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadGames = async () => {
      setIsLoading(true);
      setError(null);

      for (let attempt = 1; attempt <= MAX_RETRY_ATTEMPTS; attempt++) {
        try {
          const loaded = await fetchGamesOfJstDate(new Date());
          if (cancelled) return;
          setGames(loaded);
          setError(null);
          break;
        } catch (e) {
          if (cancelled) return;
          const message = e instanceof Error ? e.message : '';
          console.error(`Attempt ${attempt} failed:`, e);

          if (attempt === MAX_RETRY_ATTEMPTS) {
            setError(`試合一覧の取得に失敗しました。ネットワークをご確認のうえ、再試行してください。${message}`);
            break;
          }
          setError(`試合一覧の取得に失敗しました（${attempt + 1}/${MAX_RETRY_ATTEMPTS}回目リトライ中）。${message}`);
          await new Promise(resolve => setTimeout(resolve, RETRY_BASE_DELAY * 2 ** (attempt - 1)));
          if (cancelled) return;
        }
      }
      setIsLoading(false);
    };

    loadGames();

    return () => {
      cancelled = true;
    };
  }, [retrySignal]);

  return { games, error, isLoading, retry };
}
