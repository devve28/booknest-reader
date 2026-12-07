import React from 'react';
import { Minus, Plus, RotateCcw, X } from 'lucide-react';
import { useSettingsStore } from '../store/useSettingsStore';
import { FontFamily, ReaderTheme } from '../types';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

const THEMES: { id: ReaderTheme; label: string; previewClass: string }[] = [
  { id: 'light', label: 'Светлая', previewClass: 'bg-white text-slate-900 border-slate-300' },
  { id: 'sepia', label: 'Сепия', previewClass: 'bg-[#f4ecd8] text-[#433422] border-[#d6c7a9]' },
  { id: 'dark', label: 'Тёмная', previewClass: 'bg-slate-900 text-slate-100 border-slate-700' },
];

const FONTS: { id: FontFamily; label: string; className: string }[] = [
  { id: 'serif', label: 'С засечками', className: 'font-serif' },
  { id: 'sans', label: 'Без засечек', className: 'font-sans' },
  { id: 'mono', label: 'Моноширинный', className: 'font-mono' },
];

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ isOpen, onClose }) => {
  const {
    settings,
    setFontSize,
    setFontFamily,
    setLineHeight,
    setTheme,
    resetSettings,
  } = useSettingsStore();

  if (!isOpen) return null;

  return (
    <div className="fixed right-4 top-16 z-40 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          Настройки чтения
        </h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={resetSettings}
            title="Сбросить настройки"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mb-4">
        <label className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
          Тема оформления
        </label>
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTheme(t.id)}
              className={`rounded-xl border py-2 text-xs font-medium transition ${t.previewClass} ${
                settings.theme === t.id ? 'ring-2 ring-indigo-500' : 'opacity-80 hover:opacity-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4">
        <label className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
          Шрифт
        </label>
        <div className="grid grid-cols-3 gap-2">
          {FONTS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFontFamily(f.id)}
              className={`rounded-xl border px-2 py-2 text-xs transition ${f.className} ${
                settings.fontFamily === f.id
                  ? 'border-indigo-500 bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-medium text-slate-500 dark:text-slate-400">Размер текста</span>
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {settings.fontSize} px
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFontSize(settings.fontSize - 1)}
            className="flex h-9 w-12 items-center justify-center rounded-xl border border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:text-white dark:hover:bg-slate-800"
          >
            <Minus className="h-4 w-4" />
          </button>
          <input
            type="range"
            min={14}
            max={28}
            value={settings.fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer accent-indigo-600"
          />
          <button
            type="button"
            onClick={() => setFontSize(settings.fontSize + 1)}
            className="flex h-9 w-12 items-center justify-center rounded-xl border border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:text-white dark:hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-medium text-slate-500 dark:text-slate-400">
            Межстрочный интервал
          </span>
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {settings.lineHeight.toFixed(1)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLineHeight(settings.lineHeight - 0.1)}
            className="flex h-9 w-12 items-center justify-center rounded-xl border border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:text-white dark:hover:bg-slate-800"
          >
            <Minus className="h-4 w-4" />
          </button>
          <input
            type="range"
            min={1.2}
            max={2.2}
            step={0.1}
            value={settings.lineHeight}
            onChange={(e) => setLineHeight(Number(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer accent-indigo-600"
          />
          <button
            type="button"
            onClick={() => setLineHeight(settings.lineHeight + 0.1)}
            className="flex h-9 w-12 items-center justify-center rounded-xl border border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:text-white dark:hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
