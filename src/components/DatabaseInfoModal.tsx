import React, { useState } from 'react';
import { X, Database, Check, Copy, Shield, Cloud, Trash2, AlertTriangle } from 'lucide-react';
import { GeminiLogo } from './GeminiLogo';

interface DatabaseInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: any;
  storageSource: 'table' | 'metadata' | 'local';
  onResetAllBooks?: () => void;
}

export const DatabaseInfoModal: React.FC<DatabaseInfoModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  storageSource,
  onResetAllBooks,
}) => {
  const [copied, setCopied] = useState(false);
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);

  if (!isOpen) return null;

  const sqlSchema = `-- Skrypt SQL dla utworzenia tabeli biblioteki (opcjonalny)
CREATE TABLE IF NOT EXISTS public.books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  author TEXT,
  notes TEXT,
  isbn TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Włączenie Row Level Security (RLS)
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;

-- Polityka pozwalająca użytkownikowi na odczyt i zapis własnych książek
CREATE POLICY "Users manage their own books"
ON public.books
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(sqlSchema);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      id="db-info-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="db-info-modal-container"
        className="w-full max-w-lg liquid-glass rounded-3xl p-6 sm:p-7 border border-white/20 shadow-2xl relative animate-in zoom-in-95 duration-200 text-white max-h-[90vh] overflow-y-auto no-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-white/80" />
            <h2 className="text-xl font-bold">Status bazy i synchronizacja</h2>
          </div>
          <button
            id="close-db-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current status cards */}
        <div className="space-y-3 mb-5">
          <div className="p-3.5 rounded-2xl liquid-glass-subtle flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Cloud className="w-5 h-5 text-white/80" />
              <div>
                <p className="text-xs uppercase tracking-widest text-white/50">Połączenie z chmurą</p>
                <p className="text-sm font-semibold text-white/90">
                  Synchronizacja biblioteki
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-white text-black">
              Aktywny
            </span>
          </div>

          <div className="p-3.5 rounded-2xl liquid-glass-subtle flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-white/80" />
              <div>
                <p className="text-xs uppercase tracking-widest text-white/50">Konto użytkownika</p>
                <p className="text-sm text-white font-semibold">
                  {currentUser ? currentUser.email : 'Nie zalogowano (tryb lokalny)'}
                </p>
              </div>
            </div>
            <span className="text-xs text-white/60">
              {currentUser ? 'Powiązany' : 'Lokalnie'}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl liquid-glass-subtle">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs uppercase tracking-widest text-white/50">Warstwa zapisu</span>
              <span className="text-xs font-mono text-white font-bold">
                {storageSource === 'table'
                  ? 'Tabela PostgreSQL (public.books)'
                  : storageSource === 'metadata'
                  ? 'Tryb zgodności'
                  : 'Pamięć lokalna (Offline cache)'}
              </span>
            </div>
            <p className="text-xs text-white/70 leading-relaxed">
              Książki są natychmiast zapisywane w chmurze pod Twoim kontem i synchronizowane
              pomiędzy laptopem a telefonem.
            </p>
          </div>
        </div>

        {/* SQL Schema section */}
        <div className="mt-5 pt-4 border-t border-white/10">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                Opcjonalna tabela PostgreSQL
              </h3>
              <p className="text-xs text-white/50">
                Możesz wkleić ten kod w edytorze SQL bazy:
              </p>
            </div>
            <button
              onClick={copyToClipboard}
              className="px-3 py-1.5 rounded-xl liquid-glass-button text-xs font-semibold flex items-center gap-1.5 hover:bg-white hover:text-black transition-all"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Skopiowano' : 'Kopiuj SQL'}
            </button>
          </div>

          <pre className="p-3 rounded-xl bg-black/60 border border-white/10 text-[11px] font-mono text-white/80 overflow-x-auto leading-relaxed">
            {sqlSchema}
          </pre>
        </div>

        {/* Database Total Reset Section */}
        {onResetAllBooks && (
          <div className="mt-5 pt-4 border-t border-white/10">
            <div className="p-3.5 rounded-2xl bg-red-950/25 border border-red-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-red-400">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Reset bazy danych</span>
                </div>
                <p className="text-xs text-white/60 mt-0.5">
                  Czyści wszystkie książki, usuwa pozycje NPC i resetuje bazę do zera.
                </p>
              </div>

              {isConfirmingReset ? (
                <div className="flex items-center gap-2">
                  <button
                    id="confirm-reset-db-btn"
                    onClick={() => {
                      onResetAllBooks();
                      setIsConfirmingReset(false);
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Potwierdź reset
                  </button>
                  <button
                    onClick={() => setIsConfirmingReset(false)}
                    className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs"
                  >
                    Anuluj
                  </button>
                </div>
              ) : (
                <button
                  id="init-reset-db-btn"
                  onClick={() => setIsConfirmingReset(true)}
                  className="px-3 py-1.5 rounded-xl border border-red-500/40 hover:bg-red-500/20 text-red-300 text-xs font-semibold flex items-center gap-1.5 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Wyczyść wszystko
                </button>
              )}
            </div>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl liquid-glass-button-primary text-xs font-bold"
          >
            Zamknij
          </button>
        </div>
      </div>
    </div>
  );
};
