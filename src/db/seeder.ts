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

    // 3. Extract and Upsert Book metadata (unique books in this import)
    const uniqueBooks = Array.from(new Set(verses.map(v => v.bookId)));
    for (const bookId of uniqueBooks) {
      // For a real app, we'd have a full list of names. For sample, we use the ID as name.
      await db.bible_books.put({
        id: bookId,
        name: bookId.toUpperCase(),
        order: 1 // Default order for sample
      });
    }

    // 4. Bulk Add Verses in chunks to simulate/show progress
    const chunkSize = 100;
    for (let i = 0; i < verses.length; i += chunkSize) {
      const chunk = verses.slice(i, i + chunkSize);
      await db.bible_verses.bulkAdd(chunk);
      if (onProgress) {
        onProgress(Math.round(((i + chunk.length) / verses.length) * 100));
      }
    }
  });
}
