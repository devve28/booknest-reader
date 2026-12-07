import React, { useCallback, useRef, useState } from 'react';
import { Upload, Search, AlertCircle, X, BookMarked } from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';
import { BookCard } from './BookCard';

export const Library: React.FC = () => {
  const {
    books,
    isLoading,
    isUploading,
    error,
    searchQuery,
    formatFilter,
    addBookFiles,
    removeBook,
    setSearchQuery,
    setFormatFilter,
    clearError,
  } = useLibraryStore();

  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        void addBookFiles(e.dataTransfer.files);
      }
    },
    [addBookFiles]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void addBookFiles(e.target.files);
      e.target.value = '';
    }
  };

  const filteredBooks = books.filter((book) => {
    const matchesFormat = formatFilter === 'all' || book.format === formatFilter;
    const query = searchQuery.toLowerCase().trim();
    const matchesQuery =
      !query ||
      book.title.toLowerCase().includes(query) ||
      book.author.toLowerCase().includes(query);
    return matchesFormat && matchesQuery;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <BookMarked className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Books
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Локальная библиотека • {books.length}{' '}
              {books.length === 1 ? 'книга' : books.length < 5 && books.length > 1 ? 'книги' : 'книг'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
        >
          <Upload className="h-4 w-4" />
          {isUploading ? 'Обработка...' : 'Добавить книги'}
        </button>
      </header>

      {error && (
        <div className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={clearError}
            className="rounded-lg p-1 hover:bg-red-100 dark:hover:bg-red-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`mb-8 cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
          isDragging
            ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
            : 'border-slate-300 bg-slate-50/50 hover:border-indigo-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/40 dark:hover:border-indigo-500'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".epub,.pdf,.fb2"
          multiple
          onChange={handleFileChange}
          className="hidden"
        />
        <Upload className="mx-auto mb-2 h-7 w-7 text-slate-400" />
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
          Перетащите файлы сюда или нажмите для выбора
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Поддерживаются форматы .epub, .pdf, .fb2 (до 150 МБ)
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Поиск по названию или автору..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(['all', 'epub', 'pdf', 'fb2'] as const).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => setFormatFilter(fmt)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium uppercase transition ${
                formatFilter === fmt
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {fmt === 'all' ? 'Все' : fmt}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="animate-pulse overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="aspect-[2/3] w-full bg-slate-200 dark:bg-slate-800" />
              <div className="space-y-2.5 p-3.5">
                <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="mt-4 h-1.5 w-full rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredBooks.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {filteredBooks.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              onDelete={(id) => void removeBook(id)}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-base font-medium text-slate-700 dark:text-slate-200">
            {books.length === 0 ? 'В вашей библиотеке пока нет книг' : 'Ничего не найдено'}
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {books.length === 0
              ? 'Загрузите файл в формате EPUB, PDF или FB2, чтобы начать чтение.'
              : 'Попробуйте изменить поисковый запрос или фильтр формата.'}
          </p>
        </div>
      )}
    </div>
  );
};
