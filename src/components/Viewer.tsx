import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ePub, { Book as EpubBook, Rendition } from 'epubjs';
import { PDFDocumentProxy } from 'pdfjs-dist';
import {
  ArrowLeft,
  Bookmark as BookmarkIcon,
  ChevronLeft,
  ChevronRight,
  List,
  Maximize2,
  Minimize2,
  Settings,
} from 'lucide-react';
import { Book, ParsedFb2Chapter } from '../types';
import { useLibraryStore } from '../store/useLibraryStore';
import { useReaderStore } from '../store/useReaderStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { getEpubThemeStyles, mapEpubToc } from '../services/epubService';
import { extractPdfToc, loadPdfDocument } from '../services/pdfService';
import { parseFb2Buffer } from '../services/fileService';
import { useKeyboardNav } from '../hooks/useKeyboardNav';
import { useSwipe } from '../hooks/useSwipe';
import { Toc } from './Toc';
import { SettingsPanel } from './SettingsPanel';
import { ProgressBar } from './ProgressBar';

interface ViewerProps {
  book: Book;
  buffer: ArrayBuffer;
}

export const Viewer: React.FC<ViewerProps> = ({ book, buffer }) => {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const epubHostRef = useRef<HTMLDivElement | null>(null);
  const pdfCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const epubBookRef = useRef<EpubBook | null>(null);
  const renditionRef = useRef<Rendition | null>(null);
  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);

  const lastSavedProgressRef = useRef<string>('');
  const initialLocationRef = useRef(book.progress.location);
  const initialTotalPagesRef = useRef(book.progress.totalPages);

  const updateBookProgress = useLibraryStore((s) => s.updateBookProgress);
  const toggleBookmark = useLibraryStore((s) => s.toggleBookmark);
  const removeBookmark = useLibraryStore((s) => s.removeBookmark);
  const bookmarks = book.bookmarks;
  const savedPercentage = book.progress.percentage;

  const settings = useSettingsStore((s) => s.settings);

  const toc = useReaderStore((s) => s.toc);
  const activeDrawer = useReaderStore((s) => s.activeDrawer);
  const isFullscreen = useReaderStore((s) => s.isFullscreen);
  const currentLocationLabel = useReaderStore((s) => s.currentLocationLabel);
  const setToc = useReaderStore((s) => s.setToc);
  const setActiveDrawer = useReaderStore((s) => s.setActiveDrawer);
  const toggleDrawer = useReaderStore((s) => s.toggleDrawer);
  const setIsFullscreen = useReaderStore((s) => s.setIsFullscreen);
  const setCurrentLocationLabel = useReaderStore((s) => s.setCurrentLocationLabel);
  const resetReaderState = useReaderStore((s) => s.resetReaderState);

  const [pdfPage, setPdfPage] = useState<number>(
    typeof initialLocationRef.current === 'number' && initialLocationRef.current > 0
      ? initialLocationRef.current
      : 1
  );
  const [pdfTotalPages, setPdfTotalPages] = useState<number>(
    initialTotalPagesRef.current ?? 1
  );
  const [pdfDocReady, setPdfDocReady] = useState<boolean>(false);
  const [resizeTick, setResizeTick] = useState<number>(0);

  const [fb2Chapters, setFb2Chapters] = useState<ParsedFb2Chapter[]>([]);
  const [fb2ChapterIdx, setFb2ChapterIdx] = useState<number>(
    typeof initialLocationRef.current === 'number' && initialLocationRef.current > 0
      ? initialLocationRef.current - 1
      : 0
  );

  const [renderError, setRenderError] = useState<string | null>(null);

  const persistProgressIfChanged = useCallback(
    (
      location: string | number,
      percentage: number,
      extra?: { currentPage?: number; totalPages?: number }
    ) => {
      const signature = `${book.id}:${String(location)}:${percentage}:${extra?.currentPage ?? ''}:${extra?.totalPages ?? ''}`;
      if (lastSavedProgressRef.current === signature) {
        return;
      }
      lastSavedProgressRef.current = signature;
      void updateBookProgress(book.id, {
        location,
        percentage,
        currentPage: extra?.currentPage,
        totalPages: extra?.totalPages,
        updatedAt: Date.now(),
      });
    },
    [book.id, updateBookProgress]
  );

  const currentLocation =
    book.format === 'epub'
      ? book.progress.location
      : book.format === 'pdf'
      ? pdfPage
      : fb2ChapterIdx + 1;

  const isCurrentBookmarked = bookmarks.some(
    (bm) => String(bm.location) === String(currentLocation)
  );

  // Инициализация движка рендеринга (EPUB / PDF / FB2)
  useEffect(() => {
    let isMounted = true;
    resetReaderState();
    setRenderError(null);
    setPdfDocReady(false);
    lastSavedProgressRef.current = '';

    async function initReader() {
      try {
        if (book.format === 'epub' && epubHostRef.current) {
          const epubInstance = ePub(buffer.slice(0));
          epubBookRef.current = epubInstance;

          const rendition = epubInstance.renderTo(epubHostRef.current, {
            width: '100%',
            height: '100%',
            spread: 'none',
            flow: 'paginated',
          });
          renditionRef.current = rendition;

          rendition.themes.register('custom', getEpubThemeStyles(settings));
          rendition.themes.select('custom');

          const nav = await epubInstance.loaded.navigation;
          if (!isMounted) {
            epubInstance.destroy();
            return;
          }
          setToc(mapEpubToc(nav.toc));

          await epubInstance.locations.generate(1024);
          if (!isMounted) {
            epubInstance.destroy();
            return;
          }

          const initialCfi =
            typeof initialLocationRef.current === 'string' && initialLocationRef.current
              ? initialLocationRef.current
              : undefined;

          await rendition.display(initialCfi);

          rendition.on('relocated', (location: { start: { cfi: string; percentage: number } }) => {
            if (!isMounted) return;
            const cfi = location.start.cfi;
            const pct = Math.round((location.start.percentage ?? 0) * 100);
            setCurrentLocationLabel(`Позиция: ${pct}%`);
            persistProgressIfChanged(cfi, pct);
          });
        } else if (book.format === 'pdf') {
          const pdfDoc = await loadPdfDocument(buffer);
          if (!isMounted) {
            await pdfDoc.destroy();
            return;
          }
          pdfDocRef.current = pdfDoc;
          setPdfTotalPages(pdfDoc.numPages);
          setPdfDocReady(true);

          const pdfToc = await extractPdfToc(pdfDoc);
          if (isMounted) {
            setToc(pdfToc);
          }
        } else if (book.format === 'fb2') {
          const parsed = parseFb2Buffer(buffer, book.title);
          if (!isMounted) return;
          setFb2Chapters(parsed.chapters);
          setToc(
            parsed.chapters.map((ch, idx) => ({
              id: ch.id,
              label: ch.title,
              href: idx + 1,
            }))
          );
        }
      } catch (err) {
        if (isMounted) {
          setRenderError(
            err instanceof Error ? err.message : 'Не удалось отобразить содержимое книги.'
          );
        }
      }
    }

    void initReader();

    return () => {
      isMounted = false;
      if (epubBookRef.current) {
        epubBookRef.current.destroy();
        epubBookRef.current = null;
      }
      if (pdfDocRef.current) {
        void pdfDocRef.current.destroy();
        pdfDocRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id, book.format, book.title, buffer]);

  // Применение настроек типографики/темы к активному EPUB
  useEffect(() => {
    if (book.format === 'epub' && renditionRef.current) {
      renditionRef.current.themes.register('custom', getEpubThemeStyles(settings));
      renditionRef.current.themes.select('custom');
    }
  }, [book.format, settings]);

  // Отслеживание ресайза окна для PDF
  useEffect(() => {
    if (book.format !== 'pdf') return;
    let timerId: number | undefined;

    const handleResize = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        setResizeTick((t) => t + 1);
      }, 150);
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener('resize', handleResize);
    };
  }, [book.format]);

  // Рендеринг страницы PDF на Canvas
  useEffect(() => {
    if (book.format !== 'pdf' || !pdfDocReady || !pdfDocRef.current || !pdfCanvasRef.current) {
      return;
    }

    let isCancelled = false;
    let renderTask: ReturnType<Awaited<ReturnType<PDFDocumentProxy['getPage']>>['render']> | null = null;

    async function renderPdfPage() {
      const pdf = pdfDocRef.current;
      const canvas = pdfCanvasRef.current;
      if (!pdf || !canvas) return;

      const safePage = Math.max(1, Math.min(pdf.numPages, pdfPage));
      const page = await pdf.getPage(safePage);
      if (isCancelled) return;

      const containerWidth = canvas.parentElement?.clientWidth ?? 800;
      const unscaledViewport = page.getViewport({ scale: 1 });
      const scale = Math.min(2, Math.max(0.5, (containerWidth - 32) / unscaledViewport.width));
      const viewport = page.getViewport({ scale });

      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx || isCancelled) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      try {
        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;
      } catch (err) {
        if (isCancelled || (err instanceof Error && err.name === 'RenderingCancelledException')) {
          return;
        }
        throw err;
      }

      if (isCancelled) return;

      const percentage = Math.round((safePage / pdf.numPages) * 100);
      setCurrentLocationLabel(`Страница ${safePage} из ${pdf.numPages}`);
      persistProgressIfChanged(safePage, percentage, {
        currentPage: safePage,
        totalPages: pdf.numPages,
      });
    }

    void renderPdfPage().catch((err) => {
      if (!isCancelled) {
        setRenderError(
          err instanceof Error ? err.message : 'Ошибка рендеринга страницы PDF.'
        );
      }
    });

    return () => {
      isCancelled = true;
      renderTask?.cancel();
    };
  }, [
    book.format,
    pdfDocReady,
    pdfPage,
    resizeTick,
    setCurrentLocationLabel,
    persistProgressIfChanged,
  ]);

  // Обновление прогресса для FB2 при смене главы
  useEffect(() => {
    if (book.format !== 'fb2' || fb2Chapters.length === 0) return;

    const currentChapter = fb2Chapters[fb2ChapterIdx];
    const pageNum = fb2ChapterIdx + 1;
    const percentage = Math.round((pageNum / fb2Chapters.length) * 100);

    setCurrentLocationLabel(`${currentChapter?.title ?? ''} (${pageNum}/${fb2Chapters.length})`);
    persistProgressIfChanged(pageNum, percentage, {
      currentPage: pageNum,
      totalPages: fb2Chapters.length,
    });
  }, [
    book.format,
    fb2ChapterIdx,
    fb2Chapters,
    setCurrentLocationLabel,
    persistProgressIfChanged,
  ]);

  const handleNext = useCallback(() => {
    if (book.format === 'epub') {
      void renditionRef.current?.next();
    } else if (book.format === 'pdf') {
      setPdfPage((p) => Math.min(pdfTotalPages, p + 1));
    } else if (book.format === 'fb2') {
      setFb2ChapterIdx((i) => Math.min(fb2Chapters.length - 1, i + 1));
    }
  }, [book.format, pdfTotalPages, fb2Chapters.length]);

  const handlePrev = useCallback(() => {
    if (book.format === 'epub') {
      void renditionRef.current?.prev();
    } else if (book.format === 'pdf') {
      setPdfPage((p) => Math.max(1, p - 1));
    } else if (book.format === 'fb2') {
      setFb2ChapterIdx((i) => Math.max(0, i - 1));
    }
  }, [book.format]);

  const handleSeek = (percentage: number) => {
    if (book.format === 'epub' && epubBookRef.current && renditionRef.current) {
      const cfi = epubBookRef.current.locations.cfiFromPercentage(percentage / 100);
      if (cfi) void renditionRef.current.display(cfi);
    } else if (book.format === 'pdf') {
      const target = Math.max(1, Math.round((percentage / 100) * pdfTotalPages));
      setPdfPage(target);
    } else if (book.format === 'fb2' && fb2Chapters.length > 0) {
      const target = Math.max(
        0,
        Math.min(
          fb2Chapters.length - 1,
          Math.round((percentage / 100) * (fb2Chapters.length - 1))
        )
      );
      setFb2ChapterIdx(target);
    }
  };

  const handleNavigateToLocation = (target: string | number) => {
    if (book.format === 'epub' && typeof target === 'string') {
      void renditionRef.current?.display(target);
    } else if (book.format === 'pdf' && typeof target === 'number') {
      setPdfPage(target);
    } else if (book.format === 'fb2' && typeof target === 'number') {
      setFb2ChapterIdx(Math.max(0, target - 1));
    }
  };

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      void containerRef.current?.requestFullscreen().then(() => setIsFullscreen(true));
    } else {
      void document.exitFullscreen().then(() => setIsFullscreen(false));
    }
  }, [setIsFullscreen]);

  const handleEscape = useCallback(() => {
    if (activeDrawer !== 'none') {
      setActiveDrawer('none');
    } else if (document.fullscreenElement) {
      void document.exitFullscreen().then(() => setIsFullscreen(false));
    }
  }, [activeDrawer, setActiveDrawer, setIsFullscreen]);

  useKeyboardNav({
    onNext: handleNext,
    onPrev: handlePrev,
    onToggleFullscreen: handleToggleFullscreen,
    onEscape: handleEscape,
  });

  const swipeHandlers = useSwipe({
    onSwipeLeft: handleNext,
    onSwipeRight: handlePrev,
  });

  const themeClasses = {
    light: 'bg-white text-slate-900',
    dark: 'bg-slate-950 text-slate-100',
    sepia: 'bg-[#f4ecd8] text-[#433422]',
  }[settings.theme];

  const fontClass = {
    serif: 'font-serif',
    sans: 'font-sans',
    mono: 'font-mono',
  }[settings.fontFamily];

  return (
    <div
      ref={containerRef}
      className={`flex h-screen flex-col transition-colors duration-200 ${themeClasses}`}
    >
      <header className="flex items-center justify-between border-b border-black/10 px-4 py-2.5 dark:border-white/10">
        <div className="flex items-center gap-3 overflow-hidden">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="rounded-lg p-2 transition hover:bg-black/5 dark:hover:bg-white/10"
            title="В библиотеку"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="truncate">
            <h1 className="truncate text-sm font-semibold">{book.title}</h1>
            <p className="truncate text-xs opacity-70">{book.author}</p>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => toggleDrawer('toc')}
            className="rounded-lg p-2 transition hover:bg-black/5 dark:hover:bg-white/10"
            title="Оглавление и закладки"
          >
            <List className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() =>
              void toggleBookmark(book.id, {
                location: currentLocation,
                label: currentLocationLabel || `Закладка (${savedPercentage}%)`,
              })
            }
            className={`rounded-lg p-2 transition hover:bg-black/5 dark:hover:bg-white/10 ${
              isCurrentBookmarked ? 'text-indigo-600' : ''
            }`}
            title="Добавить/удалить закладку"
          >
            <BookmarkIcon
              className="h-5 w-5"
              fill={isCurrentBookmarked ? 'currentColor' : 'none'}
            />
          </button>

          <button
            type="button"
            onClick={() => toggleDrawer('settings')}
            className="rounded-lg p-2 transition hover:bg-black/5 dark:hover:bg-white/10"
            title="Настройки шрифта и темы"
          >
            <Settings className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="hidden rounded-lg p-2 transition hover:bg-black/5 sm:inline-flex dark:hover:bg-white/10"
            title="Полноэкранный режим (F)"
          >
            {isFullscreen ? (
              <Minimize2 className="h-5 w-5" />
            ) : (
              <Maximize2 className="h-5 w-5" />
            )}
          </button>
        </div>
      </header>

      <main
        {...swipeHandlers}
        className="relative flex flex-1 items-center justify-center overflow-hidden"
      >
        {renderError ? (
          <div className="max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-700">
            <p className="font-semibold">Ошибка отображения книги</p>
            <p className="mt-1 text-sm">{renderError}</p>
          </div>
        ) : (
          <>
            {book.format === 'epub' && (
              <div
                ref={epubHostRef}
                className="h-full w-full max-w-4xl px-2 py-4 sm:px-8"
              />
            )}

            {book.format === 'pdf' && (
              <div className="flex h-full w-full items-center justify-center overflow-auto p-4">
                <canvas
                  ref={pdfCanvasRef}
                  className="max-w-full rounded shadow-md"
                />
              </div>
            )}

            {book.format === 'fb2' && fb2Chapters.length > 0 && (
              <article
                style={{
                  fontSize: `${settings.fontSize}px`,
                  lineHeight: settings.lineHeight,
                }}
                className={`h-full w-full max-w-3xl overflow-y-auto px-6 py-8 sm:px-12 ${fontClass}`}
              >
                <h2 className="mb-6 text-xl font-bold">
                  {fb2Chapters[fb2ChapterIdx]?.title}
                </h2>
                <div
                  dangerouslySetInnerHTML={{
                    __html: fb2Chapters[fb2ChapterIdx]?.contentHtml ?? '',
                  }}
                />
              </article>
            )}

            <button
              type="button"
              onClick={handlePrev}
              aria-label="Предыдущая страница"
              className="absolute left-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/5 p-3 opacity-40 transition hover:opacity-100 md:flex dark:bg-white/10"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Следующая страница"
              className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/5 p-3 opacity-40 transition hover:opacity-100 md:flex dark:bg-white/10"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}
      </main>

      <ProgressBar
        percentage={savedPercentage}
        locationLabel={currentLocationLabel}
        onSeek={handleSeek}
      />

      <Toc
        isOpen={activeDrawer === 'toc'}
        toc={toc}
        bookmarks={bookmarks}
        onClose={() => setActiveDrawer('none')}
        onSelectToc={handleNavigateToLocation}
        onSelectBookmark={handleNavigateToLocation}
        onDeleteBookmark={(bmId) => void removeBookmark(book.id, bmId)}
      />

      <SettingsPanel
        isOpen={activeDrawer === 'settings'}
        onClose={() => setActiveDrawer('none')}
      />
    </div>
  );
};