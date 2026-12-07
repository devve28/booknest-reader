import { useEffect, useRef, useState } from 'react';
import { Book } from '../types';
import { getBookBinary } from '../services/db';
import { useLibraryStore } from '../store/useLibraryStore';

interface UseBookLoaderResult {
  book: Book | null;
  buffer: ArrayBuffer | null;
  isLoading: boolean;
  error: string | null;
}

/**
 * Загружает метаданные книги из стора и её бинарный буфер из IndexedDB.
 */
export function useBookLoader(bookId: string | undefined): UseBookLoaderResult {
  const books = useLibraryStore((state) => state.books);
  const isLibraryLoading = useLibraryStore((state) => state.isLoading);
  const loadLibrary = useLibraryStore((state) => state.loadLibrary);

  const [buffer, setBuffer] = useState<ArrayBuffer | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const loadedBookIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (books.length === 0 && isLibraryLoading) {
      void loadLibrary();
    }
  }, [books.length, isLibraryLoading, loadLibrary]);

  const book = books.find((b) => b.id === bookId) ?? null;
  const bookExists = Boolean(book);

  useEffect(() => {
    let isCancelled = false;

    async function fetchBinary() {
      if (!bookId) {
        setError('Некорректный идентификатор книги.');
        setIsLoading(false);
        return;
      }

      if (isLibraryLoading) return;

      if (!bookExists) {
        setError('Книга не найдена в вашей библиотеке.');
        setIsLoading(false);
        return;
      }

      // Не перезагружаем буфер с показом спиннера, если он уже загружен для этого bookId
      if (loadedBookIdRef.current === bookId) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const data = await getBookBinary(bookId);
        if (isCancelled) return;

        if (!data) {
          setError('Файл книги отсутствует в локальном хранилище.');
        } else {
          loadedBookIdRef.current = bookId;
          setBuffer(data);
        }
      } catch {
        if (!isCancelled) {
          setError('Ошибка чтения файла книги из IndexedDB.');
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    void fetchBinary();

    return () => {
      isCancelled = true;
    };
  }, [bookId, bookExists, isLibraryLoading]);

  return { book, buffer, isLoading, error };
}