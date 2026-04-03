import { useState, useEffect } from 'react'
import { db } from './db/database'
import { useSettings, useNotes, useVerses, useSync, useSyncMeta } from './db/hooks'
import { importBibleVersion, importFullBible } from './db/seeder'
import { supabase } from './lib/supabase'
import { SettingsProvider } from './context/SettingsContext'
import Reader from './components/Reader'
import Navigation from './components/Navigation'
import Search from './components/Search'
import CloudSync from './components/CloudSync'
import DataSection from './components/DataSection'
import QuickNote from './components/QuickNote'
import StatusIndicator from './components/StatusIndicator'
import './App.css'

function App() {
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [noteContent, setNoteContent] = useState('')
  const [importProgress, setImportProgress] = useState<number | null>(null)
  const [fullImportProgress, setFullImportProgress] = useState<number | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [fullImportError, setFullImportError] = useState<string | null>(null)
  const [connectionMessage, setConnectionMessage] = useState<string | null>(null)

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
    const verseId = selectedVerses
      ? `${currentBookId}-${currentChapter}-${selectedVerses.start}-${selectedVerses.end}`
      : `${currentBookId}-${currentChapter}`;
    await db.notes.add({
      id: crypto.randomUUID(),
      verseId,
      updatedAt: Date.now(),
      deviceId: 'local',
      content: noteContent,
      syncStatus: 'changed'
    });
    setNoteContent('');
  };

  const runImport = async () => {
    setImportProgress(0);
    setImportError(null);
    try {
      const response = await fetch('/data/kjv_sample.json');
      const data = await response.json();
      await importBibleVersion('kjv', 'King James Version', 'en', data, (progress) => {
        setImportProgress(progress);
      });
      setTimeout(() => setImportProgress(null), 2000); // Clear progress after 2s
    } catch (err) {
      console.error('Import failed', err);
      setImportError(err instanceof Error ? err.message : 'Import failed');
      setImportProgress(null);
    }
  };

  const runFullImport = async () => {
    setFullImportProgress(0);
    setFullImportError(null);
    try {
      const response = await fetch('/data/kjv_full.json');
      const data = await response.json();
      await importFullBible('kjv', 'King James Version', 'en', data, (progress) => {
        setFullImportProgress(progress);
      });
      setTimeout(() => setFullImportProgress(null), 2000);
    } catch (err) {
      console.error('Full import failed', err);
      setFullImportError(err instanceof Error ? err.message : 'Full import failed');
      setFullImportProgress(null);
    }
  };

  const checkCloudConnection = async () => {
    setConnectionMessage(null);
    try {
      // Simple count query to check connection
      const { count, error } = await supabase.from('notes').select('*', { count: 'exact', head: true });
      if (error) throw error;
      setConnectionMessage('Cloud Connection Successful! Count: ' + (count || 0));
    } catch (error) {
      console.error('Cloud Connection Failed', error);
      setConnectionMessage('Cloud Connection Failed. Check console for details.');
    }
  };

  const setupComplete = settings?.find(s => s.id === 'init')?.value === true;

  return (
    <SettingsProvider>
      <StatusIndicator isOnline={isOnline} db={db} setupComplete={setupComplete} />
      
      <main className="main-container">
        <header className="app-header">
          <h1 className="app-title">Bible Study App</h1>
          <p className="app-subtitle">Deepen your study with notes, highlights, and bookmarks.</p>
        </header>

        <div className="grid-layout">
          <aside>
            <Navigation 
              currentBookId={currentBookId} 
              currentChapter={currentChapter} 
              onBookChange={handleBookChange} 
              onChapterChange={handleChapterChange}
              onBookmarkNavigate={handleBookmarkNavigate}
            />
            
            <CloudSync 
              isSyncing={isSyncing} 
              syncMeta={syncMeta} 
              startSync={startSync} 
              connectionMessage={connectionMessage} 
              checkCloudConnection={checkCloudConnection} 
            />

            <DataSection 
              importProgress={importProgress} 
              runImport={runImport} 
              importError={importError} 
              fullImportProgress={fullImportProgress} 
              runFullImport={runFullImport} 
              fullImportError={fullImportError} 
            />
          </aside>

          <section>
            <Search onNavigate={handleBookmarkNavigate} />

            <div className="reader-section">
              <Reader 
                versionId='kjv' 
                bookId={currentBookId} 
                chapter={currentChapter} 
                autoSelectRange={selectedVerses || undefined}
              />
            </div>

            <QuickNote 
              noteContent={noteContent} 
              setNoteContent={setNoteContent} 
              saveNote={saveNote} 
              notes={notes} 
            />
          </section>
        </div>
      </main>
    </SettingsProvider>
  )
}

export default App
