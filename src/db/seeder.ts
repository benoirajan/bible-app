import { db, type BibleVerse } from './database';

const BOOK_NAME_MAP: Record<string, string> = {
  "Genesis": "gen", "Exodus": "exo", "Leviticus": "lev", "Numbers": "num", "Deuteronomy": "deu",
  "Joshua": "jos", "Judges": "jdg", "Ruth": "rut", "1 Samuel": "1sa", "2 Samuel": "2sa",
  "1 Kings": "1ki", "2 Kings": "2ki", "1 Chronicles": "1ch", "2 Chronicles": "2ch",
  "Ezra": "ezr", "Nehemiah": "neh", "Esther": "est", "Job": "job", "Psalms": "psa",
  "Proverbs": "pro", "Ecclesiastes": "ecc", "Song of Solomon": "sng", "Isaiah": "isa",
  "Jeremiah": "jer", "Lamentations": "lam", "Ezekiel": "eze", "Dan": "dan", "Hosea": "hos",
  "Joel": "joe", "Amos": "amo", "Obadiah": "oba", "Jonah": "jon", "Micah": "mic",
  "Nahum": "nah", "Habakkuk": "hab", "Zephaniah": "zep", "Haggai": "hag", "Zechariah": "zec",
  "Malachi": "mal", "Matthew": "mat", "Mark": "mrk", "Luke": "luk", "John": "jhn",
  "Acts": "act", "Romans": "rom", "1 Corinthians": "1co", "2 Corinthians": "2co",
  "Galatians": "gal", "Ephesians": "eph", "Philippians": "php", "Colossians": "col",
  "1 Thessalonians": "1th", "2 Thessalonians": "2th", "1 Timothy": "1ti", "2 Timothy": "2ti",
  "Titus": "tit", "Philemon": "phm", "Hebrews": "heb", "James": "jas", "1 Peter": "1pe",
  "2 Peter": "2pe", "1 John": "1jn", "2 John": "2jn", "3 John": "3jn", "Jude": "jud",
  "Revelation": "rev"
};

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
      // Find the original name from our map if possible for the display name
      const entry = Object.entries(BOOK_NAME_MAP).find(([_, id]) => id === bookId);
      const displayName = entry ? entry[0] : bookId.toUpperCase();
      
      await db.bible_books.put({
        id: bookId,
        name: displayName,
        order: i + 1
      });
    }

    // 4. Bulk Put Verses in chunks (Put is safer than Add as it handles existing keys)
    const chunkSize = 5000;
    for (let i = 0; i < verses.length; i += chunkSize) {
      const chunk = verses.slice(i, i + chunkSize);
      await db.bible_verses.bulkPut(chunk);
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
  
  for (const book of jsonData.books) {
    const bookId = BOOK_NAME_MAP[book.name] || book.name.toLowerCase().substring(0, 3);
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
