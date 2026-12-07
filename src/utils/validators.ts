import { BookFormat } from '../types';

const ALLOWED_EXTENSIONS: Record<string, BookFormat> = {
  epub: 'epub',
  pdf: 'pdf',
  fb2: 'fb2',
};

const MAX_FILE_SIZE_BYTES = 150 * 1024 * 1024;

export interface ValidationResult {
  valid: boolean;
  format?: BookFormat;
  error?: string;
}

/**
 * Проверяет корректность формата и размера загружаемого файла книги.
 */
export function validateBookFile(file: File): ValidationResult {
  if (!file || file.size === 0) {
    return { valid: false, error: 'Файл пуст или повреждён.' };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { valid: false, error: 'Размер файла превышает лимит в 150 МБ.' };
  }

  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  const format = ALLOWED_EXTENSIONS[extension];

  if (!format) {
    return {
      valid: false,
      error: `Неподдерживаемый формат (.${extension}). Допустимы: .epub, .pdf, .fb2`,
    };
  }

  return { valid: true, format };
}
