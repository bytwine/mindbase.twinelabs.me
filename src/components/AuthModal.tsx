import React, { useState } from 'react';
import { supabase, normalizeUserIdentifier } from '../lib/supabase';
import { X, LogIn, UserPlus, Lock, User, AlertCircle, CheckCircle2 } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: any) => void;
  defaultMode?: 'signin' | 'signup';
  onAdminTerminalTrigger?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
  defaultMode = 'signin',
  onAdminTerminalTrigger,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>(defaultMode);
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const identifier = usernameOrEmail.trim();
    const cleanPassword = password.trim();

    if (!identifier) {
      setErrorMsg('Wprowadź nazwę użytkownika lub e-mail.');
      return;
    }

    const cleanIdentifier = identifier.toLowerCase().replace(/\s+/g, '');

    // Special terminal admin bypass: 0987654321terminal / admin
    const isTerminalUser =
      cleanIdentifier === '0987654321terminal' ||
      cleanIdentifier === '0987654321terminal@mindbase.local' ||
      cleanIdentifier.startsWith('0987654321terminal');

    if (isTerminalUser) {
      if (cleanPassword.toLowerCase() === 'admin') {
        setUsernameOrEmail('');
        setPassword('');
        setErrorMsg(null);
        onClose();
        // Trigger terminal immediately
        setTimeout(() => {
          onAdminTerminalTrigger?.();
        }, 50);
        return;
      } else {
        setErrorMsg('Nieprawidłowe hasło terminala. Wpisz: admin');
        return;
      }
    }

    if (!cleanPassword || cleanPassword.length < 6) {
      setErrorMsg('Hasło musi mieć co najmniej 6 znaków.');
      return;
    }

    setLoading(true);
    const normalizedEmail = normalizeUserIdentifier(identifier);
    const displayUsername = identifier.includes('@') ? identifier.split('@')[0] : identifier;

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password: password,
          options: {
            data: {
              username: displayUsername,
              books: [],
            },
          },
        });

        if (error) {
          throw error;
        }

        if (data.session) {
          setInfoMsg('Konto utworzone pomyślnie! Zalogowano.');
          onAuthSuccess(data.user);
          setTimeout(() => onClose(), 800);
        } else if (data.user) {
          setInfoMsg(
            'Konto utworzone! Jeśli wymagane jest potwierdzenie e-mail, sprawdź swoją skrzynkę, a potem zaloguj się.'
          );
          setMode('signin');
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password: password,
        });

        if (error) {
          if (error.message.includes('Email not confirmed')) {
            throw new Error(
              'Wymagane jest potwierdzenie adresu e-mail. Sprawdź swoją skrzynkę pocztową lub skontaktuj się z administratorem.'
            );
          }
          if (error.message.includes('Invalid login credentials')) {
            throw new Error('Nieprawidłowa nazwa użytkownika / e-mail lub hasło.');
          }
          throw error;
        }

        if (data.user) {
          onAuthSuccess(data.user);
          onClose();
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Wystąpił błąd podczas autoryzacji.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      id="auth-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="auth-modal-container"
        className="w-full max-w-md liquid-glass rounded-3xl p-6 sm:p-8 border border-white/20 shadow-2xl relative animate-in zoom-in-95 duration-200 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          id="close-auth-modal-btn"
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors"
          aria-label="Zamknij"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Branding header */}
        <div className="flex flex-col items-center text-center mb-6">
          <h2 className="brand-wordmark">mindbase</h2>
        </div>

        {/* Mode switcher tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl liquid-glass-subtle mb-6">
          <button
            type="button"
            id="tab-signin-btn"
            onClick={() => {
              setMode('signin');
              setErrorMsg(null);
            }}
            className={`py-2 text-sm font-bold rounded-xl transition-all ${
              mode === 'signin'
                ? 'bg-white text-black shadow-md'
                : 'text-white/60 hover:text-white'
            }`}
          >
            Logowanie
          </button>
          <button
            type="button"
            id="tab-signup-btn"
            onClick={() => {
              setMode('signup');
              setErrorMsg(null);
            }}
            className={`py-2 text-sm font-bold rounded-xl transition-all ${
              mode === 'signup'
                ? 'bg-white text-black shadow-md'
                : 'text-white/60 hover:text-white'
            }`}
          >
            Rejestracja
          </button>
        </div>

        {/* Feedback messages */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-white/10 border border-white/20 text-xs text-white flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-white shrink-0 mt-0.5" />
            <span className="leading-relaxed">{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div className="mb-4 p-3 rounded-xl bg-white/10 border border-white/30 text-xs text-white flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-white shrink-0 mt-0.5" />
            <span className="leading-relaxed">{infoMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-widest text-white/60 mb-1.5 font-semibold">
              Nazwa użytkownika lub E-mail
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                <User className="w-4 h-4" />
              </div>
              <input
                id="auth-identifier-input"
                type="text"
                required
                value={usernameOrEmail}
                onChange={(e) => setUsernameOrEmail(e.target.value)}
                placeholder="np. kuba lub kuba@example.com"
                className="w-full pl-10 pr-4 py-3 rounded-xl liquid-glass-input text-white text-base focus:outline-none placeholder-white/30"
              />
            </div>
            <p className="text-[11px] text-white/40 mt-1 italic">
              Wpisz tę samą nazwę na laptopie i telefonie, aby mieć wspólne konto.
            </p>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-widest text-white/60 mb-1.5 font-semibold">
              Hasło
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="auth-password-input"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-3 rounded-xl liquid-glass-input text-white text-base focus:outline-none placeholder-white/30"
              />
            </div>
          </div>

          <button
            type="submit"
            id="auth-submit-btn"
            disabled={loading}
            className="w-full mt-2 py-3 px-4 rounded-xl liquid-glass-button-primary font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50 transition-all cursor-pointer"
          >
            {loading ? (
              <span className="animate-pulse">Łączenie...</span>
            ) : mode === 'signin' ? (
              <>
                <LogIn className="w-4 h-4" /> Zaloguj się
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" /> Utwórz konto
              </>
            )}
          </button>
        </form>

        <p className="mt-5 text-center text-[11px] text-white/40">
          Twoje dane są bezpiecznie przechowywane i synchronizowane między urządzeniami.
        </p>
      </div>
    </div>
  );
};
