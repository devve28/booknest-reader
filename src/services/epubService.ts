import ePub, { Book as EpubBook, NavItem } from 'epubjs';
import { ReaderSettings, TocItem } from '../types';

export interface EpubMetadataResult {
  title: string;
  author: string;
  coverUrl: string | null;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Ошибка конвертации обложки'));
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Извлекает название, автора и обложку из EPUB-файла.
 */
export async function extractEpubMetadata(
  buffer: ArrayBuffer,
  fallbackTitle: string
): Promise<EpubMetadataResult> {
  const book: EpubBook = ePub(buffer.slice(0));
  await book.ready;

  const metadata = await book.loaded.metadata;
  const title = metadata.title?.trim() || fallbackTitle;
  const author = metadata.creator?.trim() || 'Неизвестный автор';

  let coverUrl: string | null = null;
  try {
    const coverInternalUrl = await book.coverUrl();
    if (coverInternalUrl) {
      const response = await fetch(coverInternalUrl);
      const blob = await response.blob();
      coverUrl = await blobToDataUrl(blob);
    }
  } catch {
    coverUrl = null;
  }

  book.destroy();
  return { title, author, coverUrl };
}

/**
 * Рекурсивно преобразует навигацию epub.js в унифицированный формат TocItem.
 */
export function mapEpubToc(items: NavItem[]): TocItem[] {
  return items.map((item, index) => ({
    id: item.id || `epub-toc-${index}-${item.href}`,
    label: item.label.trim(),
    href: item.href,
    subitems: item.subitems ? mapEpubToc(item.subitems) : undefined,
  }));
}

/**
 * Генерирует CSS-правила для epub.js Rendition на основе настроек читателя.
 */
export function getEpubThemeStyles(settings: ReaderSettings): Record<string, Record<string, string>> {
  const themeColors = {
    light: { bg: '#ffffff', color: '#1e293b' },
    dark: { bg: '#0f172a', color: '#e2e8f0' },
    sepia: { bg: '#f4ecd8', color: '#433422' },
  }[settings.theme];

  const fontStack = {
    serif: 'Georgia, Cambria, "Times New Roman", Times, serif',
    sans: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  }[settings.fontFamily];

  return {
    body: {
      background: `${themeColors.bg} !important`,
      color: `${themeColors.color} !important`,
      'font-family': `${fontStack} !important`,
      'font-size': `${settings.fontSize}px !important`,
      'line-height': `${settings.lineHeight} !important`,
      padding: '0 16px !important',
    },
    'p, div, span, li': {
      color: `${themeColors.color} !important`,
      'font-family': `${fontStack} !important`,
      'line-height': `${settings.lineHeight} !important`,
    },
  };
}
