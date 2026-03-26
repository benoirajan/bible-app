import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './database';
import { syncAll } from './syncService';

export function useSettings() {
  return useLiveQuery(() => db.settings.toArray());
}

export function useNotes() {
  return useLiveQuery(() => db.notes.toArray());
}

export function useVerses() {
  return useLiveQuery(() => db.bible_verses.toArray());
}

export function useBooks() {
  return useLiveQuery(() => db.bible_books.orderBy('order').toArray());
}

export function useChapterVerses(versionId: string, bookId: string, chapter: number) {
  const verses = useLiveQuery(
    () => db.bible_verses
      .where('[versionId+bookId+chapter]')
      .equals([versionId, bookId, chapter])
      .sortBy('verse'),
    [versionId, bookId, chapter]
  );

  return {
    verses: verses || [],
    isLoading: verses === undefined,
    error: null 
  };
}

export function useChapterHighlights(verseIds: string[]) {
  return useLiveQuery(
    () => db.highlights.where('verseId').anyOf(verseIds).toArray(),
    [verseIds]
  );
}

export function useChapterNotes(verseIds: string[]) {
  return useLiveQuery(
    () => db.notes.where('verseId').anyOf(verseIds).toArray(),
    [verseIds]
  );
}

export function useBookmarks() {
  return useLiveQuery(() => db.bookmarks.orderBy('updatedAt').reverse().toArray());
}

export function useReadingHistory() {
  return useLiveQuery(() => db.reading_history.get('current'));
}

export function useSyncMeta() {
  return useLiveQuery(() => db.sync_meta.get('last_sync'));
}

export function useSync() {
  const [isSyncing, setIsSyncing] = useState(false);

  const startSync = async () => {
    setIsSyncing(true);
    try {
      await syncAll();
    } catch (error) {
      console.error('Sync failed', error);
      alert('Sync failed. Check console for details.');
    } finally {
      setIsSyncing(false);
    }
  };

  return { isSyncing, startSync };
}
