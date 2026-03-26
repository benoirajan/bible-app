import React, { useState } from 'react';
import { db, type BibleVerse } from '../db/database';
import { useBooks } from '../db/hooks';

interface SearchProps {
  onNavigate: (bookId: string, chapter: number, verseStart?: number, verseEnd?: number) => void;
}

const Search: React.FC<SearchProps> = ({ onNavigate }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BibleVerse[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  
  const books = useBooks() || [];

  const handleSearch = async () => {
    if (!query.trim()) return;
    setIsLoading(true);
    setHasSearched(true);
    setResults([]);

    try {
      const lowerQuery = query.toLowerCase();
      const matches = await db.bible_verses
        .filter(v => v.text.toLowerCase().includes(lowerQuery))
        .limit(50)
        .toArray();
      
      setResults(matches);
    } catch (error) {
      console.error("Search failed", error);
    } finally {
      setIsLoading(false);
    }
  };

  const highlightText = (text: string, highlight: string) => {
    if (!highlight.trim()) return text;
    const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
    return (
      <span>
        {parts.map((part, i) => 
          part.toLowerCase() === highlight.toLowerCase() ? 
            <mark key={i} style={{ backgroundColor: '#fff176', padding: 0 }}>{part}</mark> : part
        )}
      </span>
    );
  };

  return (
    <div style={{ padding: '15px', border: '1px solid #ccc', borderRadius: '8px', marginBottom: '20px', background: '#fcfcfc', textAlign: 'left' }}>
      <h3>Search</h3>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '15px' }}>
        <input 
          type="text" 
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          placeholder="Search verses..."
          style={{ flex: 1, padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
        />
        <button onClick={handleSearch} disabled={isLoading} style={{ padding: '8px 16px' }}>
          {isLoading ? 'Searching...' : 'Search'}
        </button>
      </div>

      {isLoading && <div>Loading...</div>}
      
      {!isLoading && hasSearched && results.length === 0 && (
        <div>No results found for "{query}".</div>
      )}

      {!isLoading && results.length > 0 && (
        <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {results.map(v => {
              const bookName = books.find(b => b.id === v.bookId)?.name || v.bookId.toUpperCase();
              return (
                <li 
                  key={v.id} 
                  style={{ padding: '10px 0', borderBottom: '1px solid #eee', cursor: 'pointer' }}
                  onClick={() => onNavigate(v.bookId, v.chapter, v.verse, v.verse)}
                >
                  <strong style={{ color: '#1976d2', display: 'block', marginBottom: '4px' }}>
                    {bookName} {v.chapter}:{v.verse}
                  </strong>
                  <div style={{ fontSize: '0.9rem' }}>
                    {highlightText(v.text, query)}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};

export default Search;