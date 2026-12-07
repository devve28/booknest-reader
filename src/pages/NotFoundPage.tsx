import React from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center dark:bg-slate-950">
      <h1 className="text-6xl font-extrabold text-indigo-600">404</h1>
      <p className="mt-3 text-lg font-medium text-slate-800 dark:text-slate-200">
        Страница не найдена
      </p>
      <Link
        to="/"
        className="mt-6 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700"
      >
        На главную
      </Link>
    </div>
  );
};
