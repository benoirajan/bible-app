import { db, type BibleVerse } from './database';

export async function importBibleVersion(
  versionId: string, 
  versionName: string, 
  language: string, 
  verses: BibleVerse[],
  onProgress?: (percentage: number) => void
) {
  return await db.transaction('rw', [db.bible_versions, db.bible_books, db.bible_verses], async () => {
    // 1. Clear existing verses for this version
    const existingVerses = await db.bible_verses.where('versionId').equals(versionId).primaryKeys();
    await db.bible_verses.bulkDelete(existingVerses);

    // 2. Upsert Version metadata
    await db.bible_versions.put({
      id: versionId,
      name: versionName,
      language: language
    });

    // 3. Extract and Upsert Book metadata
    const uniqueBooks = Array.from(new Set(verses.map(v => v.bookId)));
    for (let i = 0; i < uniqueBooks.length; i++) {
      const bookId = uniqueBooks[i];
      await db.bible_books.put({
        id: bookId,
        name: bookId.toUpperCase(),
        order: i + 1
      });
    }

    // 4. Bulk Add Verses in chunks
    const chunkSize = 5000;
    for (let i = 0; i < verses.length; i += chunkSize) {
      const chunk = verses.slice(i, i + chunkSize);
      await db.bible_verses.bulkAdd(chunk);
      if (onProgress) {
        onProgress(Math.round(((i + chunk.length) / verses.length) * 100));
      }
    }
  });
}

export async function importFullBible(
  versionId: string,
  versionName: string,
  language: string,
  jsonData: any,
  onProgress?: (percentage: number) => void
) {
  const verses: BibleVerse[] = [];
  
  // Transform scrollmapper format to our flat format
  for (const book of jsonData.books) {
    const bookId = book.name.toLowerCase().substring(0, 3);
    for (const chapter of book.chapters) {
      for (const verse of chapter.verses) {
        verses.push({
          id: `${versionId}-${bookId}-${chapter.chapter}-${verse.verse}`,
          versionId,
          bookId,
          chapter: chapter.chapter,
          verse: verse.verse,
          text: verse.text,
          syncStatus: 'synced'
        });
      }
    }
  }

  return await importBibleVersion(versionId, versionName, language, verses, onProgress);
}
