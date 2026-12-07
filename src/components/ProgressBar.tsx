import React from 'react';
import { formatProgress } from '../utils/formatters';

interface ProgressBarProps {
  percentage: number;
  locationLabel: string;
  onSeek: (percentage: number) => void;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  percentage,
  locationLabel,
  onSeek,
}) => {
  return (
    <footer className="border-t border-black/10 bg-inherit px-4 py-2.5 dark:border-white/10">
      <div className="mx-auto flex max-w-4xl flex-col gap-1.5">
        <div className="flex items-center justify-between text-xs opacity-75">
          <span className="truncate">{locationLabel}</span>
          <span className="font-medium">{formatProgress(percentage)}</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={0.5}
          value={percentage}
          onChange={(e) => onSeek(Number(e.target.value))}
          aria-label="Прогресс чтения"
          className="h-1.5 w-full cursor-pointer accent-indigo-600"
        />
      </div>
    </footer>
  );
};
