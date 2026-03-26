import Dexie, { type EntityTable } from 'dexie';

export interface Setting {
  id: string;
  value: string | number | boolean;
}

export interface BibleVersion {
  id: string;
  name: string;
  language: string;
}

export interface BibleBook {
  id: string;
  name: string;
  order: number;
}

export interface BibleVerse {
  id: string;
  versionId: string;
  bookId: string;
  chapter: number;
  verse: number;
  text: string;
}
export interface Note {
  id: string;
  verseId: string;
  updatedAt: number;
  deviceId: string;
  content: string;
  syncStatus?: 'synced' | 'changed';
}

export interface Highlight {
  id: string;
  verseId: string;
  updatedAt: number;
  color: string;
  syncStatus?: 'synced' | 'changed';
}

export interface Bookmark {
  id: string;
  bookId: string;
  chapter: number;
  versionId: string;
  verseStart?: number;
  verseEnd?: number;
  updatedAt: number;
  syncStatus?: 'synced' | 'changed';
}

db.version(6).stores({
  notes: 'id, verseId, updatedAt, deviceId, syncStatus',
  highlights: 'id, verseId, updatedAt, syncStatus',
  bookmarks: 'id, [bookId+chapter+versionId], verseStart, verseEnd, updatedAt, syncStatus'
});

export { db };

export interface SyncMeta {
  id: string;
  lastSyncTime: number;
}

export interface ReadingPlace {
  id: string;
  name: string;
  updatedAt: number;
}

export interface ReadingHistory {
  id: string; // we'll use 'current'
  versionId: string;
  bookId: string;
  chapter: number;
  updatedAt: number;
}

const db = new Dexie('BibleAppDB') as Dexie & {
  settings: EntityTable<Setting, 'id'>;
  bible_versions: EntityTable<BibleVersion, 'id'>;
  bible_books: EntityTable<BibleBook, 'id'>;
  bible_verses: EntityTable<BibleVerse, 'id'>;
  notes: EntityTable<Note, 'id'>;
  highlights: EntityTable<Highlight, 'id'>;
  bookmarks: EntityTable<Bookmark, 'id'>;
  sync_meta: EntityTable<SyncMeta, 'id'>;
  reading_places: EntityTable<ReadingPlace, 'id'>;
  reading_history: EntityTable<ReadingHistory, 'id'>;
};

// Schema declaration:
db.version(1).stores({
  settings: 'id'
});

db.version(2).stores({
  bible_versions: 'id, name, language',
  bible_books: 'id, name, order',
  bible_verses: 'id, [versionId+bookId+chapter], text',
  notes: 'id, verseId, updatedAt, deviceId',
  highlights: 'id, verseId, updatedAt',
  bookmarks: 'id, [bookId+chapter], verseId, updatedAt',
  sync_meta: 'id, lastSyncTime',
  reading_places: 'id, name, updatedAt'
});

db.version(3).stores({
  bookmarks: 'id, [bookId+chapter+versionId], updatedAt'
});

db.version(4).stores({
  bookmarks: 'id, [bookId+chapter+versionId], verseStart, verseEnd, updatedAt'
});

db.version(5).stores({
  reading_history: 'id, updatedAt'
});

export { db };

