import { create } from 'zustand';
import { Book, BookProgress, Bookmark } from '../types';
import {
  getAllBooksMeta,
  saveAllBooksMeta,
  deleteBookBinary,
} from '../services/db';
import { processUploadedBookFile } from '../services/fileService';

interface LibraryState {
  books: Book[];
  isLoading: boolean;
  isUploading: boolean;
  error: string | null;
  searchQuery: string;
  formatFilter: 'all' | 'epub' | 'pdf' | 'fb2';

  loadLibrary: () => Promise<void>;
  addBookFiles: (files: FileList | File[]) => Promise<void>;
  removeBook: (bookId: string) => Promise<void>;
  updateBookProgress: (bookId: string, progress: BookProgress) => Promise<void>;
  toggleBookmark: (bookId: string, bookmark: Omit<Bookmark, 'id' | 'createdAt'>) => Promise<void>;
  removeBookmark: (bookId: string, bookmarkId: string) => Promise<void>;
  setSearchQuery: (query: string) => void;
  setFormatFilter: (filter: 'all' | 'epub' | 'pdf' | 'fb2') => void;
  clearError: () => void;
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  books: [],
  isLoading: true,
  isUploading: false,
  error: null,
  searchQuery: '',
  formatFilter: 'all',

  loadLibrary: async () => {
    set({ isLoading: true, error: null });
    try {
      const books = await getAllBooksMeta();
      books.sort((a, b) => b.progress.updatedAt - a.progress.updatedAt);
      set({ books, isLoading: false });
    } catch {
      set({
        error: 'Не удалось загрузить библиотеку из локального хранилища.',
        isLoading: false,
      });
    }
  },

  addBookFiles: async (files) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    set({ isUploading: true, error: null });
    const errors: string[] = [];
    const addedBooks: Book[] = [];

    for (const file of fileArray) {
      try {
        const book = await processUploadedBookFile(file);
        addedBooks.push(book);
      } catch (err) {
        const msg = err instanceof Error ? err.message : `Ошибка при обработке ${file.name}`;
        errors.push(`${file.name}: ${msg}`);
      }
    }

    if (addedBooks.length > 0) {
      const updatedBooks = [...addedBooks, ...get().books];
      await saveAllBooksMeta(updatedBooks);
      set({ books: updatedBooks });
    }

    set({
      isUploading: false,
      error: errors.length > 0 ? errors.join(' | ') : null,
    });
  },

  removeBook: async (bookId) => {
    const updatedBooks = get().books.filter((b) => b.id !== bookId);
    set({ books: updatedBooks });
    await Promise.all([
      saveAllBooksMeta(updatedBooks),
      deleteBookBinary(bookId),
    ]);
  },

  updateBookProgress: async (bookId, progress) => {
    const updatedBooks = get().books.map((book) =>
      book.id === bookId ? { ...book, progress } : book
    );
    set({ books: updatedBooks });
    await saveAllBooksMeta(updatedBooks);
  },

  toggleBookmark: async (bookId, bookmarkData) => {
    const updatedBooks = get().books.map((book) => {
      if (book.id !== bookId) return book;

      const existingIdx = book.bookmarks.findIndex(
        (bm) => String(bm.location) === String(bookmarkData.location)
      );

      let nextBookmarks: Bookmark[];
      if (existingIdx >= 0) {
        nextBookmarks = book.bookmarks.filter((_, idx) => idx !== existingIdx);
      } else {
        const newBookmark: Bookmark = {
          id: crypto.randomUUID(),
          location: bookmarkData.location,
          label: bookmarkData.label,
          createdAt: Date.now(),
        };
        nextBookmarks = [newBookmark, ...book.bookmarks];
      }

      return { ...book, bookmarks: nextBookmarks };
    });

    set({ books: updatedBooks });
    await saveAllBooksMeta(updatedBooks);
  },

  removeBookmark: async (bookId, bookmarkId) => {
    const updatedBooks = get().books.map((book) =>
      book.id === bookId
        ? { ...book, bookmarks: book.bookmarks.filter((bm) => bm.id !== bookmarkId) }
        : book
    );
    set({ books: updatedBooks });
    await saveAllBooksMeta(updatedBooks);
  },

  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setFormatFilter: (formatFilter) => set({ formatFilter }),
  clearError: () => set({ error: null }),
}));
