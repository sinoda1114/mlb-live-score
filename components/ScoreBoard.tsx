import React, { useState, useEffect, useRef } from 'react';
import type { LiveGame } from '../lib/types';
import { formatTimeInJST } from '../lib/utils';
import StatusBadge from './StatusBadge';

interface ScoreBoardProps {
  liveGame: LiveGame | null;
}

/**
 * 消灯から点灯に変わったときだけ true になり、消灯すると戻る。
 * 点滅そのものは CSS アニメーションの回数で終わる。
 */
function useFlashOnLit(isLit: boolean): boolean {
  const wasLit = useRef(isLit);
  const [isFlashing, setIsFlashing] = useState(false);
  useEffect(() => {
    if (!isLit) setIsFlashing(false);
    else if (!wasLit.current) setIsFlashing(true);
    wasLit.current = isLit;
  }, [isLit]);
  return isFlashing;
}

interface DotProps {
  isLit: boolean;
  colorClass: string;
  flashClass: string;
}

const Dot: React.FC<DotProps> = ({ isLit, colorClass, flashClass }) => {
  const isFlashing = useFlashOnLit(isLit);
  return (
    <div
      className={`w-5 h-5 rounded-full transition-colors duration-200 ${isLit ? colorClass : 'bg-slate-700'} ${isFlashing ? flashClass : ''}`}
    ></div>
  );
};

interface CountDotsProps {
  count: number;
  max: number;
  colorClass: string;
  flashClass: string;
}

const CountDots: React.FC<CountDotsProps> = ({ count, max, colorClass, flashClass }) => (
  <div className="flex space-x-1.5">
    {Array.from({ length: max }).map((_, i) => (
      <Dot key={i} isLit={i < count} colorClass={colorClass} flashClass={flashClass} />
    ))}
  </div>
);

interface BasesDisplayProps {
  bases: {
    first: boolean;
    second: boolean;
    third: boolean;
  };
}

const Base: React.FC<{ isOccupied: boolean; 'aria-label': string }> = ({ isOccupied, 'aria-label': ariaLabel }) => {
  const isFlashing = useFlashOnLit(isOccupied);
  const baseClasses = "w-6 h-6 transform rotate-45 transition-colors duration-200";
  const occupiedClasses = "bg-yellow-400";
  const emptyClasses = "bg-slate-600 border-2 border-slate-500";
  const animationClass = isFlashing ? 'animate-flash-yellow' : '';

  return (
    <div className={`${baseClasses} ${isOccupied ? occupiedClasses : emptyClasses} ${animationClass}`} role="img" aria-label={ariaLabel}></div>
  );
};

const BasesDisplay: React.FC<BasesDisplayProps> = ({ bases }) => {
  return (
    <div className="relative w-24 h-24" aria-label="Bases">
      <div className="absolute top-1 left-1/2 -translate-x-1/2">
        <Base isOccupied={bases.second} aria-label={`Second base: ${bases.second ? 'occupied' : 'empty'}`} />
      </div>
      <div className="absolute top-1/2 left-1 -translate-y-1/2">
        <Base isOccupied={bases.third} aria-label={`Third base: ${bases.third ? 'occupied' : 'empty'}`} />
      </div>
      <div className="absolute top-1/2 right-1 -translate-y-1/2">
        <Base isOccupied={bases.first} aria-label={`First base: ${bases.first ? 'occupied' : 'empty'}`} />
      </div>
    </div>
  );
};


const AtBatIndicator = () => (
    <span className="mx-1 text-xs font-bold text-yellow-400 animate-pulse">● 攻撃中</span>
);

const ScoreBoard: React.FC<ScoreBoardProps> = ({ liveGame }) => {
  if (!liveGame) {
    return (
      <div className="bg-slate-800 p-6 rounded-lg shadow-md text-center text-slate-400 animate-pulse">
        試合データを読み込み中...
      </div>
    );
  }

  const inningInfo = liveGame.inning !== null && liveGame.isTopInning !== null
    ? `${liveGame.inning}回 ${liveGame.isTopInning ? '表' : '裏'}`
    : '';
  
  const isLive = liveGame.stage === 'live';
  const batterGameLog = liveGame.batterGameLog ?? [];

  return (
    <div className="bg-slate-800 p-6 rounded-lg shadow-lg">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center">
            <h2 className="text-base sm:text-xl font-semibold text-slate-100">{liveGame.awayName}</h2>
            {isLive && liveGame.isTopInning === true && <AtBatIndicator />}
          </div>
          <p className="text-5xl font-extrabold text-blue-400">{liveGame.awayRuns}</p>
        </div>
        <div className="text-center mx-2 sm:mx-4 shrink-0">
          <StatusBadge stage={liveGame.stage} text={liveGame.statusText} />
          {inningInfo && <p className="text-xl font-bold text-slate-300 mt-2">{inningInfo}</p>}
        </div>
        <div className="flex-1 min-w-0 text-right">
           <div className="flex flex-wrap items-center justify-end">
            <h2 className="text-base sm:text-xl font-semibold text-slate-100">{liveGame.homeName}</h2>
            {isLive && liveGame.isTopInning === false && <AtBatIndicator />}
          </div>
          <p className="text-5xl font-extrabold text-blue-400">{liveGame.homeRuns}</p>
        </div>
      </div>

      {isLive && (liveGame.batterName || liveGame.pitcherName) && (
        <div className="grid grid-cols-2 gap-4 border-t border-slate-700 pt-4 mt-4">
          <div>
            <p className="text-slate-400 text-sm">現在の打者:</p>
            <p className="text-slate-100 text-lg font-medium">{liveGame.batterName || '---'}</p>
            {liveGame.batterStats && (
                <div className="text-sm text-slate-300 mt-1 font-mono">
                    {`打率${liveGame.batterStats.avg} (${liveGame.batterStats.atBats}-${liveGame.batterStats.hits})`}
                </div>
            )}
            {batterGameLog.length > 0 && (
                <div className="text-sm text-slate-400 mt-1">
                    {batterGameLog.map((log, index) => (
                        <span key={index}>
                            <span className={log.isHit ? 'text-green-400 font-semibold' : ''}>
                                {log.result}
                            </span>
                            {index < batterGameLog.length - 1 && '、 '}
                        </span>
                    ))}
                </div>
            )}
          </div>
          <div className="text-right">
            <p className="text-slate-400 text-sm">⚾️現在の投手:</p>
            <p className="text-slate-100 text-lg font-medium">{liveGame.pitcherName || '---'}</p>
            {liveGame.pitcherStats && (
                <div className="grid grid-cols-3 gap-2 text-xs text-slate-400 mt-2">
                    <div>投球数</div>
                    <div>打者数</div>
                    <div>防御率</div>
                    <div className="text-base font-bold text-slate-200">{liveGame.pitcherStats.pitchCount}</div>
                    <div className="text-base font-bold text-slate-200">{liveGame.pitcherStats.battersFaced}</div>
                    <div className="text-base font-bold text-slate-200">{liveGame.pitcherStats.era}</div>
                </div>
            )}
          </div>
        </div>
      )}

      {isLive && (liveGame.count || liveGame.bases) && (
        <div className="border-t border-slate-700 pt-4 mt-4 flex justify-center items-center gap-x-8">
            {liveGame.bases && <BasesDisplay bases={liveGame.bases} />}
            {liveGame.count && (
            <div className="flex items-center space-x-4 p-3 bg-slate-900/50 rounded-lg">
                <div className="font-mono text-xl font-bold text-slate-400 flex flex-col space-y-2.5">
                    <span className="flex items-center h-5">B</span>
                    <span className="flex items-center h-5">S</span>
                    <span className="flex items-center h-5">O</span>
                </div>
                <div className="flex flex-col space-y-2">
                    <CountDots count={liveGame.count.balls} max={3} colorClass="bg-green-500" flashClass="animate-flash-green" />
                    <CountDots count={liveGame.count.strikes} max={2} colorClass="bg-yellow-500" flashClass="animate-flash-yellow" />
                    <CountDots count={liveGame.count.outs} max={3} colorClass="bg-red-500" flashClass="animate-flash-red" />
                </div>
            </div>
            )}
        </div>
      )}

      <div className="text-right text-xs text-slate-500 mt-4 border-t border-slate-700 pt-3">
        最終更新: {formatTimeInJST(liveGame.lastUpdated)} (JST)
      </div>
    </div>
  );
};

export default ScoreBoard;