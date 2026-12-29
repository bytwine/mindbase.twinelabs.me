import React, { useState, useEffect, useRef } from 'react';
import { X, Plus } from 'lucide-react';

interface AddBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddBook: (data: { title: string; author: string; notes?: string }) => void;
  initialTitle?: string;
  existingTitles?: string[];
}

export const AddBookModal: React.FC<AddBookModalProps> = ({
  isOpen,
  onClose,
  onAddBook,
  initialTitle = '',
  existingTitles = [],
}) => {
  const [title, setTitle] = useState(initialTitle);
  const [author, setAuthor] = useState('');
  const [notes, setNotes] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const normalizedTitle = title.trim().toLocaleLowerCase('pl-PL');
  const duplicateTitle = normalizedTitle.length > 0 && existingTitles.some(
    (existingTitle) => existingTitle.trim().toLocaleLowerCase('pl-PL') === normalizedTitle
  );

  useEffect(() => {
    if (isOpen) {
      setTitle(initialTitle);
      setAuthor('');
      setNotes('');
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen, initialTitle]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (duplicateTitle) return;

    onAddBook({
      title: title.trim(),
      author: author.trim(),
      notes: notes.trim() || undefined,
    });

    onClose();
  };

  return (
    <div
      id="add-book-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="add-book-modal-container"
        className="w-full max-w-md liquid-glass rounded-3xl p-6 border border-white/20 shadow-2xl relative animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-white/80" />
            <h2 className="text-xl font-bold text-white tracking-wide">
              Dodaj książkę do bazy
            </h2>
          </div>
          <button
            id="close-add-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Zamknij"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs uppercase tracking-widest text-white/60 mb-1.5 font-semibold">
              Tytuł książki <span className="text-white">*</span>
            </label>
            <input
              ref={inputRef}
              id="new-book-title-input"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="np. Władca Pierścieni"
              className="w-full px-4 py-3 rounded-xl liquid-glass-input text-white text-base focus:outline-none placeholder-white/30"
            />
            {duplicateTitle && (
              <div
                id="duplicate-book-warning"
                className="mt-2 px-3 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white/80 text-sm"
                role="alert"
              >
                <strong className="text-white">Już masz tę książkę.</strong>{' '}
                Nie musisz dodawać jej ponownie.
              </div>
            )}
          </div>

          {/* Author */}
          <div>
            <label className="block text-xs uppercase tracking-widest text-white/60 mb-1.5 font-semibold">
              Autor
            </label>
            <input
              id="new-book-author-input"
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="np. J.R.R. Tolkien"
              className="w-full px-4 py-3 rounded-xl liquid-glass-input text-white text-base focus:outline-none placeholder-white/30"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs uppercase tracking-widest text-white/60 mb-1.5 font-semibold">
              Notatki / Wydanie (opcjonalnie)
            </label>
            <textarea
              id="new-book-notes-input"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="np. wydanie z 2021, twarda oprawa, szukam wydawnictwa Zysk"
              className="w-full px-4 py-2.5 rounded-xl liquid-glass-input text-white text-sm focus:outline-none placeholder-white/30 resize-none"
            />
          </div>

          {/* Buttons */}
          <div className="pt-3 flex items-center justify-end gap-3">
            <button
              type="button"
              id="cancel-add-book-btn"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl liquid-glass text-sm text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            >
              Anuluj
            </button>
            <button
              type="submit"
              id="submit-add-book-btn"
              disabled={duplicateTitle}
              className={`px-6 py-2.5 rounded-xl liquid-glass-button-primary text-sm font-bold flex items-center gap-2 ${
                duplicateTitle ? 'opacity-40 cursor-not-allowed' : ''
              }`}
            >
              <Plus className="w-4 h-4 stroke-[3]" /> Zapisz do bazy
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
