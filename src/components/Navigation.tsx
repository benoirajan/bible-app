import React from 'react';
import { useBooks } from '../db/hooks';

interface NavigationProps {
  currentBookId: string;
  currentChapter: number;
  onBookChange: (bookId: string) => void;
  onChapterChange: (chapter: number) => void;
}

const Navigation: React.FC<NavigationProps> = ({ 
  currentBookId, 
  currentChapter, 
  onBookChange, 
  onChapterChange 
}) => {
  const books = useBooks();
  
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

  return (
    <div style={containerStyle}>
      <h3>Navigation</h3>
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
      </div>
    </div>
  );
};

export default Navigation;
