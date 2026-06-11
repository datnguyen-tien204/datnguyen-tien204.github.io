import { useState, useEffect, useRef } from 'react';
import { Plus, Search, Clock, Pin, Trash2, Edit3, X, Tag, Check } from 'lucide-react';
import { getNotes, createNote, updateNote, deleteNote } from '../../services/api';

const MOCK_NOTES = [
  {
    id: '1',
    title: 'React useEffect Best Practices',
    content: 'Remember to include all dependencies in the dependency array. Never ignore eslint warnings about missing dependencies. The dependency array should include all values from the component scope that change over time.',
    tags: ['react', 'hooks'],
    is_pinned: true,
    created_at: '2024-01-15T10:30:00Z',
    updated_at: '2024-01-15T10:30:00Z',
  },
  {
    id: '2',
    title: 'System Design: CAP Theorem',
    content: 'Consistency, Availability, Partition Tolerance - you can only guarantee 2 of 3 in a distributed system. This is fundamental to understanding how modern databases handle failures and data consistency.',
    tags: ['system-design', 'distributed-systems'],
    is_pinned: false,
    created_at: '2024-01-14T15:20:00Z',
    updated_at: '2024-01-14T15:20:00Z',
  },
  {
    id: '3',
    title: 'Python Decorators Quick Reference',
    content: '@property, @classmethod, @staticmethod - remember the order matters when stacking decorators! Decorators modify the behavior of functions or classes.',
    tags: ['python'],
    is_pinned: false,
    created_at: '2024-01-13T09:00:00Z',
    updated_at: '2024-01-13T09:00:00Z',
  },
];

const DEFAULT_TAGS = ['react', 'hooks', 'system-design', 'distributed-systems', 'python', 'javascript', 'typescript'];

const PRIMARY = 'rgb(0, 62, 168)';

export default function NotesPage() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showEditor, setShowEditor] = useState(false);
  const [showViewer, setShowViewer] = useState(false);
  const [viewingNote, setViewingNote] = useState(null);
  const [editingNote, setEditingNote] = useState(null);
  const [noteForm, setNoteForm] = useState({ title: '', content: '', tags: [] });
  const [activeTagFilter, setActiveTagFilter] = useState(null);
  const [menuOpen, setMenuOpen] = useState(null);
  const [newTagInput, setNewTagInput] = useState('');
  const menuRef = useRef(null);

  useEffect(() => {
    loadNotes();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadNotes = async () => {
    setLoading(true);
    try {
      const data = await getNotes();
      setNotes(Array.isArray(data) ? data : (data?.notes || MOCK_NOTES));
    } catch {
      setNotes(MOCK_NOTES);
    }
    setLoading(false);
  };

  const allTags = [...new Set([...DEFAULT_TAGS, ...notes.flatMap(n => n.tags || [])])];

  const filteredNotes = notes.filter(note => {
    const matchesSearch = !searchQuery ||
      note.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.content?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTag = !activeTagFilter || note.tags?.includes(activeTagFilter);
    return matchesSearch && matchesTag;
  });

  const sortedNotes = [...filteredNotes].sort((a, b) => {
    if (a.is_pinned && !b.is_pinned) return -1;
    if (!a.is_pinned && b.is_pinned) return 1;
    return new Date(b.updated_at) - new Date(a.updated_at);
  });

  const handleSaveNote = async () => {
    if (!noteForm.title.trim() || !noteForm.content.trim()) return;

    const noteData = {
      title: noteForm.title,
      content: noteForm.content,
      tags: noteForm.tags,
    };

    try {
      if (editingNote) {
        await updateNote(editingNote.id, noteData);
        setNotes(notes.map(n => n.id === editingNote.id ? { ...n, ...noteData, updated_at: new Date().toISOString() } : n));
      } else {
        const newNote = await createNote(noteData);
        setNotes(prevNotes => [
          {
            ...newNote,
            id: newNote?.id || `temp-${prevNotes.length + 1}`,
            created_at: newNote?.created_at || new Date().toISOString(),
            updated_at: newNote?.updated_at || new Date().toISOString(),
          },
          ...prevNotes,
        ]);
      }
      closeEditor();
    } catch (err) {
      console.error('Failed to save note:', err);
    }
  };

  const handleDeleteNote = async (noteId) => {
    try {
      await deleteNote(noteId);
    } catch {
      // continue with local delete
    }
    setNotes(notes.filter(n => n.id !== noteId));
    setMenuOpen(null);
    setShowViewer(false);
    setViewingNote(null);
  };

  const handleTogglePin = async (note) => {
    const updated = { ...note, is_pinned: !note.is_pinned };
    try {
      await updateNote(note.id, { is_pinned: updated.is_pinned });
    } catch {
      // continue with local update
    }
    setNotes(notes.map(n => n.id === note.id ? updated : n));
    setMenuOpen(null);
  };

  const viewNote = (note) => {
    setViewingNote(note);
    setShowViewer(true);
  };

  const openNewNote = () => {
    setEditingNote(null);
    setNoteForm({ title: '', content: '', tags: [] });
    setNewTagInput('');
    setShowEditor(true);
  };

  const openEditNote = (note) => {
    setEditingNote(note);
    setNoteForm({
      title: note.title,
      content: note.content,
      tags: note.tags || [],
    });
    setNewTagInput('');
    setShowEditor(true);
    setShowViewer(false);
    setMenuOpen(null);
  };

  const closeEditor = () => {
    setShowEditor(false);
    setEditingNote(null);
    setNoteForm({ title: '', content: '', tags: [] });
    setNewTagInput('');
  };

  const toggleTag = (tag) => {
    setNoteForm(prev => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter(t => t !== tag)
        : [...prev.tags, tag]
    }));
  };

  const addNewTag = () => {
    const tag = newTagInput.trim().toLowerCase().replace(/\s+/g, '-');
    if (tag && !noteForm.tags.includes(tag)) {
      setNoteForm(prev => ({ ...prev, tags: [...prev.tags, tag] }));
    }
    setNewTagInput('');
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatFullDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'long', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  return (
    <div style={{ background: '#fff', minHeight: '100vh', padding: '48px 24px' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
          <div>
            <h1 style={{ fontSize: '28px', fontWeight: '600', color: '#1a1a1a', marginBottom: '4px' }}>
              Notes
            </h1>
            <p style={{ fontSize: '14px', color: '#666' }}>
              {sortedNotes.length} of {notes.length} {notes.length === 1 ? 'note' : 'notes'}
            </p>
          </div>
          <button
            onClick={openNewNote}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              background: PRIMARY,
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer',
            }}
          >
            <Plus size={16} />
            New Note
          </button>
        </div>

        {/* Search */}
        <div style={{ marginBottom: '24px' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes..."
              style={{
                width: '100%',
                padding: '12px 12px 12px 40px',
                border: '1px solid #e0e0e0',
                borderRadius: '6px',
                fontSize: '14px',
                outline: 'none',
                boxSizing: 'border-box',
              }}
              onFocus={(e) => e.target.style.borderColor = PRIMARY}
              onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
            />
          </div>
        </div>

        {/* Tags Filter */}
        {allTags.length > 0 && (
          <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setActiveTagFilter(null)}
              style={{
                padding: '6px 14px',
                borderRadius: '4px',
                fontSize: '13px',
                fontWeight: '500',
                cursor: 'pointer',
                border: '1px solid',
                transition: 'all 0.2s',
                ...(!activeTagFilter
                  ? { background: PRIMARY, color: '#fff', borderColor: PRIMARY }
                  : { background: '#fff', color: '#333', borderColor: '#e0e0e0' })
              }}
            >
              All
            </button>
            {allTags.slice(0, 8).map(tag => (
              <button
                key={tag}
                onClick={() => setActiveTagFilter(tag === activeTagFilter ? null : tag)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '4px',
                  fontSize: '13px',
                  fontWeight: '500',
                  cursor: 'pointer',
                  border: '1px solid',
                  transition: 'all 0.2s',
                  ...(activeTagFilter === tag
                    ? { background: PRIMARY, color: '#fff', borderColor: PRIMARY }
                    : { background: '#fff', color: '#333', borderColor: '#e0e0e0' })
                }}
              >
                {tag}
              </button>
            ))}
          </div>
        )}

        {/* Notes List */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {[1, 2, 3].map(i => (
              <div key={i} style={{ height: '120px', background: '#f5f5f5', borderRadius: '6px' }} />
            ))}
          </div>
        ) : sortedNotes.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {sortedNotes.map(note => (
              <div
                key={note.id}
                style={{
                  border: '1px solid #e8e8e8',
                  borderRadius: '6px',
                  padding: '16px',
                  background: '#fff',
                  transition: 'box-shadow 0.2s, border-color 0.2s',
                  cursor: 'pointer',
                }}
                onClick={() => viewNote(note)}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)';
                  e.currentTarget.style.borderColor = '#d0d0d0';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = 'none';
                  e.currentTarget.style.borderColor = '#e8e8e8';
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                      {note.is_pinned && (
                        <Pin size={14} style={{ color: PRIMARY, flexShrink: 0 }} />
                      )}
                      <h3 style={{ fontSize: '15px', fontWeight: '600', color: '#1a1a1a', margin: 0 }}>
                        {note.title}
                      </h3>
                    </div>
                    <p style={{ fontSize: '13px', color: '#555', margin: '0 0 12px 0', lineHeight: '1.5' }}>
                      {note.content.length > 160 ? note.content.slice(0, 160) + '...' : note.content}
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {note.tags?.map(tag => (
                          <span
                            key={tag}
                            style={{
                              padding: '2px 8px',
                              background: '#f0f4f8',
                              color: '#444',
                              fontSize: '12px',
                              borderRadius: '3px',
                            }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <span style={{ fontSize: '12px', color: '#999', display: 'flex', alignItems: 'center', gap: '4px', marginLeft: 'auto' }}>
                        <Clock size={12} />
                        {formatDate(note.updated_at)}
                      </span>
                    </div>
                  </div>
                  <div style={{ position: 'relative' }} ref={menuOpen === note.id ? menuRef : null} onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => setMenuOpen(menuOpen === note.id ? null : note.id)}
                      style={{
                        padding: '6px 8px',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#999',
                        fontSize: '16px',
                        borderRadius: '4px',
                      }}
                      onMouseEnter={(e) => e.target.style.background = '#f0f0f0'}
                      onMouseLeave={(e) => e.target.style.background = 'none'}
                    >
                      ...
                    </button>
                    {menuOpen === note.id && (
                      <div style={{
                        position: 'absolute',
                        right: 0,
                        top: '100%',
                        marginTop: '4px',
                        background: '#fff',
                        border: '1px solid #e0e0e0',
                        borderRadius: '6px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        overflow: 'hidden',
                        zIndex: 10,
                        minWidth: '120px',
                      }}>
                        <button
                          onClick={() => openEditNote(note)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            width: '100%',
                            padding: '10px 14px',
                            background: 'none',
                            border: 'none',
                            fontSize: '13px',
                            color: '#333',
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                          onMouseEnter={(e) => e.target.style.background = '#f5f5f5'}
                          onMouseLeave={(e) => e.target.style.background = 'none'}
                        >
                          <Edit3 size={14} />
                          Edit
                        </button>
                        <button
                          onClick={() => handleTogglePin(note)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            width: '100%',
                            padding: '10px 14px',
                            background: 'none',
                            border: 'none',
                            fontSize: '13px',
                            color: '#333',
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                          onMouseEnter={(e) => e.target.style.background = '#f5f5f5'}
                          onMouseLeave={(e) => e.target.style.background = 'none'}
                        >
                          <Pin size={14} />
                          {note.is_pinned ? 'Unpin' : 'Pin'}
                        </button>
                        <button
                          onClick={() => handleDeleteNote(note.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            width: '100%',
                            padding: '10px 14px',
                            background: 'none',
                            border: 'none',
                            fontSize: '13px',
                            color: '#d32f2f',
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                          onMouseEnter={(e) => e.target.style.background = '#fff5f5'}
                          onMouseLeave={(e) => e.target.style.background = 'none'}
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '64px 24px' }}>
            <p style={{ fontSize: '15px', color: '#666', marginBottom: '16px' }}>
              {searchQuery || activeTagFilter ? 'No notes match your search.' : 'No notes yet. Create your first note.'}
            </p>
            {!searchQuery && !activeTagFilter && (
              <button
                onClick={openNewNote}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 20px',
                  background: PRIMARY,
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontWeight: '500',
                  cursor: 'pointer',
                }}
              >
                <Plus size={16} />
                Create Note
              </button>
            )}
          </div>
        )}
      </div>

      {/* View Note Modal */}
      {showViewer && viewingNote && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            zIndex: 100,
          }}
          onClick={() => { setShowViewer(false); setViewingNote(null); }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '8px',
              width: '100%',
              maxWidth: '640px',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid #e8e8e8',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '16px',
            }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  {viewingNote.is_pinned && (
                    <Pin size={16} style={{ color: PRIMARY }} />
                  )}
                  <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#1a1a1a', margin: 0 }}>
                    {viewingNote.title}
                  </h2>
                </div>
                <p style={{ fontSize: '12px', color: '#999', margin: 0 }}>
                  Updated {formatFullDate(viewingNote.updated_at)}
                </p>
              </div>
              <button
                onClick={() => { setShowViewer(false); setViewingNote(null); }}
                style={{
                  padding: '4px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#999',
                }}
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: '24px', flex: 1, overflowY: 'auto' }}>
              {viewingNote.tags?.length > 0 && (
                <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
                  {viewingNote.tags.map(tag => (
                    <span
                      key={tag}
                      style={{
                        padding: '4px 12px',
                        background: '#f0f4f8',
                        color: '#444',
                        fontSize: '13px',
                        borderRadius: '4px',
                      }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
              <div style={{ fontSize: '14px', color: '#333', lineHeight: '1.7', whiteSpace: 'pre-wrap' }}>
                {viewingNote.content}
              </div>
            </div>
            <div style={{
              padding: '16px 24px',
              borderTop: '1px solid #e8e8e8',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}>
              <button
                onClick={() => handleDeleteNote(viewingNote.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  background: 'none',
                  border: '1px solid #e0e0e0',
                  borderRadius: '6px',
                  fontSize: '13px',
                  color: '#d32f2f',
                  cursor: 'pointer',
                }}
              >
                <Trash2 size={14} />
                Delete
              </button>
              <button
                onClick={() => openEditNote(viewingNote)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  background: PRIMARY,
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '13px',
                  fontWeight: '500',
                  color: '#fff',
                  cursor: 'pointer',
                }}
              >
                <Edit3 size={14} />
                Edit Note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Editor Modal */}
      {showEditor && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            zIndex: 100,
          }}
          onClick={(e) => e.target === e.currentTarget && closeEditor()}
        >
          <div style={{
            background: '#fff',
            borderRadius: '8px',
            width: '100%',
            maxWidth: '560px',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}>
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid #e8e8e8',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}>
              <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#1a1a1a', margin: 0 }}>
                {editingNote ? 'Edit Note' : 'New Note'}
              </h2>
              <button
                onClick={closeEditor}
                style={{
                  padding: '4px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#999',
                }}
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: '24px', flex: 1, overflowY: 'auto' }}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', color: '#333', marginBottom: '6px' }}>
                  Title
                </label>
                <input
                  type="text"
                  value={noteForm.title}
                  onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })}
                  placeholder="Note title"
                  autoFocus
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #e0e0e0',
                    borderRadius: '6px',
                    fontSize: '14px',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                  onFocus={(e) => e.target.style.borderColor = PRIMARY}
                  onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                />
              </div>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', color: '#333', marginBottom: '6px' }}>
                  Content
                </label>
                <textarea
                  value={noteForm.content}
                  onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })}
                  placeholder="Write your note..."
                  rows={6}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #e0e0e0',
                    borderRadius: '6px',
                    fontSize: '14px',
                    outline: 'none',
                    resize: 'vertical',
                    minHeight: '120px',
                    boxSizing: 'border-box',
                    fontFamily: 'inherit',
                    lineHeight: '1.5',
                  }}
                  onFocus={(e) => e.target.style.borderColor = PRIMARY}
                  onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', color: '#333', marginBottom: '8px' }}>
                  Tags
                </label>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  {noteForm.tags.map(tag => (
                    <span
                      key={tag}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '4px 10px',
                        background: PRIMARY,
                        color: '#fff',
                        fontSize: '12px',
                        borderRadius: '4px',
                      }}
                    >
                      {tag}
                      <button
                        onClick={() => toggleTag(tag)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#fff',
                          cursor: 'pointer',
                          padding: 0,
                          display: 'flex',
                          opacity: 0.8,
                        }}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
                  {allTags.filter(tag => !noteForm.tags.includes(tag)).slice(0, 10).map(tag => (
                    <button
                      key={tag}
                      onClick={() => toggleTag(tag)}
                      style={{
                        padding: '4px 10px',
                        background: '#f5f5f5',
                        border: '1px solid #e0e0e0',
                        borderRadius: '4px',
                        fontSize: '12px',
                        color: '#666',
                        cursor: 'pointer',
                      }}
                    >
                      + {tag}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    placeholder="Add new tag..."
                    onKeyDown={(e) => e.key === 'Enter' && addNewTag()}
                    style={{
                      flex: 1,
                      padding: '8px 12px',
                      border: '1px solid #e0e0e0',
                      borderRadius: '6px',
                      fontSize: '13px',
                      outline: 'none',
                    }}
                    onFocus={(e) => e.target.style.borderColor = PRIMARY}
                    onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                  />
                  <button
                    onClick={addNewTag}
                    disabled={!newTagInput.trim()}
                    style={{
                      padding: '8px 14px',
                      background: newTagInput.trim() ? PRIMARY : '#ccc',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '13px',
                      color: '#fff',
                      cursor: newTagInput.trim() ? 'pointer' : 'not-allowed',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Check size={14} />
                    Add
                  </button>
                </div>
              </div>
            </div>
            <div style={{
              padding: '16px 24px',
              borderTop: '1px solid #e8e8e8',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px',
            }}>
              <button
                onClick={closeEditor}
                style={{
                  padding: '10px 18px',
                  background: '#fff',
                  border: '1px solid #e0e0e0',
                  borderRadius: '6px',
                  fontSize: '14px',
                  color: '#333',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSaveNote}
                disabled={!noteForm.title.trim() || !noteForm.content.trim()}
                style={{
                  padding: '10px 18px',
                  background: (!noteForm.title.trim() || !noteForm.content.trim()) ? '#ccc' : PRIMARY,
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: '#fff',
                  cursor: (!noteForm.title.trim() || !noteForm.content.trim()) ? 'not-allowed' : 'pointer',
                }}
              >
                {editingNote ? 'Save' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
