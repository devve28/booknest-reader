import React, { useEffect } from 'react';
import { Library } from '../components/Library';
import { useLibraryStore } from '../store/useLibraryStore';

export const LibraryPage: React.FC = () => {
  const loadLibrary = useLibraryStore((state) => state.loadLibrary);

  useEffect(() => {
    void loadLibrary();
  }, [loadLibrary]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Library />
    </div>
  );
};
