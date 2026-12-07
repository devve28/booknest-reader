import { Book, ParsedFb2Chapter, ParsedFb2Data } from '../types';
import { validateBookFile } from '../utils/validators';
import { extractEpubMetadata } from './epubService';
import { extractPdfMetadata } from './pdfService';
import { saveBookBinary } from './db';

/**
 * Парсит XML-структуру файла FB2: извлекает метаданные, обложку и главы.
 */
export function parseFb2Buffer(buffer: ArrayBuffer, fallbackTitle: string): ParsedFb2Data {
  const decoder = new TextDecoder('utf-8');
  let xmlText = decoder.decode(buffer);

  const encodingMatch = xmlText.slice(0, 200).match(/encoding=["']([^"']+)["']/i);
  if (encodingMatch && encodingMatch[1].toLowerCase() === 'windows-1251') {
    xmlText = new TextDecoder('windows-1251').decode(buffer);
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');

  const parserError = doc.querySelector('parsererror');
  if (parserError) {
    throw new Error('Файл FB2 повреждён или содержит некорректный XML.');
  }

  const titleEl = doc.querySelector('description > title-info > book-title');
  const title = titleEl?.textContent?.trim() || fallbackTitle;

  const firstName = doc.querySelector('description > title-info > author > first-name')?.textContent?.trim() ?? '';
  const lastName = doc.querySelector('description > title-info > author > last-name')?.textContent?.trim() ?? '';
  const author = [firstName, lastName].filter(Boolean).join(' ') || 'Неизвестный автор';

  const binaries = new Map<string, string>();
  doc.querySelectorAll('binary').forEach((bin) => {
    const id = bin.getAttribute('id');
    const contentType = bin.getAttribute('content-type') || 'image/jpeg';
    const base64 = bin.textContent?.replace(/\s+/g, '');
    if (id && base64) {
      binaries.set(id, `data:${contentType};base64,${base64}`);
    }
  });

  let coverUrl: string | null = null;
  const coverImageHref =
    doc.querySelector('description > title-info > coverpage > image')?.getAttribute('l:href') ??
    doc.querySelector('description > title-info > coverpage > image')?.getAttribute('xlink:href');

  if (coverImageHref) {
    const cleanId = coverImageHref.replace(/^#/, '');
    coverUrl = binaries.get(cleanId) ?? null;
  }

  const sections = Array.from(doc.querySelectorAll('body > section'));
  const chapters: ParsedFb2Chapter[] = sections.map((section, idx) => {
    const secTitle = section.querySelector(':scope > title')?.textContent?.trim() || `Глава ${idx + 1}`;
    const paragraphs = Array.from(section.querySelectorAll('p, subtitle, cite, epigraph'))
      .map((p) => `<p class="mb-4 indent-6">${p.textContent?.trim() ?? ''}</p>`)
      .join('');

    return {
      id: `fb2-sec-${idx}`,
      title: secTitle,
      contentHtml: paragraphs || '<p class="text-slate-400">Пустой раздел</p>',
    };
  });

  if (chapters.length === 0) {
    const bodyText = doc.querySelector('body')?.textContent?.trim() || '';
    chapters.push({
      id: 'fb2-sec-0',
      title: title,
      contentHtml: `<p class="mb-4">${bodyText}</p>`,
    });
  }

  return { title, author, coverUrl, chapters };
}

/**
 * Обрабатывает загруженный пользователем файл: валидирует, извлекает метаданные
 * и сохраняет бинарные данные в IndexedDB.
 */
export async function processUploadedBookFile(file: File): Promise<Book> {
  const validation = validateBookFile(file);
  if (!validation.valid || !validation.format) {
    throw new Error(validation.error || 'Ошибка валидации файла.');
  }

  const buffer = await file.arrayBuffer();
  const fallbackTitle = file.name.replace(/\.[^/.]+$/, '');
  const id = crypto.randomUUID();

  let title = fallbackTitle;
  let author = 'Неизвестный автор';
  let coverUrl: string | null = null;
  let totalPages: number | undefined;

  if (validation.format === 'epub') {
    const meta = await extractEpubMetadata(buffer, fallbackTitle);
    title = meta.title;
    author = meta.author;
    coverUrl = meta.coverUrl;
  } else if (validation.format === 'pdf') {
    const meta = await extractPdfMetadata(buffer, fallbackTitle);
    title = meta.title;
    author = meta.author;
    coverUrl = meta.coverUrl;
    totalPages = meta.totalPages;
  } else if (validation.format === 'fb2') {
    const meta = parseFb2Buffer(buffer, fallbackTitle);
    title = meta.title;
    author = meta.author;
    coverUrl = meta.coverUrl;
    totalPages = meta.chapters.length;
  }

  await saveBookBinary(id, buffer);

  const newBook: Book = {
    id,
    title,
    author,
    format: validation.format,
    coverUrl,
    fileSize: file.size,
    addedAt: Date.now(),
    progress: {
      location: validation.format === 'epub' ? '' : 1,
      percentage: 0,
      currentPage: 1,
      totalPages,
      updatedAt: Date.now(),
    },
    bookmarks: [],
  };

  return newBook;
}
