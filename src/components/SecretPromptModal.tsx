import React, { useState, useEffect, useRef } from 'react';
import { Terminal, X, CornerDownLeft } from 'lucide-react';

interface SecretPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExecuteCmd: () => void;
}

export const SecretPromptModal: React.FC<SecretPromptModalProps> = ({
  isOpen,
  onClose,
  onExecuteCmd,
}) => {
  const [commandInput, setCommandInput] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setCommandInput('');
      setErrorMessage(null);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = commandInput.trim().toLowerCase();
    if (cmd === 'cmd') {
      onClose();
      onExecuteCmd();
    } else {
      setErrorMessage('Nieznane polecenie. Wpisz „cmd”, aby uruchomić konsolę systemową.');
    }
  };

  return (
    <div
      id="secret-prompt-backdrop"
      className="fixed inset-0 z-[9990] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="secret-prompt-container"
        className="w-full max-w-sm liquid-glass rounded-3xl p-6 border border-white/25 shadow-2xl relative animate-in zoom-in-95 duration-200 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          id="close-secret-prompt-btn"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors"
          aria-label="Zamknij"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl liquid-glass border border-white/25 flex items-center justify-center">
            <Terminal className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white tracking-wide">Dostęp Systemowy</h3>
            <p className="text-xs text-white/50">Wprowadź polecenie aktywacyjne</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-white/70 mb-1.5 font-mono">
              PROMPT:&gt;
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                id="secret-command-input"
                type="text"
                autoComplete="off"
                spellCheck={false}
                placeholder="wpisz cmd..."
                value={commandInput}
                onChange={(e) => {
                  setCommandInput(e.target.value);
                  setErrorMessage(null);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl liquid-glass border border-white/20 text-sm font-mono text-white placeholder-white/30 focus:outline-none focus:border-white focus:ring-1 focus:ring-white transition-all"
              />
              <button
                type="submit"
                id="submit-secret-cmd-btn"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg bg-white text-black hover:bg-neutral-200 transition-colors cursor-pointer"
                title="Zatwierdź"
              >
                <CornerDownLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {errorMessage && (
            <p className="text-xs text-red-300 font-sans animate-in fade-in">
              {errorMessage}
            </p>
          )}

          <div className="pt-1 flex justify-end gap-2">
            <button
              type="button"
              id="cancel-secret-prompt-btn"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl liquid-glass text-xs font-bold text-white/60 hover:text-white transition-colors"
            >
              Anuluj
            </button>
            <button
              type="submit"
              id="confirm-secret-prompt-btn"
              className="px-4 py-1.5 rounded-xl bg-white text-black text-xs font-bold hover:bg-neutral-200 transition-colors shadow-sm"
            >
              Uruchom
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
