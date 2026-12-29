import React, { useState, useEffect, useMemo } from 'react';
import { Book } from './types';
import {
  supabase,
  fetchUserBooks,
  syncBooksToSupabase,
  getDisplayUsername,
  generateUUID,
  resetAllBooksData,
  filterOutNpcBooks,
} from './lib/supabase';
import { OwnershipChecker } from './components/OwnershipChecker';
import { BookCard } from './components/BookCard';
import { AddBookModal } from './components/AddBookModal';
import { AuthModal } from './components/AuthModal';
import { CmdTerminal } from './components/CmdTerminal';
import { MaintenanceScreen } from './components/MaintenanceScreen';
import { SecretPromptModal } from './components/SecretPromptModal';
import { TargetTimeResult } from './lib/polandTime';
import {
  Plus,
  LogOut,
  RefreshCw,
} from 'lucide-react';

interface MaintenanceConfig {
  isMaintenance: boolean;
  scheduledTime?: string;
  targetTimestamp?: number;
}

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAppInitialized, setIsAppInitialized] = useState(false);
  const [splashMinimumElapsed, setSplashMinimumElapsed] = useState(false);
  const [splashExited, setSplashExited] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // Maintenance Mode & CMD State
  const [maintenanceConfig, setMaintenanceConfig] = useState<MaintenanceConfig>(() => {
    try {
      const saved = localStorage.getItem('mindbase_maintenance_config');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Error reading maintenance config:', e);
    }
    return { isMaintenance: false };
  });

  const [isCmdOpen, setIsCmdOpen] = useState(false);
  const [isSecretPromptOpen, setIsSecretPromptOpen] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [quickAddTitle, setQuickAddTitle] = useState('');

  // Notification / toast status with undo support
  interface ToastState {
    message: string;
    actionLabel?: string;
    onAction?: () => void;
  }
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = (msg: string, action?: { actionLabel: string; onAction: () => void }) => {
    setToast({
      message: msg,
      actionLabel: action?.actionLabel,
      onAction: action?.onAction,
    });
    setTimeout(() => {
      setToast((current) => (current?.message === msg ? null : current));
    }, 4500);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => setSplashMinimumElapsed(true), 3000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isAppInitialized || !splashMinimumElapsed) return;
    const timer = window.setTimeout(() => setSplashExited(true), 320);
    return () => window.clearTimeout(timer);
  }, [isAppInitialized, splashMinimumElapsed]);

  // 1. Initial Auth Check & Session Listener
  useEffect(() => {
    let mounted = true;

    async function initSession() {
      try {
        const { data } = await supabase.auth.getSession();
        if (mounted && data?.session?.user) {
          setUser(data.session.user);
          await loadBooks(data.session.user.id);
        } else {
          // Load local cached books - remove any legacy npc sample books
          const cached = localStorage.getItem('mindbase_guest_books');
          if (cached) {
            try {
              const parsed: Book[] = filterOutNpcBooks(JSON.parse(cached));
              setBooks(parsed);
              localStorage.setItem('mindbase_guest_books', JSON.stringify(parsed));
            } catch {
              setBooks([]);
              localStorage.setItem('mindbase_guest_books', JSON.stringify([]));
            }
          } else {
            setBooks([]);
            localStorage.setItem('mindbase_guest_books', JSON.stringify([]));
          }
        }
      } catch (err) {
        console.error('Session init error:', err);
      } finally {
        if (mounted) {
          setLoading(false);
          setIsAppInitialized(true);
        }
      }
    }

    initSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      if (session?.user) {
        setUser(session.user);
        await loadBooks(session.user.id);
      } else {
        setUser(null);
        const cached = localStorage.getItem('mindbase_guest_books');
        let parsedGuest: Book[] = [];
        if (cached) {
          try {
            parsedGuest = filterOutNpcBooks(JSON.parse(cached));
          } catch {}
        }
        setBooks(parsedGuest);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // 2. Load books for logged in user
  const loadBooks = async (userId: string) => {
    setLoading(true);
    try {
      const result = await fetchUserBooks(userId);
      setBooks(result.books);
    } catch (err) {
      console.error('Error fetching books:', err);
    } finally {
      setLoading(false);
    }
  };

  // 3. Save books to Supabase
  const persistBooks = async (updatedBooks: Book[]) => {
    const cleanList = filterOutNpcBooks(updatedBooks);
    setBooks(cleanList);

    if (user?.id) {
      setSyncing(true);
      try {
        const res = await syncBooksToSupabase(user.id, cleanList);
        if (res.success) {
          showToast(res.source === 'table' ? 'Zapisano i zsynchronizowano w chmurze' : 'Zapisano w trybie zgodności');
        } else {
          showToast(`Nie udało się zapisać: ${res.error || 'błąd synchronizacji'}`);
        }
      } catch (err) {
        console.error('Failed to sync with Supabase:', err);
      } finally {
        setSyncing(false);
      }
    } else {
      localStorage.setItem('mindbase_guest_books', JSON.stringify(cleanList));
      showToast('Zapisano lokalnie');
    }
  };

  // Total Reset Handler
  const handleResetAllBooks = async () => {
    setLoading(true);
    try {
      await resetAllBooksData(user?.id);
      setBooks([]);
      showToast('Zresetowano i wyczyszczono całą bazę książek');
    } catch (err) {
      console.error('Reset error:', err);
      showToast('Wystąpił błąd podczas resetowania');
    } finally {
      setLoading(false);
    }
  };

  // Book CRUD Handlers
  const handleAddBook = (bookData: {
    title: string;
    author: string;
    notes?: string;
  }) => {
    const normalizedTitle = bookData.title.trim().toLocaleLowerCase('pl-PL');
    const alreadyExists = books.some(
      (book) => book.title.trim().toLocaleLowerCase('pl-PL') === normalizedTitle
    );

    if (alreadyExists) {
      showToast(`Już masz „${bookData.title.trim()}” — nie musisz dodawać jej ponownie`);
      return;
    }

    const newBook: Book = {
      id: generateUUID(),
      title: bookData.title.trim(),
      author: bookData.author.trim(),
      notes: bookData.notes?.trim() || undefined,
      created_at: new Date().toISOString(),
      user_id: user?.id,
    };

    const updated = [newBook, ...books];
    persistBooks(updated);
    showToast(`Dodano „${newBook.title}”`);
  };

  const handleQuickAdd = (title: string) => {
    setQuickAddTitle(title);
    setIsAddModalOpen(true);
  };

  const handleDeleteBook = (bookId: string) => {
    const bookIndex = books.findIndex((b) => b.id === bookId);
    if (bookIndex === -1) return;
    const bookToDelete = books[bookIndex];

    const updated = books.filter((b) => b.id !== bookId);
    persistBooks(updated);

    showToast(`Usunięto „${bookToDelete.title}”`, {
      actionLabel: 'Cofnij',
      onAction: () => {
        const restored = [...books];
        restored.splice(bookIndex, 0, bookToDelete);
        persistBooks(restored);
        showToast(`Przywrócono „${bookToDelete.title}”`);
      },
    });
  };

  const handleEditNotes = (bookId: string, notes: string) => {
    const updated = books.map((b) => (b.id === bookId ? { ...b, notes } : b));
    persistBooks(updated);
    showToast('Zaktualizowano notatkę');
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    const cached = localStorage.getItem('mindbase_guest_books');
    let parsedGuest: Book[] = [];
    if (cached) {
      try {
        parsedGuest = JSON.parse(cached).filter((b: Book) => !b.id.startsWith('sample-'));
      } catch {}
    }
    setBooks(parsedGuest);
    showToast('Wylogowano pomyślnie');
  };

  const handleShutdown = (targetTime?: TargetTimeResult) => {
    const config: MaintenanceConfig = {
      isMaintenance: true,
      scheduledTime: targetTime?.displayTime,
      targetTimestamp: targetTime?.targetTimestamp,
    };
    setMaintenanceConfig(config);
    localStorage.setItem('mindbase_maintenance_config', JSON.stringify(config));
    showToast('Aktywowano tryb konserwacji serwisu');
  };

  const handleTurnOn = () => {
    const config: MaintenanceConfig = {
      isMaintenance: false,
    };
    setMaintenanceConfig(config);
    localStorage.removeItem('mindbase_maintenance_config');
    showToast('Serwis przywrócony online!');
  };

  // Keyboard sequence listener for secret code: "0987654321"
  useEffect(() => {
    let keyBuffer = '';
    const TARGET = '0987654321';
    let resetTimer: any = null;

    const handleKeyDown = (e: KeyboardEvent) => {
      // If CMD terminal or secret prompt is already open, do not intercept
      if (isCmdOpen || isSecretPromptOpen) return;

      // In normal mode, if focused on a text input/textarea, ignore digits
      const activeEl = document.activeElement;
      const isInput = activeEl?.tagName === 'INPUT' || activeEl?.tagName === 'TEXTAREA';
      if (isInput && !maintenanceConfig.isMaintenance) {
        return;
      }

      let digit: string | null = null;
      if (e.key >= '0' && e.key <= '9') {
        digit = e.key;
      } else if (e.code && (e.code.startsWith('Digit') || e.code.startsWith('Numpad'))) {
        const char = e.code.replace('Digit', '').replace('Numpad', '');
        if (char >= '0' && char <= '9') {
          digit = char;
        }
      }

      if (digit !== null) {
        keyBuffer += digit;
        if (resetTimer) clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          keyBuffer = '';
        }, 6000);

        if (keyBuffer.length > TARGET.length) {
          keyBuffer = keyBuffer.slice(-TARGET.length);
        }
        if (keyBuffer === TARGET || keyBuffer.endsWith(TARGET)) {
          keyBuffer = '';
          if (resetTimer) clearTimeout(resetTimer);
          setIsSecretPromptOpen(true);
        }
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        keyBuffer = '';
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (resetTimer) clearTimeout(resetTimer);
    };
  }, [isCmdOpen, isSecretPromptOpen, maintenanceConfig.isMaintenance]);

  // Search results sorted A-Z
  const filteredBooks = useMemo(() => {
    let list = [...books];

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)
      );
    }

    // Strictly sort from A to Z
    list.sort((a, b) => a.title.localeCompare(b.title, 'pl', { sensitivity: 'base' }));

    return list;
  }, [books, searchQuery]);

  const totalFilteredBooks = filteredBooks.length;
  const isSplashReadyToExit = isAppInitialized && splashMinimumElapsed;

  // Maintenance Mode View
  if (maintenanceConfig.isMaintenance) {
    return (
      <div
        id="mindbase-maintenance-mode-root"
        className="min-h-screen bg-[#030303] text-white selection:bg-white selection:text-black flex flex-col items-center justify-center relative"
      >
        <MaintenanceScreen
          scheduledTime={maintenanceConfig.scheduledTime}
          targetTimestamp={maintenanceConfig.targetTimestamp}
        />

        {/* Secret Prompt Modal (triggered by 0987654321 sequence or secret trigger) */}
        <SecretPromptModal
          isOpen={isSecretPromptOpen}
          onClose={() => setIsSecretPromptOpen(false)}
          onExecuteCmd={() => {
            setIsSecretPromptOpen(false);
            setIsCmdOpen(true);
          }}
        />

        {/* Classic CMD Terminal */}
        <CmdTerminal
          isOpen={isCmdOpen}
          onClose={() => setIsCmdOpen(false)}
          isMaintenanceMode={maintenanceConfig.isMaintenance}
          onShutdown={handleShutdown}
          onTurnOn={handleTurnOn}
          totalBooksCount={books.length}
          onResetBooks={handleResetAllBooks}
        />
      </div>
    );
  }

  if (!splashExited) {
    return (
      <main
        className={`loading-screen${isSplashReadyToExit ? ' loading-screen-exit' : ''}`}
        role="status"
        aria-label="Ładowanie mindbase"
        aria-busy="true"
      >
        <div className="loading-screen-content">
          <h1 className="brand-wordmark loading-wordmark">mindbase</h1>
          <span className="loading-indicator" aria-hidden="true">
            <span className="loading-indicator-bar" />
          </span>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <div className="app-shell min-h-screen">
        <main className="app-enter flex min-h-screen flex-col items-center justify-center gap-9">
          <h1 className="brand-wordmark">mindbase</h1>
          <button
            id="guest-login-btn"
            onClick={() => setIsAuthModalOpen(true)}
            className="minimal-button px-6 py-3 text-sm"
          >
            zalogujmy się
          </button>
        </main>
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onAuthSuccess={(authenticatedUser) => {
            setUser(authenticatedUser);
            loadBooks(authenticatedUser.id);
            showToast(`Zalogowano jako ${getDisplayUsername(authenticatedUser)}`);
          }}
          onAdminTerminalTrigger={() => {
            setIsCmdOpen(true);
            showToast('Uruchomiono wiersz poleceń (CMD)');
          }}
        />
      </div>
    );
  }

  return (
    <div
      id="mindbase-app"
      className="app-shell app-enter min-h-screen text-white flex flex-col items-center"
    >
      <div className="w-full max-w-5xl min-h-screen flex flex-col px-5 pb-20 sm:px-8">
        <header
          id="main-app-header"
          className="flex items-center justify-between border-b border-white/15 py-6"
        >
          <h1 className="brand-wordmark">mindbase</h1>

          {user ? (
            <button
              id="sign-out-btn"
              onClick={handleSignOut}
              title="Wyloguj się"
              className="minimal-button h-10 w-10"
              aria-label="Wyloguj"
            >
              <LogOut className="h-4 w-4" />
            </button>
          ) : (
            <button
              id="open-auth-btn"
              onClick={() => setIsAuthModalOpen(true)}
              className="minimal-button px-5 py-2.5 text-sm"
            >
              Zaloguj
            </button>
          )}
        </header>

        <section id="collection-summary-section" className="mb-6 pt-10">
          <div className="collection-summary flex flex-col gap-5 border-b border-white/15 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <h2 className="collection-heading text-2xl font-medium tracking-tight">Książki</h2>
              <span className="book-count">({books.length})</span>
            </div>
            <div className="flex items-center gap-3">
              <OwnershipChecker
                books={books}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onAddQuickBook={handleQuickAdd}
              />
              <button
                id="collection-add-book-btn"
                onClick={() => {
                  setQuickAddTitle('');
                  setIsAddModalOpen(true);
                }}
                className="minimal-button h-10 w-10 shrink-0"
                aria-label="Dodaj książkę"
                title="Dodaj książkę"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        <main id="books-list-container" className="flex-1">
          {loading ? (
            <div className="py-16 text-center">
              <RefreshCw className="mx-auto h-5 w-5 animate-spin text-white/50" />
            </div>
          ) : totalFilteredBooks === 0 ? (
            <div className="min-h-32" />
          ) : (
            <div className="book-grid">
              {filteredBooks.map((book) => (
                <BookCard
                  key={book.id}
                  book={book}
                  onDelete={handleDeleteBook}
                  onEditNotes={handleEditNotes}
                />
              ))}
            </div>
          )}
        </main>

      </div>

      {/* Floating Toast Notification with Action (e.g. Undo delete) */}
      {toast && (
        <div
          id="toast-notification"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl liquid-glass text-xs font-bold text-white border border-white/30 shadow-2xl animate-in fade-in slide-in-from-bottom-4 flex items-center gap-3"
        >
          <span>{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              id="toast-undo-action-btn"
              onClick={() => {
                toast.onAction?.();
                setToast(null);
              }}
              className="px-2.5 py-1 rounded-lg bg-white text-black text-xs font-bold hover:bg-neutral-200 transition-all cursor-pointer shadow-sm"
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}

      {/* Modals */}
      <AddBookModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddBook={handleAddBook}
        existingTitles={books.map((book) => book.title)}
        initialTitle={quickAddTitle}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={(u) => {
          setUser(u);
          loadBooks(u.id);
          showToast(`Zalogowano jako ${getDisplayUsername(u)}`);
        }}
        onAdminTerminalTrigger={() => {
          setIsCmdOpen(true);
          showToast('Uruchomiono wiersz poleceń (CMD)');
        }}
      />

      {/* Secret Prompt Modal (opened via 0987654321 keystroke) */}
      <SecretPromptModal
        isOpen={isSecretPromptOpen}
        onClose={() => setIsSecretPromptOpen(false)}
        onExecuteCmd={() => {
          setIsSecretPromptOpen(false);
          setIsCmdOpen(true);
        }}
      />

      {/* Classic CMD Terminal */}
      <CmdTerminal
        isOpen={isCmdOpen}
        onClose={() => setIsCmdOpen(false)}
        isMaintenanceMode={maintenanceConfig.isMaintenance}
        onShutdown={handleShutdown}
        onTurnOn={handleTurnOn}
        totalBooksCount={books.length}
        onResetBooks={handleResetAllBooks}
      />
    </div>
  );
}
