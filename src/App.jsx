import { useState, useEffect, useRef } from 'react';
import './App.css';

const STORAGE_KEY = 'daily-notes';

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function formatDate(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleDateString('ar-SA', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function loadNotes() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveNotes(notes) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

export default function App() {
  const [notes, setNotes] = useState(loadNotes);
  const [activeId, setActiveId] = useState(null);
  const [search, setSearch] = useState('');
  const [view, setView] = useState('list'); // 'list' | 'editor'
  const titleRef = useRef();
  const bodyRef = useRef();

  useEffect(() => {
    saveNotes(notes);
  }, [notes]);

  // Auto-resize textarea
  function autoResize(el) {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 'px';
  }

  const activeNote = notes.find((n) => n.id === activeId) || null;

  const filtered = notes
    .filter((n) => {
      const q = search.toLowerCase();
      return (
        n.title.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  function openNew() {
    const note = {
      id: generateId(),
      title: '',
      body: '',
      date: todayStr(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setNotes((prev) => [note, ...prev]);
    setActiveId(note.id);
    setView('editor');
    setTimeout(() => titleRef.current?.focus(), 50);
  }

  function openNote(note) {
    setActiveId(note.id);
    setView('editor');
    setTimeout(() => {
      autoResize(bodyRef.current);
    }, 50);
  }

  function updateActive(field, value) {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === activeId
          ? { ...n, [field]: value, updatedAt: new Date().toISOString() }
          : n
      )
    );
  }

  function deleteNote(id) {
    if (!confirm('هل تريد حذف هذه الملاحظة؟')) return;
    setNotes((prev) => prev.filter((n) => n.id !== id));
    if (activeId === id) {
      setActiveId(null);
      setView('list');
    }
  }

  function backToList() {
    // Remove empty notes automatically
    setNotes((prev) =>
      prev.filter((n) => n.title.trim() || n.body.trim())
    );
    setActiveId(null);
    setView('list');
  }

  // Group notes by date
  const grouped = filtered.reduce((acc, note) => {
    (acc[note.date] = acc[note.date] || []).push(note);
    return acc;
  }, {});

  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  return (
    <div className="app">
      {/* Sidebar */}
      <aside className={`sidebar ${view === 'editor' ? 'hidden-mobile' : ''}`}>
        <header className="sidebar-header">
          <h1 className="app-title">📓 ملاحظاتي</h1>
          <button className="btn-new" onClick={openNew} title="ملاحظة جديدة">
            <span>+</span>
          </button>
        </header>

        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="ابحث في الملاحظات..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-input"
          />
          {search && (
            <button className="clear-search" onClick={() => setSearch('')}>
              ✕
            </button>
          )}
        </div>

        <div className="notes-list">
          {sortedDates.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon">📝</div>
              <p>لا توجد ملاحظات بعد</p>
              <p className="empty-sub">اضغط + لإنشاء ملاحظة جديدة</p>
            </div>
          )}

          {sortedDates.map((date) => (
            <div key={date} className="date-group">
              <div className="date-label">
                {date === todayStr() ? '📅 اليوم' : formatDate(date)}
              </div>
              {grouped[date].map((note) => (
                <div
                  key={note.id}
                  className={`note-card ${note.id === activeId ? 'active' : ''}`}
                  onClick={() => openNote(note)}
                >
                  <div className="note-card-title">
                    {note.title || '(بدون عنوان)'}
                  </div>
                  <div className="note-card-preview">
                    {note.body
                      ? note.body.replace(/\n/g, ' ').slice(0, 80)
                      : 'لا يوجد محتوى...'}
                  </div>
                  <button
                    className="note-delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteNote(note.id);
                    }}
                    title="حذف"
                  >
                    🗑
                  </button>
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="sidebar-footer">
          {notes.length} ملاحظة
        </div>
      </aside>

      {/* Editor */}
      <main className={`editor ${view === 'list' ? 'hidden-mobile' : ''}`}>
        {!activeNote ? (
          <div className="no-note">
            <div className="no-note-icon">✍️</div>
            <p>اختر ملاحظة أو أنشئ واحدة جديدة</p>
            <button className="btn-new-large" onClick={openNew}>
              + ملاحظة جديدة
            </button>
          </div>
        ) : (
          <div className="editor-inner">
            <div className="editor-toolbar">
              <button className="btn-back" onClick={backToList}>
                ← رجوع
              </button>
              <span className="editor-date">{formatDate(activeNote.date)}</span>
              <button
                className="btn-delete"
                onClick={() => deleteNote(activeNote.id)}
                title="حذف الملاحظة"
              >
                🗑 حذف
              </button>
            </div>

            <input
              ref={titleRef}
              type="text"
              className="editor-title"
              placeholder="عنوان الملاحظة..."
              value={activeNote.title}
              onChange={(e) => updateActive('title', e.target.value)}
            />

            <div className="editor-meta">
              <input
                type="date"
                className="editor-date-input"
                value={activeNote.date}
                onChange={(e) => updateActive('date', e.target.value)}
              />
            </div>

            <textarea
              ref={bodyRef}
              className="editor-body"
              placeholder="اكتب ملاحظتك هنا..."
              value={activeNote.body}
              onChange={(e) => {
                updateActive('body', e.target.value);
                autoResize(e.target);
              }}
              onFocus={(e) => autoResize(e.target)}
            />

            <div className="editor-stats">
              {activeNote.body.trim()
                ? `${activeNote.body.trim().split(/\s+/).length} كلمة · ${activeNote.body.length} حرف`
                : ''}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
