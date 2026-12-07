import React, { useState } from 'react';
import { X, Bookmark as BookmarkIcon, Trash2, List } from 'lucide-react';
import { Bookmark, TocItem } from '../types';

interface TocProps {
  isOpen: boolean;
  toc: TocItem[];
  bookmarks: Bookmark[];
  onClose: () => void;
  onSelectToc: (href: string | number) => void;
  onSelectBookmark: (location: string | number) => void;
  onDeleteBookmark: (id: string) => void;
}

export const Toc: React.FC<TocProps> = ({
  isOpen,
  toc,
  bookmarks,
  onClose,
  onSelectToc,
  onSelectBookmark,
  onDeleteBookmark,
}) => {
  const [tab, setTab] = useState<'toc' | 'bookmarks'>('toc');

  if (!isOpen) return null;

  const renderTocItems = (items: TocItem[], depth = 0) =>
    items.map((item) => (
      <li key={item.id}>
        <button
          type="button"
          onClick={() => {
            onSelectToc(item.href);
            onClose();
          }}
          style={{ paddingLeft: `${12 + depth * 16}px` }}
          className="w-full rounded-lg py-2 pr-3 text-left text-sm text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <span className="line-clamp-2">{item.label}</span>
        </button>
        {item.subitems && item.subitems.length > 0 && (
          <ul>{renderTocItems(item.subitems, depth + 1)}</ul>
        )}
      </li>
    ));

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/40 transition-opacity"
      />

      <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-white shadow-2xl dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('toc')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                tab === 'toc'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Оглавление
            </button>
            <button
              type="button"
              onClick={() => setTab('bookmarks')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                tab === 'bookmarks'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <BookmarkIcon className="h-3.5 w-3.5" />
              Закладки ({bookmarks.length})
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {tab === 'toc' ? (
            toc.length > 0 ? (
              <ul className="space-y-0.5">{renderTocItems(toc)}</ul>
            ) : (
              <p className="py-12 text-center text-sm text-slate-400">
                Оглавление недоступно для этой книги
              </p>
            )
          ) : bookmarks.length > 0 ? (
            <ul className="space-y-2">
              {bookmarks.map((bm) => (
                <li
                  key={bm.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-2.5 dark:border-slate-800"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectBookmark(bm.location);
                      onClose();
                    }}
                    className="flex-1 text-left"
                  >
                    <p className="line-clamp-1 text-sm font-medium text-slate-800 dark:text-slate-100">
                      {bm.label}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {new Date(bm.createdAt).toLocaleDateString('ru-RU')}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteBookmark(bm.id)}
                    aria-label="Удалить закладку"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-12 text-center text-sm text-slate-400">
              Сохранённых закладок пока нет
            </p>
          )}
        </div>
      </aside>
    </div>
  );
};
