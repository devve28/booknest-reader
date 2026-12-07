import { useEffect } from 'react';

interface UseKeyboardNavOptions {
  onNext: () => void;
  onPrev: () => void;
  onToggleFullscreen: () => void;
  onEscape: () => void;
  enabled?: boolean;
}

/**
 * Подключает глобальные клавиатурные сокращения для навигации в читалке.
 */
export function useKeyboardNav({
  onNext,
  onPrev,
  onToggleFullscreen,
  onEscape,
  enabled = true,
}: UseKeyboardNavOptions): void {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      switch (e.key) {
        case 'ArrowRight':
        case ' ':
          e.preventDefault();
          onNext();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          onPrev();
          break;
        case 'f':
        case 'F':
        case 'а':
        case 'А':
          e.preventDefault();
          onToggleFullscreen();
          break;
        case 'Escape':
          onEscape();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNext, onPrev, onToggleFullscreen, onEscape, enabled]);
}
