import React, { useState, useEffect, useRef } from 'react';
import { Minus, Square, X, Terminal } from 'lucide-react';
import { formatPolandTime, formatPolandDate, parseTargetPolandTime, TargetTimeResult } from '../lib/polandTime';

interface CmdTerminalProps {
  isOpen: boolean;
  onClose: () => void;
  isMaintenanceMode: boolean;
  onShutdown: (targetTime?: TargetTimeResult) => void;
  onTurnOn: () => void;
  totalBooksCount: number;
  onResetBooks?: () => void;
}

interface TerminalLine {
  id: string;
  type: 'prompt' | 'output' | 'error' | 'success';
  text: string;
}

export const CmdTerminal: React.FC<CmdTerminalProps> = ({
  isOpen,
  onClose,
  isMaintenanceMode,
  onShutdown,
  onTurnOn,
  totalBooksCount,
  onResetBooks,
}) => {
  const [history, setHistory] = useState<TerminalLine[]>([
    {
      id: 'init-1',
      type: 'output',
      text: 'Microsoft Windows [Wersja 10.0.19045.3803]',
    },
    {
      id: 'init-2',
      type: 'output',
      text: '(c) Microsoft Corporation. Wszelkie prawa zastrzeżone.\n',
    },
    {
      id: 'init-3',
      type: 'output',
      text: '[MindBase Terminal OS v2.4] Połączono jako: 0987654321terminal',
    },
    {
      id: 'init-4',
      type: 'output',
      text: 'Wpisz „help”, aby wyświetlić listę dostępnych poleceń.\n',
    },
  ]);

  const [currentInput, setCurrentInput] = useState('');
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [isMaximized, setIsMaximized] = useState(false);

  const terminalEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
        terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  }, [isOpen, history]);

  if (!isOpen) return null;

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rawInput = currentInput;
    const trimmed = rawInput.trim();
    if (!trimmed) {
      setHistory((prev) => [
        ...prev,
        { id: String(Date.now()), type: 'prompt', text: 'C:\\MINDBASE\\ADMIN>' },
      ]);
      return;
    }

    // Add to history
    setCommandHistory((prev) => [...prev, trimmed]);
    setHistoryIndex(-1);

    const parts = trimmed.split(/\s+/);
    const mainCommand = parts[0].toLowerCase();
    const args = parts.slice(1).join(' ');

    const newLines: TerminalLine[] = [
      { id: `${Date.now()}-cmd`, type: 'prompt', text: `C:\\MINDBASE\\ADMIN> ${rawInput}` },
    ];

    switch (mainCommand) {
      case 'help':
        newLines.push({
          id: `${Date.now()}-out`,
          type: 'output',
          text: `Dostępne polecenia konsoli MindBase:
  shutdown         - Wyłącza stronę i aktywuje komunikat naprawczy
  shutdown HH:MM   - Wyłącza stronę z licznikiem do wybranej godziny czasu polskiego (np. shutdown 20:00)
  turnon           - Przywraca działanie strony i wyłącza tryb naprawczy
  status           - Wyświetla aktualny status systemu, bazy i czas
  reset, purge     - Resetuje i całkowicie czyści bazę książek (usuwa pozycje NPC i testowe)
  cls, clear       - Czyści ekran konsoli
  exit             - Zamyka wiersz poleceń`,
        });
        break;

      case 'reset':
      case 'purge':
        onResetBooks?.();
        newLines.push({
          id: `${Date.now()}-out`,
          type: 'output',
          text: `[OK] Baza danych została całkowicie zresetowana.
Wszystkie książki testowe, pozycje NPC i pamięć podręczna zostały wyczyszczone.
Księgozbiór jest teraz pusty i gotowy na nowe wpisy.`,
        });
        break;

      case 'cls':
      case 'clear':
        setHistory([]);
        setCurrentInput('');
        return;

      case 'exit':
        onClose();
        setCurrentInput('');
        return;

      case 'status':
        newLines.push({
          id: `${Date.now()}-out`,
          type: 'output',
          text: `================ SYSTEM STATUS ================
Stan witryny:         ${isMaintenanceMode ? '🔴 W TRYBIE NAPRAWCZYM (SHUTDOWN)' : '🟢 ONLINE / AKTYWNA'}
Czas polski (Warszawa): ${formatPolandTime()} (${formatPolandDate()})
Połączona sesja:      0987654321terminal (Administrator)
Pozycji w katalogu:   ${totalBooksCount}
Host bazy:            Cloud Service Engine
===============================================`,
        });
        break;

      case 'shutdown': {
        if (args) {
          // Attempt parsing time e.g. "20:00"
          const parsed = parseTargetPolandTime(args);
          if (parsed) {
            newLines.push({
              id: `${Date.now()}-out`,
              type: 'success',
              text: `[OK] Inicjalizacja procedury wyłączenia strony...
Zaplanowano czas zakończenia prac: ${parsed.displayTime} (czas polski).
Strona zostaje natychmiast przełączona w tryb: „strona niedostępna na czas naprawy” z aktywnym licznikiem.`,
            });
            onShutdown(parsed);
          } else {
            newLines.push({
              id: `${Date.now()}-err`,
              type: 'error',
              text: `Błąd formatu godziny. Użyj formatu HH:MM, np: shutdown 20:00`,
            });
          }
        } else {
          newLines.push({
            id: `${Date.now()}-out`,
            type: 'success',
            text: `[OK] Inicjalizacja procedury wyłączenia strony...
Strona zostaje natychmiast wyłączona dla wszystkich użytkowników.
Aktywowano ekran: „Strona niedostępna na czas naprawy”.`,
          });
          onShutdown(undefined);
        }
        break;
      }

      case 'turnon': {
        newLines.push({
          id: `${Date.now()}-out`,
          type: 'success',
          text: `[OK] Procedura przywracania serwisu...
Tryb naprawczy wyłączony. Strona i katalog książek są ponownie dostępne online!`,
        });
        onTurnOn();
        break;
      }

      default:
        newLines.push({
          id: `${Date.now()}-err`,
          type: 'error',
          text: `'${rawInput}' nie jest rozpoznawana jako polecenie wewnętrzne lub zewnętrzne, program wykonywalny lub plik wsadowy. Wpisz 'help', aby uzyskać listę poleceń.`,
        });
        break;
    }

    setHistory((prev) => [...prev, ...newLines]);
    setCurrentInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length === 0) return;
      const nextIdx = historyIndex === -1 ? commandHistory.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIdx);
      setCurrentInput(commandHistory[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex === -1) return;
      if (historyIndex < commandHistory.length - 1) {
        const nextIdx = historyIndex + 1;
        setHistoryIndex(nextIdx);
        setCurrentInput(commandHistory[nextIdx]);
      } else {
        setHistoryIndex(-1);
        setCurrentInput('');
      }
    }
  };

  return (
    <div
      id="cmd-terminal-backdrop"
      className="fixed inset-0 z-[9999] flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={() => inputRef.current?.focus()}
    >
      <div
        id="cmd-terminal-window"
        className={`w-full bg-[#0c0c0c] border border-neutral-700 shadow-[0_20px_50px_rgba(0,0,0,0.9)] flex flex-col transition-all duration-150 ${
          isMaximized
            ? 'h-[98vh] max-w-[99vw] rounded-none'
            : 'h-[540px] max-h-[92vh] max-w-3xl rounded-lg'
        }`}
        style={{ fontFamily: "'Consolas', 'Courier New', monospace" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Title Bar */}
        <div
          id="cmd-title-bar"
          className="bg-[#1f1f1f] text-neutral-300 px-3 py-1.5 flex items-center justify-between select-none border-b border-neutral-800 text-xs shrink-0"
        >
          <div className="flex items-center gap-2">
            <Terminal className="w-3.5 h-3.5 text-neutral-400" />
            <span className="font-semibold tracking-wide">
              Wiersz polecenia - Administrator: 0987654321terminal
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              id="cmd-minimize-btn"
              onClick={onClose}
              className="p-1 hover:bg-neutral-700 text-neutral-400 hover:text-white rounded transition-colors cursor-pointer"
              title="Minimalizuj"
            >
              <Minus className="w-3 h-3" />
            </button>
            <button
              id="cmd-maximize-btn"
              onClick={() => setIsMaximized(!isMaximized)}
              className="p-1 hover:bg-neutral-700 text-neutral-400 hover:text-white rounded transition-colors cursor-pointer"
              title={isMaximized ? 'Przywróć' : 'Maksymalizuj'}
            >
              <Square className="w-2.5 h-2.5" />
            </button>
            <button
              id="cmd-close-btn"
              onClick={onClose}
              className="p-1 hover:bg-red-600 text-neutral-400 hover:text-white rounded transition-colors cursor-pointer"
              title="Zamknij"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Terminal Screen Body */}
        <div
          id="cmd-screen-body"
          className="flex-1 p-4 bg-black text-[#cccccc] text-[13px] leading-relaxed overflow-y-auto overflow-x-hidden font-mono select-text"
          onClick={() => inputRef.current?.focus()}
        >
          {history.map((line) => (
            <div
              key={line.id}
              className={`whitespace-pre-wrap break-all ${
                line.type === 'error'
                  ? 'text-red-400'
                  : line.type === 'success'
                  ? 'text-emerald-400'
                  : line.type === 'prompt'
                  ? 'text-white font-bold'
                  : 'text-[#cccccc]'
              }`}
            >
              {line.text}
            </div>
          ))}

          {/* Active Input Line */}
          <form onSubmit={handleCommandSubmit} className="flex items-center gap-1 mt-1">
            <span className="text-white font-bold shrink-0">C:\MINDBASE\ADMIN&gt;</span>
            <input
              ref={inputRef}
              id="cmd-live-input"
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={currentInput}
              onChange={(e) => setCurrentInput(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 bg-transparent border-none outline-none text-white font-mono p-0 focus:ring-0 text-[13px]"
            />
          </form>

          <div ref={terminalEndRef} />
        </div>
      </div>
    </div>
  );
};
