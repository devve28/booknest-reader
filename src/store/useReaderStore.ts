import { create } from 'zustand';
import { TocItem } from '../types';

type ActiveDrawer = 'none' | 'toc' | 'settings';

interface ReaderState {
  toc: TocItem[];
  activeDrawer: ActiveDrawer;
  isFullscreen: boolean;
  currentLocationLabel: string;

  setToc: (toc: TocItem[]) => void;
  setActiveDrawer: (drawer: ActiveDrawer) => void;
  toggleDrawer: (drawer: Exclude<ActiveDrawer, 'none'>) => void;
  setIsFullscreen: (value: boolean) => void;
  setCurrentLocationLabel: (label: string) => void;
  resetReaderState: () => void;
}

export const useReaderStore = create<ReaderState>((set, get) => ({
  toc: [],
  activeDrawer: 'none',
  isFullscreen: false,
  currentLocationLabel: '',

  setToc: (toc) => set({ toc }),
  setActiveDrawer: (activeDrawer) => set({ activeDrawer }),
  toggleDrawer: (drawer) =>
    set({ activeDrawer: get().activeDrawer === drawer ? 'none' : drawer }),
  setIsFullscreen: (isFullscreen) => set({ isFullscreen }),
  setCurrentLocationLabel: (currentLocationLabel) => set({ currentLocationLabel }),
  resetReaderState: () =>
    set({
      toc: [],
      activeDrawer: 'none',
      currentLocationLabel: '',
    }),
}));
