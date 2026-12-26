import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POLLING_INTERVAL, useLiveGame } from './useLiveGame';
import { useTodayGamesJST } from './useTodayGamesJST';

const fetchMock = vi.fn<(url: string) => Promise<Response>>();

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-07-02T03:00:00Z') });
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  fetchMock.mockReset();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

function feed(gamePk: number, abstractGameState = 'Live', detailedState = 'In Progress') {
  return Response.json({
    gamePk,
    gameData: {
      teams: { away: { name: 'A' }, home: { name: 'B' } },
      status: { abstractGameState, detailedState },
    },
    liveData: { linescore: { teams: { away: {}, home: {} } }, plays: {} },
  });
}

describe('useLiveGame', () => {
  it('切り替える前の試合の応答が遅れて届いても、表示も取得も元に戻らない', async () => {
    let resolveFirst!: (r: Response) => void;
    fetchMock.mockImplementation(url =>
      url.includes('/game/1/') ? new Promise(resolve => { resolveFirst = resolve; }) : Promise.resolve(feed(2)),
    );
    const { result, rerender } = renderHook(({ pk }) => useLiveGame(pk), { initialProps: { pk: 1 } });
    rerender({ pk: 2 });
    await advance(0);
    expect(result.current.live?.gamePk).toBe(2);

    resolveFirst(feed(1));
    await advance(POLLING_INTERVAL * 2);
    expect(result.current.live?.gamePk).toBe(2);
    expect(fetchMock.mock.calls.filter(([url]) => url.includes('/game/1/'))).toHaveLength(1);
  });

  it('切り替えた直後に前の試合のスコアを残さない', async () => {
    fetchMock.mockImplementation(url => (url.includes('/game/1/') ? Promise.resolve(feed(1)) : new Promise(() => {})));
    const { result, rerender } = renderHook(({ pk }) => useLiveGame(pk), { initialProps: { pk: 1 } });
    await advance(0);
    expect(result.current.live?.gamePk).toBe(1);
    rerender({ pk: 2 });
    expect(result.current.live).toBeNull();
  });

  it('短縮で終わった試合は取得を止める', async () => {
    fetchMock.mockImplementation(async () => feed(1, 'Final', 'Completed Early: Rain'));
    renderHook(() => useLiveGame(1));
    await advance(POLLING_INTERVAL * 5);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('見えていないタブでは取得せず、表示されたら再開する', async () => {
    fetchMock.mockImplementation(async () => feed(1));
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    renderHook(() => useLiveGame(1));
    await advance(POLLING_INTERVAL * 5);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    hidden.mockReturnValue(false);
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await advance(POLLING_INTERVAL);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('失敗が続いたら止まり、再試行で復帰する', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const { result } = renderHook(() => useLiveGame(1));
    await advance(60_000);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(result.current.error).toContain('再試行してください');

    fetchMock.mockImplementation(async () => feed(1));
    act(() => result.current.retry());
    await advance(0);
    expect(result.current.error).toBeNull();
    expect(result.current.live?.gamePk).toBe(1);
  });
});

describe('useTodayGamesJST', () => {
  const schedule = (gamePk: number) =>
    Response.json({
      dates: [{
        games: [{
          gamePk,
          gameDate: '2026-07-02T02:00:00Z',
          teams: { away: { team: { name: 'A' } }, home: { team: { name: 'B' } } },
          status: { abstractGameState: 'Live', detailedState: 'In Progress' },
        }],
      }],
    });

  it('取得に失敗したら「試合なし」ではなくエラーにする', async () => {
    fetchMock.mockImplementation(async url =>
      url.includes('2026-07-01') ? new Response('', { status: 503 }) : Response.json({ dates: [] }),
    );
    const { result } = renderHook(() => useTodayGamesJST());
    await advance(0);
    expect(result.current.isLoading).toBe(true);
    expect(result.current.error).toContain('2/3回目');
    await advance(20_000);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toContain('503');
  });

  it('前日と当日の両方に同じ試合があっても1件にする', async () => {
    fetchMock.mockImplementation(async () => schedule(7));
    const { result } = renderHook(() => useTodayGamesJST());
    await advance(0);
    expect(result.current.games.map(g => g.gamePk)).toEqual([7]);
    expect(result.current.error).toBeNull();
  });
});
