import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useChapterVerses, useChapterHighlights, useChapterNotes } from '../db/hooks';
import { db } from '../db/database';
import NoteModal from './NoteModal';
import { useSettingsContext, type Theme } from '../context/SettingsContext';

interface ReaderProps {
  versionId: string;
  bookId: string;
  chapter: number;
  autoSelectRange?: { start: number; end: number };
}

const Reader: React.FC<ReaderProps> = ({ versionId, bookId, chapter, autoSelectRange }) => {
  const { theme, fontSize, lineSpacing, setTheme, setFontSize } = useSettingsContext();
  const [showSettings, setShowSettings] = useState(false);
  const [isParagraphMode, setIsParagraphMode] = useState(true);
  const [selectedVerseIds, setSelectedVerseIds] = useState<Set<string>>(new Set());
  const [editingNoteVerseId, setEditingNoteVerseId] = useState<string | null>(null);
  
  const { verses, isLoading } = useChapterVerses(versionId, bookId, chapter);
  
  const currentBookmark = useLiveQuery(
    () => db.bookmarks
      .where('[bookId+chapter+versionId]')
      .equals([bookId, chapter, versionId])
      .filter(bm => bm.verseStart === undefined)
      .first(),
    [bookId, chapter, versionId]
  );

  const isBookmarked = !!currentBookmark;

  const toggleBookmark = async () => {
    if (isBookmarked) {
      await db.bookmarks.delete(currentBookmark.id);
    } else {
      await db.bookmarks.add({
        id: crypto.randomUUID(),
        bookId,
        chapter,
        versionId,
        updatedAt: Date.now(),
        syncStatus: 'changed'
      });
    }
  };

  const handleRangeBookmark = async () => {
    if (selectedVerseIds.size === 0) return;
    
    const selectedVerses = verses.filter(v => selectedVerseIds.has(v.id));
    const verseNumbers = selectedVerses.map(v => v.verse);
    const verseStart = Math.min(...verseNumbers);
    const verseEnd = Math.max(...verseNumbers);

    await db.bookmarks.add({
      id: crypto.randomUUID(),
      bookId,
      chapter,
      versionId,
      verseStart,
      verseEnd,
      updatedAt: Date.now(),
      syncStatus: 'changed'
    });
    
    setSelectedVerseIds(new Set());
  };

  React.useEffect(() => {
    if (autoSelectRange && verses.length > 0) {
      const idsToSelect = verses
        .filter(v => v.verse >= autoSelectRange.start && v.verse <= autoSelectRange.end)
        .map(v => v.id);
      setSelectedVerseIds(new Set(idsToSelect));
    } else {
      setSelectedVerseIds(new Set());
    }
  }, [bookId, chapter, autoSelectRange, verses.length]);

  React.useEffect(() => {
    const timer = setTimeout(async () => {
      await db.reading_history.put({
        id: 'current',
        versionId,
        bookId,
        chapter,
        updatedAt: Date.now()
      });
    }, 2000);

    return () => clearTimeout(timer);
  }, [versionId, bookId, chapter]);

  const verseIds = verses.map(v => v.id);
  const highlights = useChapterHighlights(verseIds) || [];
  const notes = useChapterNotes(verseIds) || [];

  const containerStyle: React.CSSProperties = {
    maxWidth: '65ch',
    margin: '0 auto',
    padding: '20px',
    lineHeight: lineSpacing,
    fontSize: `${fontSize}px`,
    fontFamily: 'Georgia, serif',
    textAlign: 'left',
    color: theme === 'dark' ? '#e0e0e0' : (theme === 'sepia' ? '#5b4636' : '#333'),
    backgroundColor: theme === 'dark' ? '#1a1a1a' : (theme === 'sepia' ? '#f4ecd8' : '#ffffff'),
    position: 'relative',
    minHeight: '100vh',
    transition: 'background-color 0.3s, color 0.3s'
  };

  const verseNumberStyle: React.CSSProperties = {
    fontSize: '0.7em',
    color: theme === 'dark' ? '#4caf50' : '#4caf50',
    fontWeight: 'bold',
    marginRight: '4px',
    verticalAlign: 'super'
  };

  const toggleVerseSelection = (verseId: string) => {
    const newSelected = new Set(selectedVerseIds);
    if (newSelected.has(verseId)) {
      newSelected.delete(verseId);
    } else {
      newSelected.add(verseId);
    }
    setSelectedVerseIds(newSelected);
  };

  const handleHighlight = async (color: string) => {
    const newHighlights = Array.from(selectedVerseIds).map(verseId => ({
      id: crypto.randomUUID(),
      verseId,
      color,
      updatedAt: Date.now(),
      syncStatus: 'changed'
    }));
    
    await db.highlights.bulkPut(newHighlights);
    setSelectedVerseIds(new Set());
  };

  const handleClearHighlight = async () => {
    const highlightIdsToDelete: string[] = [];
    selectedVerseIds.forEach(verseId => {
      const h = highlights.find(h => h.verseId === verseId);
      if (h) {
        highlightIdsToDelete.push(h.id);
      }
    });
    
    if (highlightIdsToDelete.length > 0) {
      await db.highlights.bulkDelete(highlightIdsToDelete);
    }
    setSelectedVerseIds(new Set());
  };

  if (isLoading) {
    return <div style={containerStyle}>Loading Chapter...</div>;
  }

  if (!verses || verses.length === 0) {
    return <div style={containerStyle}>No verses found for this chapter.</div>;
  }

  const highlightMap = new Map(highlights.map(h => [h.verseId, h.color]));
  const noteMap = new Map(notes.map(n => [n.verseId, n.content]));

  const getVerseStyle = (verseId: string): React.CSSProperties => {
    const isSelected = selectedVerseIds.has(verseId);
    const highlightColor = highlightMap.get(verseId);
    
    return {
      backgroundColor: isSelected ? '#e3f2fd' : (highlightColor || 'transparent'),
      cursor: 'pointer',
      padding: '2px 4px',
      borderRadius: '4px',
      transition: 'background-color 0.2s',
      color: (isSelected || highlightColor) ? '#333' : 'inherit'
    };
  };

  const openNoteForSelection = () => {
    if (selectedVerseIds.size > 0) {
      setEditingNoteVerseId(Array.from(selectedVerseIds)[0]);
    }
  };

  return (
    <div style={containerStyle}>
      {editingNoteVerseId && (
        <NoteModal 
          verseId={editingNoteVerseId} 
          onClose={() => {
            setEditingNoteVerseId(null);
            setSelectedVerseIds(new Set());
          }} 
        />
      )}

      {showSettings && (
        <div style={{
          position: 'absolute',
          top: '60px',
          right: '20px',
          background: theme === 'dark' ? '#333' : '#fff',
          border: `1px solid ${theme === 'dark' ? '#444' : '#ddd'}`,
          borderRadius: '8px',
          padding: '16px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          zIndex: 1002,
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          minWidth: '200px'
        }}>
          <div>
            <div style={{ fontSize: '0.8rem', marginBottom: '8px', color: theme === 'dark' ? '#aaa' : '#666' }}>THEME</div>
            <div style={{ display: 'flex', gap: '8px' }}>
              {(['light', 'dark', 'sepia'] as Theme[]).map(t => (
                <button
                  key={t}
                  onClick={() => setTheme(t)}
                  style={{
                    flex: 1,
                    padding: '6px',
                    borderRadius: '4px',
                    border: theme === t ? '2px solid #2196f3' : '1px solid #ccc',
                    background: t === 'dark' ? '#1a1a1a' : (t === 'sepia' ? '#f4ecd8' : '#fff'),
                    color: t === 'dark' ? '#fff' : (t === 'sepia' ? '#5b4636' : '#000'),
                    cursor: 'pointer',
                    textTransform: 'capitalize'
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', marginBottom: '8px', color: theme === 'dark' ? '#aaa' : '#666' }}>FONT SIZE</div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', justifyContent: 'space-between' }}>
              <button onClick={() => setFontSize(fontSize - 1)} style={{ padding: '4px 12px' }}>A-</button>
              <span style={{ color: theme === 'dark' ? '#fff' : '#000' }}>{fontSize}px</span>
              <button onClick={() => setFontSize(fontSize + 1)} style={{ padding: '4px 12px' }}>A+</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <h2 style={{ margin: 0 }}>{bookId.toUpperCase()} {chapter}</h2>
          <div style={{ display: 'flex', gap: '4px' }}>
            <button 
              onClick={toggleBookmark}
              style={{ 
                background: 'none', 
                border: 'none', 
                fontSize: '1.5rem', 
                cursor: 'pointer',
                color: isBookmarked ? '#fbc02d' : '#ccc',
                padding: 0,
                display: 'flex',
                alignItems: 'center'
              }}
              title={isBookmarked ? 'Remove Bookmark' : 'Add Bookmark'}
            >
              {isBookmarked ? '🔖' : '📑'}
            </button>
            <button 
              onClick={() => setShowSettings(!showSettings)}
              style={{ 
                background: 'none', 
                border: 'none', 
                fontSize: '1.5rem', 
                cursor: 'pointer',
                color: '#ccc',
                padding: 0,
                display: 'flex',
                alignItems: 'center'
              }}
              title="Settings"
            >
              ⚙️
            </button>
          </div>
        </div>
        <button 
          onClick={() => setIsParagraphMode(!isParagraphMode)}
          style={{
            background: theme === 'dark' ? '#333' : '#eee',
            color: theme === 'dark' ? '#fff' : '#000',
            border: `1px solid ${theme === 'dark' ? '#444' : '#ccc'}`,
            padding: '4px 8px',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          Switch to {isParagraphMode ? 'Verse-per-line' : 'Paragraph'}
        </button>
      </div>

      {selectedVerseIds.size > 0 && (
        <div style={{
          position: 'fixed',
          bottom: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'white',
          padding: '10px 20px',
          borderRadius: '30px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
          zIndex: 1001
        }}>
          <span style={{ fontSize: '0.9rem', color: '#666' }}>{selectedVerseIds.size} selected</span>
          <button onClick={handleRangeBookmark} style={{ background: '#eee', border: '1px solid #ccc', padding: '4px 8px', cursor: 'pointer' }}>🔖 Bookmark</button>
          <button onClick={openNoteForSelection} style={{ background: '#eee', border: '1px solid #ccc', padding: '4px 8px', cursor: 'pointer' }}>Note</button>
          <button onClick={() => handleHighlight('#fff176')} style={{ background: '#fff176', border: '1px solid #ddd', padding: '4px 8px', cursor: 'pointer' }}>Yellow</button>
          <button onClick={() => handleHighlight('#a5d6a7')} style={{ background: '#a5d6a7', border: '1px solid #ddd', padding: '4px 8px', cursor: 'pointer' }}>Green</button>
          <button onClick={() => handleHighlight('#f48fb1')} style={{ background: '#f48fb1', border: '1px solid #ddd', padding: '4px 8px', cursor: 'pointer' }}>Pink</button>
          {Array.from(selectedVerseIds).some(vid => highlights.some(h => h.verseId === vid)) && (
            <button onClick={handleClearHighlight} style={{ background: '#eee', border: '1px solid #ccc', padding: '4px 8px', cursor: 'pointer' }}>Clear</button>
          )}
          <button onClick={() => setSelectedVerseIds(new Set())} style={{ background: 'none', border: 'none', color: '#f44336', cursor: 'pointer' }}>Cancel</button>
        </div>
      )}

      {isParagraphMode ? (
        <div className="paragraph-view">
          {verses.map((v) => (
            <span 
              key={v.id} 
              style={{ ...getVerseStyle(v.id), marginRight: '8px', display: 'inline-block' }}
              onClick={() => toggleVerseSelection(v.id)}
            >
              <sup style={verseNumberStyle}>{v.verse}</sup>
              {noteMap.has(v.id) && (
                <span 
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingNoteVerseId(v.id);
                  }}
                  style={{ fontSize: '0.8rem', marginRight: '4px', cursor: 'pointer' }}
                >
                  📝
                </span>
              )}
              {v.text}
            </span>
          ))}
        </div>
      ) : (
        <div className="verse-view">
          {verses.map((v) => (
            <div 
              key={v.id} 
              style={{ ...getVerseStyle(v.id), marginBottom: '12px' }}
              onClick={() => toggleVerseSelection(v.id)}
            >
              <sup style={verseNumberStyle}>{v.verse}</sup>
              {noteMap.has(v.id) && (
                <span 
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingNoteVerseId(v.id);
                  }}
                  style={{ fontSize: '0.8rem', marginRight: '4px', cursor: 'pointer' }}
                >
                  📝
                </span>
              )}
              {v.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Reader;
