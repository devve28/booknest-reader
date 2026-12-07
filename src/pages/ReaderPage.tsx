import React, { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useBookLoader } from '../hooks/useBookLoader';
import { useSettingsStore } from '../store/useSettingsStore';
import { Viewer } from '../components/Viewer';

export const ReaderPage: React.FC = () => {
  const { bookId } = useParams<{ bookId: string }>();
  const { book, buffer, isLoading, error } = useBookLoader(bookId);
  const initSettings = useSettingsStore((state) => state.initSettings);

  useEffect(() => {
    void initSettings();
  }, [initSettings]);

  if (isLoading) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
          Загрузка книги...
        </p>
      </div>
    );
  }

  if (error || !book || !buffer) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-4 text-center dark:bg-slate-950">
        <p className="text-lg font-semibold text-slate-900 dark:text-white">
          {error ?? 'Не удалось открыть книгу'}
        </p>
        <Link
          to="/"
          className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Вернуться в библиотеку
        </Link>
      </div>
    );
  }

  return <Viewer book={book} buffer={buffer} />;
};
