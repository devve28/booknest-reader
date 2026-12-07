import { get, set, del } from 'idb-keyval';
import { Book, ReaderSettings } from '../types';

const BOOKS_META_KEY = 'books_metadata_list';
const SETTINGS_KEY = 'reader_user_settings';
const FILE_PREFIX = 'book_binary_';

/**
 * Получает список метаданных всех книг из IndexedDB.
 */
export async function getAllBooksMeta(): Promise<Book[]> {
  const books = await get<Book[]>(BOOKS_META_KEY);
  return books ?? [];
}

/**
 * Сохраняет обновленный список метаданных книг.
 */
export async function saveAllBooksMeta(books: Book[]): Promise<void> {
  await set(BOOKS_META_KEY, books);
}

/**
 * Сохраняет бинарное содержимое книги по её ID.
 */
export async function saveBookBinary(bookId: string, data: ArrayBuffer): Promise<void> {
  await set(`${FILE_PREFIX}${bookId}`, data);
}

/**
 * Загружает бинарное содержимое книги из IndexedDB.
 */
export async function getBookBinary(bookId: string): Promise<ArrayBuffer | undefined> {
  return get<ArrayBuffer>(`${FILE_PREFIX}${bookId}`);
}

/**
 * Удаляет бинарный файл книги из IndexedDB.
 */
export async function deleteBookBinary(bookId: string): Promise<void> {
  await del(`${FILE_PREFIX}${bookId}`);
}

/**
 * Загружает пользовательские настройки читалки.
 */
export async function getStoredSettings(): Promise<ReaderSettings | undefined> {
  return get<ReaderSettings>(SETTINGS_KEY);
}

/**
 * Сохраняет пользовательские настройки читалки.
 */
export async function saveStoredSettings(settings: ReaderSettings): Promise<void> {
  await set(SETTINGS_KEY, settings);
}
