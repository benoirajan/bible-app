import { useState, useEffect } from 'react'
import { db } from './db/database'
import { useSettings, useNotes, useVerses } from './db/hooks'
import { importBibleVersion } from './db/seeder'
import { mockSyncApi } from './api/sync'
import { supabase } from './lib/supabase'
import Reader from './components/Reader'
import Navigation from './components/Navigation'
import Search from './components/Search'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import heroImg from './assets/hero.png'
import './App.css'

function App() {
  const [count, setCount] = useState(0)
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [noteContent, setNoteContent] = useState('')
  const [importProgress, setImportProgress] = useState<number | null>(null)
  const [isSyncing, setIsSyncing] = useState(false)
  
  const [currentBookId, setCurrentBookId] = useState('gen');
  const [currentChapter, setCurrentChapter] = useState(1);
  const [selectedVerses, setSelectedVerses] = useState<{ start: number; end: number } | null>(null);
  
  const settings = useSettings();
  const notes = useNotes();
  const verses = useVerses();

  // Reset selection when changing book/chapter manually
  const handleBookChange = (bookId: string) => {
    setCurrentBookId(bookId);
    setSelectedVerses(null);
  };

  const handleChapterChange = (chapter: number) => {
    setCurrentChapter(chapter);
    setSelectedVerses(null);
  };

  const handleBookmarkNavigate = (bookId: string, chapter: number, verseStart?: number, verseEnd?: number) => {
    setCurrentBookId(bookId);
    setCurrentChapter(chapter);
    if (verseStart !== undefined && verseEnd !== undefined) {
      setSelectedVerses({ start: verseStart, end: verseEnd });
    } else {
      setSelectedVerses(null);
    }
  };

  useEffect(() => {
    const initDB = async () => {
      const count = await db.settings.count();
      if (count === 0) {
        await db.settings.add({ id: 'init', value: true });
      }
    };
    initDB();

    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const saveNote = async () => {
    if (!noteContent.trim()) return;
    await db.notes.add({
      id: crypto.randomUUID(),
      verseId: 'test-1',
      updatedAt: Date.now(),
      deviceId: 'local',
      content: noteContent
    });
    setNoteContent('');
  };

  const runImport = async () => {
    setImportProgress(0);
    try {
      const response = await fetch('/data/kjv_sample.json');
      const data = await response.json();
      await importBibleVersion('kjv', 'King James Version', 'en', data, (progress) => {
        setImportProgress(progress);
      });
      setTimeout(() => setImportProgress(null), 2000); // Clear progress after 2s
    } catch (err) {
      console.error('Import failed', err);
      setImportProgress(null);
    }
  };

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const localNotes = await db.notes.toArray();
      const localHighlights = await db.highlights.toArray();
      const localBookmarks = await db.bookmarks.toArray();

      const result = await mockSyncApi({
        notes: localNotes,
        highlights: localHighlights,
        bookmarks: localBookmarks
      });

      if (result.success) {
        alert('Sync successful! Server time: ' + new Date(result.serverTime).toLocaleString());
      }
    } catch (error) {
      console.error('Sync failed', error);
      alert('Sync failed');
    } finally {
      setIsSyncing(false);
    }
  };

  const checkCloudConnection = async () => {
    try {
      // Simple count query to check connection
      const { count, error } = await supabase.from('notes').select('*', { count: 'exact', head: true });
      if (error) throw error;
      console.log('Connection Successful');
      alert('Cloud Connection Successful! Count: ' + (count || 0));
    } catch (error) {
      console.error('Cloud Connection Failed', error);
      alert('Cloud Connection Failed. Check console for details.');
    }
  };

  const setupComplete = settings?.find(s => s.id === 'init')?.value === true;

  return (
    <>
      <div style={{ position: 'fixed', top: 10, right: 10, padding: '5px 10px', borderRadius: '5px', backgroundColor: isOnline ? '#4caf50' : '#f44336', color: 'white', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px', zIndex: 1000 }}>
        <div>Status: {isOnline ? 'Online' : 'Offline'}</div>
        <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>DB Version: {db.verno}</div>
        <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>Setup: {setupComplete ? 'Complete' : 'Initializing...'}</div>
      </div>
      
      <section id="center">
        <div style={{ marginBottom: '20px', padding: '15px', border: '1px solid #ccc', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3>Database Operations</h3>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={runImport} disabled={importProgress !== null}>
              {importProgress !== null ? `Importing ${importProgress}%` : 'Import KJV Sample'}
            </button>
            <button onClick={handleSync} disabled={isSyncing}>
              {isSyncing ? 'Syncing...' : 'Sync Now'}
            </button>
            <button onClick={checkCloudConnection}>Check Cloud Connection</button>
          </div>
          {importProgress !== null && (
            <div style={{ width: '100%', height: '8px', background: '#eee', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ width: `${importProgress}%`, height: '100%', background: '#2196f3', transition: 'width 0.2s' }}></div>
            </div>
          )}
        </div>

        <div style={{ marginBottom: '20px', padding: '15px', border: '1px solid #ccc', borderRadius: '8px' }}>
          <h3>Personal Notes</h3>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
            <input 
              type="text" 
              value={noteContent} 
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Add a note..."
              style={{ flex: 1, padding: '8px' }}
            />
            <button onClick={saveNote}>Save Note</button>
          </div>
          <ul style={{ listStyle: 'none', padding: 0, textAlign: 'left', maxHeight: '150px', overflowY: 'auto' }}>
            {notes?.map(note => (
              <li key={note.id} style={{ padding: '8px', borderBottom: '1px solid #eee' }}>
                <small style={{ color: '#666' }}>{new Date(note.updatedAt).toLocaleString()}</small>
                <div>{note.content}</div>
              </li>
            ))}
          </ul>
        </div>

        {verses && verses.length > 0 && (
          <div style={{ marginBottom: '20px', padding: '15px', border: '1px solid #ccc', borderRadius: '8px', textAlign: 'left' }}>
            <h3>Imported Bible Verses</h3>
            <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
              {verses.map(v => (
                <div key={v.id} style={{ marginBottom: '8px' }}>
                  <strong>{v.bookId.toUpperCase()} {v.chapter}:{v.verse}</strong> {v.text}
                </div>
              ))}
            </div>
          </div>
        )}

        <Navigation 
          currentBookId={currentBookId} 
          currentChapter={currentChapter} 
          onBookChange={handleBookChange} 
          onChapterChange={handleChapterChange}
          onBookmarkNavigate={handleBookmarkNavigate}
        />

        <Search onNavigate={handleBookmarkNavigate} />

        <div style={{ marginBottom: '20px', border: '1px solid #4caf50', borderRadius: '8px', background: '#fff' }}>
          <Reader 
            versionId='kjv' 
            bookId={currentBookId} 
            chapter={currentChapter} 
            autoSelectRange={selectedVerses || undefined}
          />
        </div>

        <div className="hero">
          <img src={heroImg} className="base" width="170" height="179" alt="" />
          <img src={reactLogo} className="framework" alt="React logo" />
          <img src={viteLogo} className="vite" alt="Vite logo" />
        </div>
        <div>
          <h1>Get started</h1>
          <p>
            Edit <code>src/App.tsx</code> and save to test <code>HMR</code>
          </p>
        </div>
        <button
          className="counter"
          onClick={() => setCount((count) => count + 1)}
        >
          Count is {count}
        </button>
      </section>

      <div className="ticks"></div>

      <section id="next-steps">
        <div id="docs">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#documentation-icon"></use>
          </svg>
          <h2>Documentation</h2>
          <p>Your questions, answered</p>
          <ul>
            <li>
              <a href="https://vite.dev/" target="_blank">
                <img className="logo" src={viteLogo} alt="" />
                Explore Vite
              </a>
            </li>
            <li>
              <a href="https://react.dev/" target="_blank">
                <img className="button-icon" src={reactLogo} alt="" />
                Learn more
              </a>
            </li>
          </ul>
        </div>
        <div id="social">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#social-icon"></use>
          </svg>
          <h2>Connect with us</h2>
          <p>Join the Vite community</p>
          <ul>
            <li>
              <a href="https://github.com/vitejs/vite" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#github-icon"></use>
                </svg>
                GitHub
              </a>
            </li>
            <li>
              <a href="https://chat.vite.dev/" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#discord-icon"></use>
                </svg>
                Discord
              </a>
            </li>
            <li>
              <a href="https://x.com/vite_js" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#x-icon"></use>
                </svg>
                X.com
              </a>
            </li>
            <li>
              <a href="https://bsky.app/profile/vite.dev" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#bluesky-icon"></use>
                </svg>
                Bluesky
              </a>
            </li>
          </ul>
        </div>
      </section>

      <div className="ticks"></div>
      <section id="spacer"></section>
    </>
  )
}

export default App
