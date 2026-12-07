import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Trash2 } from 'lucide-react';
import { Book } from '../types';
import { formatFileSize, formatProgress } from '../utils/formatters';

interface BookCardProps {
  book: Book;
  onDelete: (id: string) => void;
}

export const BookCard: React.FC<BookCardProps> = ({ book, onDelete }) => {
  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (window.confirm(`Удалить книгу «${book.title}»?`)) {
      onDelete(book.id);
    }
  };

  return (
    <Link
      to={`/reader/${book.id}`}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
        {book.coverUrl ? (
          <img
            src={book.coverUrl}
            alt={book.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-indigo-500/10 to-purple-500/20 p-4 text-center">
            <BookOpen className="mb-2 h-10 w-10 text-indigo-500/70" />
            <span className="line-clamp-3 text-xs font-medium text-slate-600 dark:text-slate-300">
              {book.title}
            </span>
          </div>
        )}

        <span className="absolute left-2.5 top-2.5 rounded-md bg-slate-900/75 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
          {book.format}
        </span>

        <button
          type="button"
          onClick={handleDelete}
          aria-label="Удалить книгу"
          className="absolute right-2 top-2 rounded-lg bg-white/90 p-1.5 text-slate-600 opacity-0 shadow-sm transition-opacity hover:bg-red-50 hover:text-red-600 group-hover:opacity-100 focus:opacity-100 dark:bg-slate-900/90 dark:text-slate-300 dark:hover:bg-red-950 dark:hover:text-red-400"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          <h3
            title={book.title}
            className="line-clamp-2 text-sm font-semibold text-slate-900 dark:text-slate-100"
          >
            {book.title}
          </h3>
          <p className="mt-1 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
            {book.author}
          </p>
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>{formatProgress(book.progress.percentage)}</span>
            <span>{formatFileSize(book.fileSize)}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, book.progress.percentage))}%` }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
};
