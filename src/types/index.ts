export type BookFormat = 'epub' | 'pdf' | 'fb2';

export type ReaderTheme = 'light' | 'dark' | 'sepia';

export type FontFamily = 'serif' | 'sans' | 'mono';

export interface Bookmark {
  id: string;
  location: string | number;
  label: string;
  createdAt: number;
}

export interface BookProgress {
  location: string | number;
  percentage: number;
  currentPage?: number;
  totalPages?: number;
  updatedAt: number;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  format: BookFormat;
  coverUrl: string | null;
  fileSize: number;
  addedAt: number;
  progress: BookProgress;
  bookmarks: Bookmark[];
}

export interface ReaderSettings {
  fontSize: number;
  fontFamily: FontFamily;
  lineHeight: number;
  theme: ReaderTheme;
}

export interface TocItem {
  id: string;
  label: string;
  href: string | number;
  subitems?: TocItem[];
}

export interface ParsedFb2Chapter {
  id: string;
  title: string;
  contentHtml: string;
}

export interface ParsedFb2Data {
  title: string;
  author: string;
  coverUrl: string | null;
  chapters: ParsedFb2Chapter[];
}
