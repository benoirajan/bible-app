import React from 'react';
import { useBooks, useBookmarks, useReadingHistory } from '../db/hooks';
import { db } from '../db/database';

interface NavigationProps {
  currentBookId: string;
  currentChapter: number;
  onBookChange: (bookId: string) => void;
  onChapterChange: (chapter: number) => void;
  onBookmarkNavigate: (bookId: string, chapter: number, verseStart?: number, verseEnd?: number) => void;
}

const Navigation: React.FC<NavigationProps> = ({ 
  currentBookId, 
  currentChapter, 
  onBookChange, 
  onChapterChange,
  onBookmarkNavigate
}) => {
  const books = useBooks();
  const bookmarks = useBookmarks() || [];
  const history = useReadingHistory();
  
  // For sample, we'll use 50 as a default chapter count if not specified
  const chapters = Array.from({ length: 50 }, (_, i) => i + 1);

  const containerStyle: React.CSSProperties = {
    padding: '15px',
    border: '1px solid #ccc',
    borderRadius: '8px',
    marginBottom: '20px',
    background: '#fcfcfc',
    textAlign: 'left'
  };

  const gridStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(40px, 1fr))',
    gap: '4px',
    marginTop: '10px',
    maxHeight: '120px',
    overflowY: 'auto',
    padding: '4px'
  };

  const bookmarkListStyle: React.CSSProperties = {
    marginTop: '20px',
    borderTop: '1px solid #eee',
    paddingTop: '10px'
  };

  const bookmarkItemStyle: React.CSSProperties = {
    display: 'block',
    padding: '6px 0',
    color: '#1976d2',
    textDecoration: 'none',
    fontSize: '0.9rem',
    cursor: 'pointer',
    borderBottom: '1px solid #f5f5f5'
  };

  const handleContinueReading = () => {
    if (history) {
      onBookChange(history.bookId);
      onChapterChange(history.chapter);
    }
  };

  return (
    <div style={containerStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <h3 style={{ margin: 0 }}>Navigation</h3>
        {history && (history.bookId !== currentBookId || history.chapter !== currentChapter) && (
          <button 
            onClick={handleContinueReading}
            style={{
              padding: '6px 12px',
              backgroundColor: '#2196f3',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '0.8rem'
            }}
          >
            Continue Reading: {books?.find(b => b.id === history.bookId)?.name || history.bookId.toUpperCase()} {history.chapter}
          </button>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <label>
          <strong>Select Book:</strong>
          <select 
            value={currentBookId} 
            onChange={(e) => onBookChange(e.target.value)}
            style={{ marginLeft: '10px', padding: '4px', width: '100%' }}
          >
            {books?.map(book => (
              <option key={book.id} value={book.id}>
                {book.name}
              </option>
            ))}
            {!books?.length && <option value="gen">GENESIS (Sample)</option>}
          </select>
        </label>

        <div>
          <strong>Select Chapter:</strong>
          <div style={gridStyle}>
            {chapters.map(ch => (
              <button
                key={ch}
                onClick={() => onChapterChange(ch)}
                style={{
                  padding: '4px',
                  fontSize: '0.8rem',
                  backgroundColor: currentChapter === ch ? '#4caf50' : '#eee',
                  color: currentChapter === ch ? 'white' : 'black',
                  border: '1px solid #ccc',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                {ch}
              </button>
            ))}
          </div>
        </div>

        {bookmarks.length > 0 && (
          <div style={bookmarkListStyle}>
            <strong>Bookmarks:</strong>
            <div style={{ maxHeight: '200px', overflowY: 'auto', marginTop: '5px' }}>
              {bookmarks.map(bm => {
                const bookName = books?.find(b => b.id === bm.bookId)?.name || bm.bookId.toUpperCase();
                const isRange = bm.verseStart !== undefined && bm.verseEnd !== undefined;
                const rangeLabel = isRange ? `:${bm.verseStart}–${bm.verseEnd}` : '';
                
                return (
                  <div key={bm.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f5f5f5' }}>
                    <a 
                      style={{ ...bookmarkItemStyle, borderBottom: 'none', flex: 1 }}
                      onClick={() => {
                        onBookmarkNavigate(bm.bookId, bm.chapter, bm.verseStart, bm.verseEnd);
                      }}
                    >
                      🔖 {bookName} {bm.chapter}{rangeLabel} ({bm.versionId.toUpperCase()})
                    </a>
                    <button 
                      onClick={async () => await db.bookmarks.delete(bm.id)}
                      style={{ 
                        background: 'none', 
                        border: 'none', 
                        color: '#f44336', 
                        cursor: 'pointer',
                        padding: '4px',
                        fontSize: '1rem'
                      }}
                      title="Delete Bookmark"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Navigation;
