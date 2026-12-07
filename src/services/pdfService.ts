import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { TocItem } from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface PdfMetadataResult {
  title: string;
  author: string;
  coverUrl: string | null;
  totalPages: number;
}

/**
 * Извлекает метаданные и рендерит первую страницу PDF в качестве обложки.
 */
export async function extractPdfMetadata(
  buffer: ArrayBuffer,
  fallbackTitle: string
): Promise<PdfMetadataResult> {
  const loadingTask = pdfjsLib.getDocument({ data: buffer.slice(0) });
  const pdf = await loadingTask.promise;

  let title = fallbackTitle;
  let author = 'Неизвестный автор';

  try {
    const meta = await pdf.getMetadata();
    const info = meta.info as Record<string, unknown> | undefined;
    if (info?.Title && typeof info.Title === 'string' && info.Title.trim()) {
      title = info.Title.trim();
    }
    if (info?.Author && typeof info.Author === 'string' && info.Author.trim()) {
      author = info.Author.trim();
    }
  } catch {
    // Игнорируем отсутствие метаданных внутри PDF
  }

  let coverUrl: string | null = null;
  try {
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 0.6 });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (context) {
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: context, viewport }).promise;
      coverUrl = canvas.toDataURL('image/jpeg', 0.8);
    }
  } catch {
    coverUrl = null;
  }

  const totalPages = pdf.numPages;
  await pdf.destroy();

  return { title, author, coverUrl, totalPages };
}

/**
 * Загружает документ PDF для последующего постраничного рендеринга.
 */
export async function loadPdfDocument(buffer: ArrayBuffer): Promise<pdfjsLib.PDFDocumentProxy> {
  const loadingTask = pdfjsLib.getDocument({ data: buffer.slice(0) });
  return loadingTask.promise;
}

/**
 * Извлекает оглавление (Outline) из PDF-документа.
 */
export async function extractPdfToc(pdf: pdfjsLib.PDFDocumentProxy): Promise<TocItem[]> {
  const outline = await pdf.getOutline();
  if (!outline) return [];

  const result: TocItem[] = [];
  for (let i = 0; i < outline.length; i++) {
    const item = outline[i];
    let pageNumber = 1;
    if (typeof item.dest === 'string') {
      const dest = await pdf.getDestination(item.dest);
      if (dest && dest[0]) {
        const idx = await pdf.getPageIndex(dest[0]);
        pageNumber = idx + 1;
      }
    } else if (Array.isArray(item.dest) && item.dest[0]) {
      const idx = await pdf.getPageIndex(item.dest[0]);
      pageNumber = idx + 1;
    }

    result.push({
      id: `pdf-toc-${i}`,
      label: item.title || `Раздел ${i + 1}`,
      href: pageNumber,
    });
  }

  return result;
}
