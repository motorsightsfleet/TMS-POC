import React, { useState, useEffect } from 'react';
import DOMPurify from 'dompurify';
import { Save, X, Edit3, BookOpen, AlertCircle, Plus, Trash2, FileText } from 'lucide-react';

interface NoteItem {
  id: string;
  title: string;
  content: string;
}

export default function NotesDocumentation() {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editTitle, setEditTitle] = useState<string>('');
  const [editContent, setEditContent] = useState<string>('');
  
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Load marked.js dynamically from CDN
  useEffect(() => {
    if (!(window as any).marked) {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/marked/marked.min.js';
      script.async = true;
      document.body.appendChild(script);
    }
    fetchNotes();
  }, []);

  const fetchNotes = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/notes');
      const data = await res.json();
      if (data.success && data.data) {
        setNotes(data.data);
        if (data.data.length > 0) {
          setActiveNoteId(data.data[0].id);
        }
      } else {
        setError(data.error || 'Gagal memuat catatan');
      }
    } catch (err) {
      setError('Terjadi kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNotes = async (newNotes: NoteItem[]) => {
     try {
      setSaving(true);
      setError(null);
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: newNotes })
      });
      const data = await res.json();
      if (data.success) {
        setNotes(newNotes);
        setIsEditing(false);
      } else {
        setError(data.error || 'Gagal menyimpan catatan');
      }
    } catch (err) {
      setError('Terjadi kesalahan saat menyimpan catatan.');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => {
    if (!activeNoteId) return;
    const newNotes = notes.map(n => 
      n.id === activeNoteId ? { ...n, title: editTitle, content: editContent } : n
    );
    handleSaveNotes(newNotes);
  };

  const handleAddNew = () => {
    const newId = 'note-' + Date.now();
    const newNote = { id: newId, title: 'Judul Baru', content: '# Konten Baru\n\nTulis sesuatu di sini...' };
    const newNotes = [...notes, newNote];
    setNotes(newNotes);
    setActiveNoteId(newId);
    setEditTitle(newNote.title);
    setEditContent(newNote.content);
    setIsEditing(true);
    handleSaveNotes(newNotes);
  };

  const handleDelete = (idToDelete: string) => {
    if (confirm('Yakin ingin menghapus sub-judul catatan ini?')) {
      const newNotes = notes.filter(n => n.id !== idToDelete);
      setNotes(newNotes);
      if (activeNoteId === idToDelete) {
        setActiveNoteId(newNotes.length > 0 ? newNotes[0].id : null);
        setIsEditing(false);
      }
      handleSaveNotes(newNotes);
    }
  };

  const startEdit = () => {
    const activeNote = notes.find(n => n.id === activeNoteId);
    if (activeNote) {
       setEditTitle(activeNote.title);
       setEditContent(activeNote.content);
       setIsEditing(true);
    }
  };

  const cancelEdit = () => {
    setIsEditing(false);
  };

  const activeNote = notes.find(n => n.id === activeNoteId);

  // Helper to render markdown using the globally loaded marked.js
  const renderMarkdown = () => {
    if (!activeNote) return { __html: '<p>Pilih atau buat catatan baru.</p>' };
    if ((window as any).marked && typeof (window as any).marked.parse === 'function') {
      const rawHtml = (window as any).marked.parse(activeNote.content);
      return { __html: DOMPurify.sanitize(rawHtml) };
    }
    return { __html: '<p>Loading markdown parser...</p>' };
  };

  if (loading) {
     return (
        <div className="flex flex-col items-center justify-center py-12 text-slate-400 min-h-screen">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mb-4"></div>
          <p>Memuat dokumentasi...</p>
        </div>
     );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex h-[calc(100vh-8rem)]">
        
        {/* Left Sidebar Topics */}
        <div className="w-80 border-r border-slate-200 bg-slate-50 flex flex-col">
          <div className="p-4 border-b border-slate-200 bg-white shadow-sm z-10">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <BookOpen className="w-4 h-4 inline-block -mt-1 text-emerald-600"/> Modul Aplikasi
            </h2>
          </div>
          
          <div className="p-3 border-b border-slate-200">
             <button 
                onClick={handleAddNew}
                className="w-full flex items-center justify-center gap-2 bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 py-2 rounded-lg text-sm font-medium transition"
             >
                <Plus className="w-4 h-4" />
                Tambah Sub Judul
             </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1">
             {notes.map(note => (
               <div 
                 key={note.id}
                 onClick={() => {
                   if (!isEditing) setActiveNoteId(note.id);
                 }}
                 className={`flex items-center justify-between p-3 rounded-lg text-sm transition-colors cursor-pointer group ${
                   activeNoteId === note.id 
                     ? 'bg-emerald-600 text-white shadow-sm' 
                     : 'text-slate-600 hover:bg-slate-200 hover:text-slate-800'
                 } ${isEditing ? 'opacity-50 cursor-not-allowed' : ''}`}
               >
                 <div className="flex items-center gap-2 truncate pr-2 w-full">
                   <FileText className={`w-4 h-4 flex-shrink-0 ${activeNoteId === note.id ? 'text-emerald-200' : 'text-slate-400'}`} />
                   <span className="truncate font-medium">{note.title}</span>
                 </div>
                 
                 {!isEditing && (
                   <button 
                     onClick={(e) => {
                       e.stopPropagation();
                       handleDelete(note.id);
                     }}
                     className={`opacity-0 group-hover:opacity-100 transition p-1 hover:bg-red-500 rounded text-slate-300 hover:text-white ${activeNoteId === note.id ? 'hover:bg-emerald-700 fill-white text-emerald-100' : ''}`}
                     title="Hapus Menu"
                   >
                     <Trash2 className="w-3.5 h-3.5" />
                   </button>
                 )}
               </div>
             ))}
             {notes.length === 0 && (
               <p className="text-center text-slate-400 text-xs py-4">Belum ada catatan.</p>
             )}
          </div>
        </div>

        {/* Right Content Area */}
        <div className="flex-1 flex flex-col overflow-hidden bg-white">
          {error && (
            <div className="m-4 mb-0 p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg flex items-start gap-3 text-sm shrink-0">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {activeNote ? (
            <>
              {/* Content Header */}
              <div className="px-8 py-5 border-b border-slate-100 flex items-center justify-between shrink-0 shadow-sm z-10">
                 <div className="flex-1 pr-4">
                   {isEditing ? (
                     <input 
                       value={editTitle}
                       onChange={e => setEditTitle(e.target.value)}
                       className="text-2xl font-bold text-slate-800 bg-slate-50 border border-slate-300 rounded px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500 w-full"
                       placeholder="Judul Catatan"
                     />
                   ) : (
                     <h1 className="text-3xl font-extrabold tracking-tight text-slate-800">{activeNote.title}</h1>
                   )}
                 </div>
                 <div className="flex items-center gap-2 shrink-0">
                   {!isEditing ? (
                     <button
                        onClick={startEdit}
                        className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-4 py-2 flex-shrink-0 rounded-lg text-sm font-medium transition flex items-center gap-2"
                      >
                        <Edit3 className="w-4 h-4" />
                        Edit Konten
                      </button>
                   ) : (
                      <>
                        <button
                          onClick={cancelEdit}
                          disabled={saving}
                          className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 disabled:opacity-50"
                        >
                          <X className="w-4 h-4" />
                          Batal
                        </button>
                        <button
                          onClick={handleSave}
                          disabled={saving}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 shadow-sm disabled:opacity-50"
                        >
                          <Save className="w-4 h-4" />
                          {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                        </button>
                      </>
                   )}
                 </div>
              </div>

              {/* Content Body */}
              <div className="flex-1 overflow-y-auto p-8 bg-white">
                 {isEditing ? (
                    <div className="h-full flex flex-col">
                      <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="flex-1 w-full p-4 font-mono text-sm bg-slate-50 text-slate-800 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none resize-none shadow-inner"
                        placeholder="Tulis referensi fungsional dengan markdown di sini..."
                        spellCheck="false"
                      />
                      <p className="text-xs text-slate-400 mt-3 font-medium bg-slate-50 p-2 rounded border border-slate-200">
                        ✨ Tip: Gunakan Markdown (<strong># Heading</strong>, <strong>**Bold**</strong>, <strong>- List</strong>) untuk memformat tulisan dokumentasi ini secara profesional.
                      </p>
                    </div>
                 ) : (
                    <div 
                       className="prose prose-slate prose-emerald max-w-4xl pb-10
                                  prose-headings:text-slate-800 prose-headings:font-bold
                                  prose-h1:text-2xl prose-h1:border-b prose-h1:border-slate-200 prose-h1:pb-2 prose-h1:mb-4
                                  prose-h2:text-xl prose-h2:mt-6 prose-h2:mb-3
                                  prose-p:text-slate-600 prose-p:leading-relaxed
                                  prose-li:text-slate-600 prose-li:my-1
                                  prose-a:text-emerald-600 prose-a:no-underline hover:prose-a:underline
                                  prose-strong:text-slate-800 
                                  prose-code:text-emerald-700 prose-code:bg-emerald-50 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm prose-code:font-medium
                                  bg-white min-h-full"
                       dangerouslySetInnerHTML={renderMarkdown()}
                    />
                 )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8">
               <BookOpen className="w-16 h-16 text-slate-200 mb-4" />
               <p className="text-lg font-medium text-slate-500">Pilih atau buat catatan instruksi untuk memulai</p>
               <p className="text-sm mt-1 text-center max-w-md">Dokumentasi internal membantu mencatat informasi penting tentang alur per modul teknis fungsional aplikasi ini.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
