import { describe, expect, it } from 'vitest';
import type { MLBLiveGameResponse, PlayerStats } from './types';
import {
  extractGameList,
  filterGamesToJstDate,
  getGameStage,
  getStatusText,
  mapLiveGameData,
  translatePlateResult,
} from './utils';

describe('translatePlateResult', () => {
  it.each([
    ['single', 'Mookie Betts singles on a line drive to center fielder Myles Straw.', '中安', true],
    ['double', 'X hits a ground-rule double (12) on a fly ball to right fielder Y.', '右二', true],
    ['home_run', 'X hits a grand slam (3) to left field.', '本', true],
    ['field_out', 'X grounds out, shortstop Bobby Witt Jr. to first baseman Vinnie Pasquantino.', '遊ゴロ', false],
    ['field_out', 'X pops out to second baseman Y.', '二飛', false],
    ['field_out', 'X lines out sharply to third baseman Y.', '三直', false],
    ['force_out', 'X grounds into a force out, third baseman Y to second baseman Z.', '三ゴロ', false],
    ['grounded_into_double_play', 'X grounds into a double play, shortstop Y to second baseman Z to first baseman W.', '遊併殺', false],
    ['strikeout', 'X called out on strikes.', '見三振', false],
    ['strikeout', 'X strikes out swinging.', '空三振', false],
    ['sac_fly', 'X out on a sacrifice fly to center fielder Y. Z scores.', '犠飛', false],
    ['intent_walk', 'Y intentionally walks X.', '敬遠', false],
  ])('%s: %s', (eventType, description, result, isHit) => {
    expect(translatePlateResult(eventType, description)).toEqual({ result, isHit });
  });

  it('打席の結果でないものは含めない', () => {
    expect(translatePlateResult('caught_stealing_2b', 'X caught stealing 2nd base.')).toBeNull();
    expect(translatePlateResult(undefined)).toBeNull();
  });
});

describe('試合の状態', () => {
  it.each([
    ['Preview', 'Scheduled', 'preview', '未開始'],
    ['Live', 'Warmup', 'preview', '未開始'],
    ['Preview', 'Delayed Start: Rain', 'preview', '開始遅延'],
    ['Live', 'In Progress', 'live', '試合中'],
    ['Live', 'Manager challenge: Tag play', 'live', '試合中'],
    ['Live', 'Delayed: Rain', 'live', '中断中'],
    ['Final', 'Completed Early: Rain', 'final', '試合終了'],
    ['Final', 'Postponed', 'final', '延期'],
  ])('%s / %s', (abstractGameState, detailedState, stage, text) => {
    expect(getGameStage({ abstractGameState, detailedState })).toBe(stage);
    expect(getStatusText({ abstractGameState, detailedState })).toBe(text);
  });
});

describe('filterGamesToJstDate', () => {
  it('JSTの0時を境に分ける', () => {
    const game = (gamePk: number, gameDate: string) => ({
      gamePk,
      gameDate,
      teams: { away: { team: { name: 'Athletics' } }, home: { team: { name: 'Seattle Mariners' } } },
      status: { abstractGameState: 'Preview', detailedState: 'Scheduled' },
    });
    const games = extractGameList({
      dates: [{ games: [game(1, '2026-07-01T14:59:00Z'), game(2, '2026-07-01T15:00:00Z'), game(3, '2026-07-02T15:00:00Z')] }],
    });
    expect(filterGamesToJstDate(games, '2026-07-02').map(g => g.gamePk)).toEqual([2]);
    expect(games[0].awayName).toBe('アスレチックス');
  });
});

describe('mapLiveGameData', () => {
  function liveData(batter: Partial<PlayerStats>, pitcher: Partial<PlayerStats> = {}): MLBLiveGameResponse {
    return {
      gamePk: 1,
      gameData: {
        game: { type: 'R' },
        teams: { away: { name: 'Los Angeles Dodgers' }, home: { name: 'New York Yankees' } },
        status: { abstractGameState: 'Live', detailedState: 'In Progress' },
      },
      liveData: {
        // 3アウト直後: 表示は次の裏に移っているが、currentPlay は表の最後の打席のまま
        linescore: { currentInning: 3, inningHalf: 'Bottom', teams: { away: { runs: 2 }, home: {} } },
        plays: {
          currentPlay: {
            matchup: { batter: { id: 10, fullName: 'Shohei Ohtani' }, pitcher: { id: 20, fullName: 'Gerrit Cole' } },
            count: { balls: 1, strikes: 2, outs: 0 },
          },
          allPlays: [
            { about: { isComplete: true }, result: { eventType: 'single', description: 'singles to left fielder X.' }, matchup: { batter: { id: 10 } } },
            { about: { isComplete: true }, result: { eventType: 'walk' }, matchup: { batter: { id: 99 } } },
            { about: { isComplete: false }, result: {}, matchup: { batter: { id: 10 } } },
          ],
        },
        boxscore: {
          teams: {
            away: { players: { ID10: { person: { id: 10, fullName: '' }, stats: {}, ...batter } } },
            home: { players: { ID20: { person: { id: 20, fullName: '' }, stats: {}, ...pitcher } } },
          },
        },
      },
    };
  }

  it('攻守の表示がずれていても、打者と投手の成績を出す', () => {
    const game = mapLiveGameData(
      liveData(
        { stats: { batting: { hits: 1, atBats: 2 } }, seasonStats: { batting: { hits: 29, atBats: 98 } } },
        {
          stats: { pitching: { earnedRuns: 1, inningsPitched: '2.1', pitchesThrown: 40, battersFaced: 10 } },
          seasonStats: { pitching: { earnedRuns: 9, inningsPitched: '27.2' } },
        },
      ),
    );
    expect(game.batterStats).toEqual({ avg: '.300', hits: 1, atBats: 2 });
    expect(game.pitcherStats).toEqual({ pitchCount: 40, battersFaced: 10, era: '3.00' });
    expect(game.batterGameLog).toEqual([{ result: '左安', isHit: true }]);
    expect(game.batterName).toBe('大谷 翔平');
  });

  it('打率10割を .000 にしない', () => {
    const game = mapLiveGameData(liveData({ stats: { batting: { hits: 1, atBats: 1 } } }));
    expect(game.batterStats?.avg).toBe('1.000');
  });

  it('ポストシーズンの成績が無ければ、シーズンの成績を使う', () => {
    const data = liveData({ seasonStats: { batting: { hits: 3, atBats: 10 } } });
    data.gameData.game = { type: 'W' };
    expect(mapLiveGameData(data).batterStats?.avg).toBe('.300');
  });
});
