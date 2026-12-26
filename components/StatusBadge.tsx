import React from 'react';
import type { GameStage } from '../lib/types';

interface StatusBadgeProps {
  stage: GameStage;
  text: string;
}

const STAGE_CLASSES: Record<GameStage, string> = {
  preview: 'bg-yellow-500',
  live: 'bg-green-500 animate-pulse',
  final: 'bg-blue-600',
};

const StatusBadge: React.FC<StatusBadgeProps> = ({ stage, text }) => {
  return (
    <span
      className={`${STAGE_CLASSES[stage]} text-white text-sm font-semibold px-3 py-1 rounded-full shadow-md inline-block`}
    >
      {text}
    </span>
  );
};

export default StatusBadge;
