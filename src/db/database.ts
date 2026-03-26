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
}

export interface Highlight {
  id: string;
  verseId: string;
  updatedAt: number;
  color: string;
}

export interface Bookmark {
  id: string;
  verseId: string;
  updatedAt: number;
}

export interface SyncMeta {
  id: string;
  lastSyncTime: number;
}

export interface ReadingPlace {
  id: string;
  name: string;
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
  bookmarks: 'id, verseId, updatedAt',
  sync_meta: 'id, lastSyncTime',
  reading_places: 'id, name, updatedAt'
});

export { db };
