
import type { GameListItem, GameStage, LiveGame, MLBGameStatus, MLBScheduleResponse, MLBLiveGameResponse, PlayerStats, BatterGameLog } from './types';

const TEAM_NAME_MAP_JA: { [key: string]: string } = {
  'Los Angeles Angels': 'ロサンゼルス・エンゼルス',
  'Houston Astros': 'ヒューストン・アストロズ',
  'Athletics': 'アスレチックス',
  'Toronto Blue Jays': 'トロント・ブルージェイズ',
  'Atlanta Braves': 'アトランタ・ブレーブス',
  'Milwaukee Brewers': 'ミルウォーキー・ブルワーズ',
  'St. Louis Cardinals': 'セントルイス・カージナルス',
  'Chicago Cubs': 'シカゴ・カブス',
  'Arizona Diamondbacks': 'アリゾナ・ダイヤモンドバックス',
  'Los Angeles Dodgers': 'ロサンゼルス・ドジャース',
  'San Francisco Giants': 'サンフランシスコ・ジャイアンツ',
  'Cleveland Guardians': 'クリーブランド・ガーディアンズ',
  'Seattle Mariners': 'シアトル・マリナーズ',
  'Miami Marlins': 'マイアミ・マーリンズ',
  'New York Mets': 'ニューヨーク・メッツ',
  'Washington Nationals': 'ワシントン・ナショナルズ',
  'Baltimore Orioles': 'ボルチモア・オリオールズ',
  'San Diego Padres': 'サンディエゴ・パドレス',
  'Philadelphia Phillies': 'フィラデルフィア・フィリーズ',
  'Pittsburgh Pirates': 'ピッツバーグ・パイレーツ',
  'Texas Rangers': 'テキサス・レンジャーズ',
  'Tampa Bay Rays': 'タンパベイ・レイズ',
  'Boston Red Sox': 'ボストン・レッドソックス',
  'Cincinnati Reds': 'シンシナティ・レッズ',
  'Colorado Rockies': 'コロラド・ロッキーズ',
  'Kansas City Royals': 'カンザスシティ・ロイヤルズ',
  'Detroit Tigers': 'デトロイト・タイガース',
  'Minnesota Twins': 'ミネソタ・ツインズ',
  'Chicago White Sox': 'シカゴ・ホワイトソックス',
  'New York Yankees': 'ニューヨーク・ヤンキース',
};

const JAPANESE_PLAYER_KANJI_MAP: { [key: string]: string } = {
  'Shohei Ohtani': '大谷 翔平',
  'Yoshinobu Yamamoto': '山本 由伸',
  'Yusei Kikuchi': '菊池 雄星',
  'Shintaro Fujinami': '藤浪 晋太郎',
  'Kenta Maeda': '前田 健太',
  'Masataka Yoshida': '吉田 正尚',
  'Seiya Suzuki': '鈴木 誠也',
  'Kodai Senga': '千賀 滉大',
  'Yu Darvish': 'ダルビッシュ 有',
  'Shota Imanaga': '今永 昇太',
  'Yuki Matsui': '松井 裕樹',
  'Roki Sasaki': '佐々木 朗希',
  'Tomoyuki Sugano': '菅野 智之',
  'Munetaka Murakami': '村上 宗隆',
  'Kazuma Okamoto': '岡本 和真',
  'Tatsuya Imai': '今井 達也',
};

const FOREIGN_PLAYER_KATAKANA_MAP: { [key: string]: string } = {
  'Mookie Betts': 'ムーキー・ベッツ',
  'Freddie Freeman': 'フレディ・フリーマン',
  'Aaron Judge': 'アーロン・ジャッジ',
  'Gerrit Cole': 'ゲリット・コール',
  'Mike Trout': 'マイク・トラウト',
  'Ronald Acuña Jr.': 'ロナルド・アクーニャ・ジュニア',
  'Corbin Carroll': 'コービン・キャロル',
  'Corey Seager': 'コーリー・シーガー',
  'Marcus Semien': 'マーカス・セミエン',
  'Juan Soto': 'フアン・ソト',
  'Fernando Tatis Jr.': 'フェルナンド・タティス・ジュニア',
  'Bobby Witt Jr.': 'ボビー・ウィット・ジュニア',
  'Bryce Harper': 'ブライス・ハーパー',
  'Trea Turner': 'トレイ・ターナー',
  'Gunnar Henderson': 'ガナー・ヘンダーソン',
  'Adley Rutschman': 'アドリー・ラッチマン',
  'Julio Rodríguez': 'フリオ・ロドリゲス',
  'Clayton Kershaw': 'クレイトン・カーショウ',
  'Justin Verlander': 'ジャスティン・バーランダー',
  'Lars Nootbaar': 'ラーズ・ヌートバー',
  'Teoscar Hernández': 'テオスカー・ヘルナンデス'
};

// 打席結果の eventType と表示。withFielder は「遊ゴロ」のように守備位置を前に付けるもの
const PLATE_RESULTS: { [eventType: string]: { text: string; isHit?: boolean; withFielder?: boolean } } = {
  single: { text: '安', isHit: true, withFielder: true },
  double: { text: '二', isHit: true, withFielder: true },
  triple: { text: '三', isHit: true, withFielder: true },
  home_run: { text: '本', isHit: true },
  walk: { text: '四球' },
  intent_walk: { text: '敬遠' },
  hit_by_pitch: { text: '死球' },
  catcher_interf: { text: '打撃妨害' },
  strikeout: { text: '三振' },
  strikeout_double_play: { text: '三振' },
  strikeout_triple_play: { text: '三振' },
  field_out: { text: 'アウト' },
  force_out: { text: 'ゴロ', withFielder: true },
  fielders_choice_out: { text: 'ゴロ', withFielder: true },
  fielders_choice: { text: '野選' },
  grounded_into_double_play: { text: '併殺', withFielder: true },
  double_play: { text: '併殺', withFielder: true },
  grounded_into_triple_play: { text: '三重殺' },
  triple_play: { text: '三重殺' },
  field_error: { text: '失', withFielder: true },
  sac_fly: { text: '犠飛' },
  sac_fly_double_play: { text: '犠飛' },
  sac_bunt: { text: '犠打' },
  sac_bunt_double_play: { text: '犠打' },
  fan_interference: { text: 'アウト' },
  other_out: { text: 'アウト' },
};

const FIELDER_POSITIONS: { [position: string]: string } = {
  'pitcher': '投',
  'catcher': '捕',
  'first baseman': '一',
  'second baseman': '二',
  'third baseman': '三',
  'shortstop': '遊',
  'left fielder': '左',
  'center fielder': '中',
  'right fielder': '右',
};

const FIELDER_REGEX = new RegExp(Object.keys(FIELDER_POSITIONS).join('|'));

/**
 * 1打席の結果を短い日本語にします。打席の結果でないもの（盗塁死で終わった打席など）は null。
 */
export function translatePlateResult(eventType: string | undefined, description = ''): BatterGameLog | null {
  const plateResult = eventType ? PLATE_RESULTS[eventType] : undefined;
  if (!plateResult) return null;

  const desc = description.toLowerCase();
  let { text, withFielder = false } = plateResult;

  if (text === '三振') {
    if (desc.includes('called out on strikes')) text = '見三振';
    else if (desc.includes('strikes out')) text = '空三振';
  } else if (eventType === 'field_out') {
    if (/\bground/.test(desc)) text = 'ゴロ';
    else if (/\blines? /.test(desc)) text = '直';
    else if (/\b(flies|pops) /.test(desc)) text = '飛';
    withFielder = text !== 'アウト';
  }

  // 「shortstop A to first baseman B」のように並ぶので、最初に出てくる守備位置が打球を処理した野手
  const position = withFielder ? desc.match(FIELDER_REGEX)?.[0] : undefined;
  return { result: (position ? FIELDER_POSITIONS[position] : '') + text, isHit: plateResult.isHit ?? false };
}

/**
 * Translates an English MLB team name to Japanese.
 * @param englishName The English team name from the API.
 * @returns The Japanese team name, or the original name if not found.
 */
export function translateTeamName(englishName: string): string {
    return TEAM_NAME_MAP_JA[englishName] || englishName;
}

/**
 * Translates a player's English name to the correct Japanese format.
 * Japanese players are returned in Kanji.
 * Foreign players are returned in Katakana.
 * @param englishName The English player name from the API.
 * @returns The Japanese name, or the original name if not found in maps.
 */
export function getPlayerNameInJapaneseFormat(englishName: string): string {
    if (JAPANESE_PLAYER_KANJI_MAP[englishName]) {
        return JAPANESE_PLAYER_KANJI_MAP[englishName];
    }
    if (FOREIGN_PLAYER_KATAKANA_MAP[englishName]) {
        return FOREIGN_PLAYER_KATAKANA_MAP[englishName];
    }
    return englishName; // Fallback to original name
}

/**
 * DateオブジェクトからJSTでの'YYYY-MM-DD'形式の文字列を生成します。
 */
export function toJstDateStr(date: Date): string {
  // 'sv-SE'ロケールはYYYY-MM-DD形式を生成します
  return date.toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

/**
 * MLB Stats APIのスケジュールレスポンスから試合リストを抽出します。
 */
export function extractGameList(data: MLBScheduleResponse): GameListItem[] {
  return data.dates.flatMap(dateEntry =>
    dateEntry.games.map(game => ({
      gamePk: game.gamePk,
      awayName: translateTeamName(game.teams.away.team.name),
      homeName: translateTeamName(game.teams.home.team.name),
      statusText: getStatusText(game.status),
      gameDateISO: game.gameDate,
    }))
  );
}

/**
 * 開始日時がJSTの指定日（YYYY-MM-DD）に入る試合だけを残します。
 */
export function filterGamesToJstDate(games: GameListItem[], jstDate: string): GameListItem[] {
  return games.filter(game => toJstDateStr(new Date(game.gameDateISO)) === jstDate);
}

/**
 * Converts an innings pitched string (e.g., "5.1") to total outs.
 * @param ip The innings pitched string.
 * @returns The total number of outs.
 */
function ipToOuts(ip: string | undefined): number {
    if (!ip) return 0;
    const parts = ip.split('.');
    const fullInnings = parseInt(parts[0], 10) || 0;
    const partialInnings = parseInt(parts[1], 10) || 0;
    return (fullInnings * 3) + partialInnings;
}


function formatAverage(hits: number, atBats: number): string {
  if (atBats === 0) return '.000';
  return (hits / atBats).toFixed(3).replace(/^0/, '');
}

/**
 * MLB Stats APIのライブゲームレスポンスをLiveGame型にマッピングします。
 */
export function mapLiveGameData(data: MLBLiveGameResponse): LiveGame {
  const { currentPlay, allPlays = [] } = data.liveData?.plays ?? {};
  const linescore = data.liveData?.linescore;
  const boxscoreTeams = data.liveData?.boxscore?.teams;

  const stage = getGameStage(data.gameData.status);
  const isLive = stage === 'live';
  const isPostseason = ['F', 'D', 'L', 'W'].includes(data.gameData.game?.type ?? '');

  // イニングの切れ目では、表裏の表示と currentPlay の攻守がずれることがあるので、両チームから探す
  const findPlayer = (id: number | undefined): PlayerStats | undefined =>
    boxscoreTeams?.away.players[`ID${id}`] ?? boxscoreTeams?.home.players[`ID${id}`];
  const preGameStatsOf = (player: PlayerStats) =>
    (isPostseason ? player.postseasonStats : undefined) ?? player.seasonStats;

  const batter = currentPlay?.matchup?.batter;
  const pitcher = currentPlay?.matchup?.pitcher;
  const batterBoxscore = isLive ? findPlayer(batter?.id) : undefined;
  const pitcherBoxscore = isLive ? findPlayer(pitcher?.id) : undefined;

  let batterStats: LiveGame['batterStats'] = null;
  if (batterBoxscore) {
    const { hits = 0, atBats = 0 } = batterBoxscore.stats?.batting ?? {};
    const preGame = preGameStatsOf(batterBoxscore)?.batting;
    batterStats = {
      avg: formatAverage((preGame?.hits ?? 0) + hits, (preGame?.atBats ?? 0) + atBats),
      hits,
      atBats,
    };
  }

  let pitcherStats: LiveGame['pitcherStats'] = null;
  if (pitcherBoxscore) {
    const game = pitcherBoxscore.stats?.pitching;
    const preGame = preGameStatsOf(pitcherBoxscore)?.pitching;
    const earnedRuns = (preGame?.earnedRuns ?? 0) + (game?.earnedRuns ?? 0);
    const outs = ipToOuts(preGame?.inningsPitched) + ipToOuts(game?.inningsPitched);
    const eraWithoutOuts = earnedRuns > 0 ? '---' : '0.00';
    pitcherStats = {
      pitchCount: game?.pitchesThrown ?? 0,
      battersFaced: game?.battersFaced ?? 0,
      era: outs === 0 ? eraWithoutOuts : ((earnedRuns * 27) / outs).toFixed(2),
    };
  }

  const batterGameLog = isLive && batter
    ? allPlays
        .filter(play => play.matchup?.batter?.id === batter.id && play.about?.isComplete)
        .map(play => translatePlateResult(play.result?.eventType, play.result?.description))
        .filter(log => log !== null)
    : null;

  const lastCount = currentPlay?.playEvents?.at(-1)?.count ?? currentPlay?.count;
  const inningHalf = linescore?.inningHalf;

  return {
    gamePk: data.gamePk,
    inning: linescore?.currentInning ?? null,
    isTopInning: inningHalf ? inningHalf === 'Top' : null,
    awayName: translateTeamName(data.gameData.teams.away.name),
    homeName: translateTeamName(data.gameData.teams.home.name),
    awayRuns: linescore?.teams?.away?.runs ?? 0,
    homeRuns: linescore?.teams?.home?.runs ?? 0,
    batterName: batter ? getPlayerNameInJapaneseFormat(batter.fullName) : null,
    batterStats,
    batterGameLog,
    pitcherName: pitcher ? getPlayerNameInJapaneseFormat(pitcher.fullName) : null,
    count: isLive
      ? { balls: lastCount?.balls ?? 0, strikes: lastCount?.strikes ?? 0, outs: linescore?.outs ?? 0 }
      : null,
    bases: {
      first: !!linescore?.offense?.first,
      second: !!linescore?.offense?.second,
      third: !!linescore?.offense?.third,
    },
    pitcherStats,
    stage,
    statusText: getStatusText(data.gameData.status),
    lastUpdated: Date.now(),
  };
}

/**
 * 試合が始まる前か、途中か、終わったか。
 * detailedState は「Manager challenge: ...」「Completed Early: Rain」のように種類が多いので、大分類で決めます。
 */
export function getGameStage({ abstractGameState, detailedState }: MLBGameStatus): GameStage {
  if (detailedState === 'Warmup') return 'preview'; // 大分類では Live だが、試合はまだ始まっていない
  switch (abstractGameState) {
    case 'Live':
      return 'live';
    case 'Final':
    case 'Other':
      return 'final';
    default:
      return 'preview';
  }
}

const SPECIAL_STATUS_TEXTS: [prefix: string, text: string][] = [
  ['Delayed Start', '開始遅延'],
  ['Delayed', '中断中'],
  ['Suspended', 'サスペンデッド'],
  ['Postponed', '延期'],
  ['Cancelled', '中止'],
];

const STAGE_TEXTS: Record<GameStage, string> = {
  preview: '未開始',
  live: '試合中',
  final: '試合終了',
};

export function getStatusText(status: MLBGameStatus): string {
  const special = SPECIAL_STATUS_TEXTS.find(([prefix]) => status.detailedState.startsWith(prefix));
  return special?.[1] ?? STAGE_TEXTS[getGameStage(status)];
}

/**
 * Epochミリ秒をJSTのHH:MM:SS形式にフォーマットします。
 */
export function formatTimeInJST(epochMs: number): string {
  const date = new Date(epochMs);
  return date.toLocaleTimeString('ja-JP', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Asia/Tokyo',
  });
}
