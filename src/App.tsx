import { useState, useEffect } from 'react'
import { db } from './db/database'
import { useSettings, useNotes, useVerses, useSync, useSyncMeta } from './db/hooks'
import { importBibleVersion, importFullBible } from './db/seeder'
import { supabase } from './lib/supabase'
import { SettingsProvider } from './context/SettingsContext'
import Reader from './components/Reader'
import Navigation from './components/Navigation'
import Search from './components/Search'
import './App.css'

function App() {
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [noteContent, setNoteContent] = useState('')
  const [importProgress, setImportProgress] = useState<number | null>(null)
  const [fullImportProgress, setFullImportProgress] = useState<number | null>(null)
  
  const [currentBookId, setCurrentBookId] = useState('gen');
  const [currentChapter, setCurrentChapter] = useState(1);
  const [selectedVerses, setSelectedVerses] = useState<{ start: number; end: number } | null>(null);
  
  const settings = useSettings();
  const notes = useNotes();
  const verses = useVerses();
  const { isSyncing, startSync } = useSync();
  const syncMeta = useSyncMeta();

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
      content: noteContent,
      syncStatus: 'changed'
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

  const runFullImport = async () => {
    setFullImportProgress(0);
    try {
      const response = await fetch('/data/kjv_full.json');
      const data = await response.json();
      await importFullBible('kjv', 'King James Version', 'en', data, (progress) => {
        setFullImportProgress(progress);
      });
      setTimeout(() => setFullImportProgress(null), 2000);
    } catch (err) {
      console.error('Full import failed', err);
      setFullImportProgress(null);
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
    <SettingsProvider>
      <div style={{ position: 'fixed', top: 10, right: 10, padding: '5px 10px', borderRadius: '5px', backgroundColor: isOnline ? '#4caf50' : '#f44336', color: 'white', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px', zIndex: 1000 }}>
        <div>Status: {isOnline ? 'Online' : 'Offline'}</div>
        <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>DB Version: {db.verno}</div>
        <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>Setup: {setupComplete ? 'Complete' : 'Initializing...'}</div>
      </div>
      
      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
        <header style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h1 style={{ fontSize: '2.5rem', color: '#2c3e50', marginBottom: '10px' }}>Bible Study App</h1>
          <p style={{ color: '#7f8c8d' }}>Deepen your study with notes, highlights, and bookmarks.</p>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '30px', alignItems: 'start' }}>
          <aside>
            <Navigation 
              currentBookId={currentBookId} 
              currentChapter={currentChapter} 
              onBookChange={handleBookChange} 
              onChapterChange={handleChapterChange}
              onBookmarkNavigate={handleBookmarkNavigate}
            />
            
            <div style={{ marginBottom: '20px', padding: '15px', border: '1px solid #ccc', borderRadius: '8px' }}>
              <h3>Cloud Sync</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button 
                  onClick={startSync} 
                  disabled={isSyncing}
                  style={{ width: '100%', padding: '10px', backgroundColor: '#3498db', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                  {isSyncing ? 'Syncing...' : 'Sync Now'}
                </button>
                {syncMeta?.lastSyncTime && (
                  <div style={{ fontSize: '0.75rem', color: '#666', textAlign: 'center' }}>
                    Last: {new Date(syncMeta.lastSyncTime).toLocaleString()}
                  </div>
                )}
                <button 
                  onClick={checkCloudConnection}
                  style={{ width: '100%', padding: '6px', background: 'none', border: '1px solid #ccc', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem' }}
                >
                  Check Connection
                </button>
              </div>
            </div>

            <div style={{ marginBottom: '20px', padding: '15px', border: '1px solid #ccc', borderRadius: '8px' }}>
              <h3>Settings & Data</h3>
              <button 
                onClick={runImport} 
                disabled={importProgress !== null}
                style={{ width: '100%', padding: '8px', marginBottom: '8px' }}
              >
                {importProgress !== null ? `Importing ${importProgress}%` : 'Import KJV Sample'}
              </button>
              {importProgress !== null && (
                <div style={{ width: '100%', height: '4px', background: '#eee', borderRadius: '2px', overflow: 'hidden', marginBottom: '8px' }}>
                  <div style={{ width: `${importProgress}%`, height: '100%', background: '#2196f3' }}></div>
                </div>
              )}
              <button 
                onClick={runFullImport} 
                disabled={fullImportProgress !== null}
                style={{ width: '100%', padding: '8px', marginBottom: '8px', backgroundColor: '#27ae60', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
              >
                {fullImportProgress !== null ? `Importing Full Bible ${fullImportProgress}%` : 'Download Full Bible (KJV)'}
              </button>
              {fullImportProgress !== null && (
                <div style={{ width: '100%', height: '4px', background: '#eee', borderRadius: '2px', overflow: 'hidden', marginBottom: '8px' }}>
                  <div style={{ width: `${fullImportProgress}%`, height: '100%', background: '#2ecc71' }}></div>
                </div>
              )}
            </div>
          </aside>

          <section>
            <Search onNavigate={handleBookmarkNavigate} />

            <div style={{ marginBottom: '30px', border: '1px solid #4caf50', borderRadius: '12px', background: '#fff', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
              <Reader 
                versionId='kjv' 
                bookId={currentBookId} 
                chapter={currentChapter} 
                autoSelectRange={selectedVerses || undefined}
              />
            </div>

            <div style={{ marginBottom: '20px', padding: '20px', border: '1px solid #ccc', borderRadius: '8px', background: '#f9f9f9' }}>
              <h3>Quick Note</h3>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '15px' }}>
                <input 
                  type="text" 
                  value={noteContent} 
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Add a quick thought..."
                  style={{ flex: 1, padding: '10px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
                <button onClick={saveNote} style={{ padding: '10px 20px', backgroundColor: '#27ae60', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Save</button>
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, maxHeight: '200px', overflowY: 'auto' }}>
                {notes?.slice().reverse().map(note => (
                  <li key={note.id} style={{ padding: '10px', borderBottom: '1px solid #eee', fontSize: '0.9rem' }}>
                    <small style={{ color: '#95a5a6' }}>{new Date(note.updatedAt).toLocaleString()}</small>
                    <div style={{ marginTop: '4px' }}>{note.content}</div>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </main>
    </SettingsProvider>
  )
}

export default App
