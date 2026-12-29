import type React from 'react';
import { Book } from '../types';
import { Search, CheckCircle2, Plus, X } from 'lucide-react';

interface OwnershipCheckerProps {
  books: Book[];
  onAddQuickBook: (title: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

export const OwnershipChecker: React.FC<OwnershipCheckerProps> = ({
  books,
  onAddQuickBook,
  searchQuery,
  onSearchChange,
}) => {
  const cleanQuery = searchQuery.trim().toLowerCase();

  // Find exact or closest matches in user library
  const matchedBooks = cleanQuery.length >= 2
    ? books.filter((b) =>
        b.title.toLowerCase().includes(cleanQuery) ||
        b.author.toLowerCase().includes(cleanQuery)
      )
    : [];

  const exactMatch = matchedBooks.find(
    (b) => b.title.toLowerCase() === cleanQuery
  ) || matchedBooks[0];

  return (
    <div id="ownership-checker-container" className="w-full sm:w-44">
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/60">
          <Search className="w-4 h-4" />
        </div>
        <input
          id="book-ownership-search-input"
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label="Szukaj w książkach"
          className="ios-search w-full pl-10 pr-10 py-3 rounded-full text-white text-sm focus:outline-none focus:border-white focus:ring-1 focus:ring-white/30 transition-all duration-200"
        />
        {searchQuery && (
          <button
            id="clear-search-btn"
            onClick={() => onSearchChange('')}
            className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-white/50 hover:text-white transition-colors"
            aria-label="Wyczyść wyszukiwanie"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {cleanQuery.length >= 2 && (
        <div
          id="ownership-verdict-banner"
          className="ios-material mt-3 p-3.5 rounded-2xl transition-all duration-300 animate-in"
        >
          {exactMatch ? (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="p-1.5 rounded-full bg-white text-black shrink-0">
                    <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                  </span>
                  <div>
                    <p className="text-xs uppercase tracking-widest text-white/65 font-semibold">
                      Już jest w spisie
                    </p>
                    <h4 className="text-lg font-bold text-white leading-snug">
                      „{exactMatch.title}”
                    </h4>
                    {exactMatch.author && (
                      <p className="text-sm italic text-white/70">
                        {exactMatch.author}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {matchedBooks.length > 1 && (
                <p className="text-xs text-white/50 pt-1 border-t border-white/10">
                  Znaleziono łącznie {matchedBooks.length} pasujące tytuły w Twojej bazie.
                </p>
              )}
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-widest text-white/60 font-semibold">
                  Brak w Twojej bazie
                </p>
                <p className="text-sm text-white/80">
                  W spisie nie ma jeszcze „<span className="text-white font-bold">{searchQuery}</span>”.
                </p>
              </div>
              <button
                id="quick-add-book-btn"
                onClick={() => onAddQuickBook(searchQuery)}
                className="minimal-button px-3 py-2 text-xs gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Dodaj do spisu
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
