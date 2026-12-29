import React, { useState } from 'react';
import { Book } from '../types';
import { BookOpen, Trash2, Edit3, ChevronDown, ChevronUp } from 'lucide-react';

interface BookCardProps {
  book: Book;
  onDelete: (id: string) => void;
  onEditNotes?: (id: string, notes: string) => void;
}

export const BookCard: React.FC<BookCardProps> = ({
  book,
  onDelete,
  onEditNotes,
}) => {
  const [showNotes, setShowNotes] = useState(false);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [notesText, setNotesText] = useState(book.notes || '');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSaveNotes = () => {
    if (onEditNotes) {
      onEditNotes(book.id, notesText);
    }
    setIsEditingNotes(false);
  };

  return (
    <div
      id={`book-card-${book.id}`}
      className="book-row animate-in group flex gap-3 px-3.5 py-3.5 transition-colors"
    >
      <div className="book-cover mt-0.5" aria-hidden="true">
        <BookOpen className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            {book.isbn && (
              <p className="mb-1 text-[10px] uppercase tracking-wider text-white/35">
                ISBN {book.isbn}
              </p>
            )}
            <h3 className="text-[15px] font-semibold tracking-tight text-white leading-snug break-words">
              {book.title}
            </h3>

            {book.author && (
              <p className="text-sm text-white/55 mt-1 break-words">
                {book.author}
              </p>
            )}
          </div>

          {confirmDelete ? (
            <div className="flex items-center gap-1.5 pt-1 animate-in">
              <span className="text-xs text-white/65 font-medium">Usunąć?</span>
              <button
                id={`confirm-delete-btn-${book.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(book.id);
                  setConfirmDelete(false);
                }}
                className="px-2.5 py-1 rounded-full bg-rose-500 text-white text-xs font-semibold transition-colors hover:bg-rose-400"
              >
                Tak
              </button>
              <button
                id={`cancel-delete-btn-${book.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmDelete(false);
                }}
                className="px-2 py-1 rounded-full bg-white/10 text-xs text-white/75 transition-colors hover:bg-white/15"
              >
                Nie
              </button>
            </div>
          ) : (
            <button
              id={`delete-book-btn-${book.id}`}
              onClick={() => setConfirmDelete(true)}
              title="Usuń z bazy"
              className="p-2 -mr-1 rounded-full text-white/30 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
              aria-label="Usuń książkę"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Notes / Details Section */}
        <div className="mt-2 flex items-center justify-between gap-3 text-xs text-white/40">
          <button
            onClick={() => setShowNotes(!showNotes)}
            className="flex min-w-0 items-center gap-1 hover:text-white transition-colors"
          >
            {book.notes ? (
              <span className="truncate">Notatka: {book.notes}</span>
            ) : (
              <span>+ Dodaj notatkę</span>
            )}
            {showNotes ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <span className="shrink-0 text-[11px] text-white/30">
            {new Date(book.created_at).toLocaleDateString('pl-PL')}
          </span>
        </div>

        {showNotes && (
          <div className="mt-2 pt-2 border-t border-white/10 text-xs">
            {isEditingNotes ? (
              <div className="space-y-2">
                <textarea
                  value={notesText}
                  onChange={(e) => setNotesText(e.target.value)}
                  placeholder="Np. wydanie twarda oprawa, tom 2, pożyczona od Marka..."
                  rows={2}
                  className="w-full p-2 rounded-xl liquid-glass-input text-white text-xs placeholder-white/40 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setIsEditingNotes(false)}
                    className="px-2.5 py-1 rounded-full bg-white/10 text-white/70 hover:bg-white/15"
                  >
                    Anuluj
                  </button>
                  <button
                    onClick={handleSaveNotes}
                    className="px-3 py-1 rounded-full liquid-glass-button-primary font-semibold"
                  >
                    Zapisz
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between text-white/80">
                <p className="text-white/70">
                  {book.notes || 'Brak dodatkowych notatek.'}
                </p>
                <button
                  onClick={() => setIsEditingNotes(true)}
                  className="p-1 rounded-full text-white/40 hover:bg-white/10 hover:text-white"
                  title="Edytuj notatkę"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
      )}
      </div>
    </div>
  );
};
