import React, { useState, useEffect } from 'react';
import { db } from '../db/database';

interface NoteModalProps {
  verseId: string;
  onClose: () => void;
}

const NoteModal: React.FC<NoteModalProps> = ({ verseId, onClose }) => {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [existingNoteId, setExistingNoteId] = useState<string | null>(null);

  useEffect(() => {
    const loadNote = async () => {
      const existingNote = await db.notes.where('verseId').equals(verseId).first();
      if (existingNote) {
        setContent(existingNote.content);
        setExistingNoteId(existingNote.id);
      }
      setLoading(false);
    };
    loadNote();
  }, [verseId]);

  const handleSave = async () => {
    if (existingNoteId) {
      await db.notes.update(existingNoteId, {
        content,
        updatedAt: Date.now(),
        syncStatus: 'changed'
      });
    } else {
      await db.notes.add({
        id: crypto.randomUUID(),
        verseId,
        content,
        updatedAt: Date.now(),
        deviceId: 'local-dev',
        syncStatus: 'changed'
      });
    }
    onClose();
  };

  const handleDelete = async () => {
    if (existingNoteId) {
      await db.notes.delete(existingNoteId);
    }
    onClose();
  };

  if (loading) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 2000
    }}>
      <div style={{
        background: 'white',
        padding: '20px',
        borderRadius: '8px',
        width: '90%',
        maxWidth: '500px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        <h3 style={{ margin: 0 }}>Verse Note</h3>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write your note here..."
          rows={6}
          style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc', fontFamily: 'inherit' }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {existingNoteId ? (
            <button onClick={handleDelete} style={{ padding: '6px 12px', background: '#f44336', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Delete</button>
          ) : (
            <div></div>
          )}
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={onClose} style={{ padding: '6px 12px', background: '#eee', border: '1px solid #ccc', borderRadius: '4px', cursor: 'pointer' }}>Cancel</button>
            <button onClick={handleSave} style={{ padding: '6px 12px', background: '#4caf50', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Save Note</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NoteModal;
