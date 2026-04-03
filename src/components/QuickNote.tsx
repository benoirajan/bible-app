import React from 'react';

interface Note {
  id: string;
  content: string;
  updatedAt: number;
}

interface QuickNoteProps {
  noteContent: string;
  setNoteContent: (value: string) => void;
  saveNote: () => void;
  notes: Note[] | null;
}

const QuickNote: React.FC<QuickNoteProps> = ({ noteContent, setNoteContent, saveNote, notes }) => {
  return (
    <div className="quick-note">
      <h3>Quick Note</h3>
      <div className="note-input-row">
        <input className="note-input" type="text" value={noteContent} onChange={(e) => setNoteContent(e.target.value)} placeholder="Add a quick thought..." />
        <button className="save-button" onClick={saveNote}>Save</button>
      </div>
      <ul className="notes-list">
        {notes?.slice().reverse().map(note => (
          <li className="note-item" key={note.id}>
            <small className="note-timestamp">{new Date(note.updatedAt).toLocaleString()}</small>
            <div className="note-content">{note.content}</div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default QuickNote;