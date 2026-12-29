import { createClient } from '@supabase/supabase-js';
import { Book, UserProfile } from '../types';

export const SUPABASE_URL = 'https://uxbqzqwtsmdobijusqyk.supabase.co';
export const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV4YnF6cXd0c21kb2JpanVzcXlrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkxMjY0MTksImV4cCI6MjEwNDcwMjQxOX0.iMbn8IbEIh4T7vldzk5Ix11Z0F8WDR91xBstzvOAt98';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

const LOCAL_STORAGE_BOOKS_KEY = 'mindbase_local_books_cache';

// Generate RFC4122 v4 UUID compatible with PostgreSQL UUID primary keys
export function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function ensureUUID(id: string | undefined): string {
  if (id && UUID_REGEX.test(id)) return id;
  return generateUUID();
}

// Known legacy NPC sample titles and prefixes to permanently ban & purge
export const NPC_TITLES = [
  'cień i kość',
  'cien i kosc',
  'shadow and bone',
  'diuna',
  'dune',
  'hyperion',
  'limes inferior',
  'solaris',
  'wiedźmin: miecz przeznaczenia',
  'wiedzmin: miecz przeznaczenia',
  'miecz przeznaczenia',
];

export function isNpcBook(b: { id?: string; title?: string } | null | undefined): boolean {
  if (!b) return false;
  if (
    typeof b.id === 'string' &&
    (b.id.startsWith('sample') || b.id.includes('sample-') || b.id.includes('sample_'))
  ) {
    return true;
  }
  const cleanTitle = (b.title || '').trim().toLowerCase();
  if (!cleanTitle) return false;
  return NPC_TITLES.some((t) => cleanTitle === t || cleanTitle.startsWith(t));
}

export function filterOutNpcBooks(books: Book[]): Book[] {
  if (!Array.isArray(books)) return [];
  return books.filter((b) => !isNpcBook(b));
}

// Helper to sanitize/convert username to standard email format if user entered username without domain
export function normalizeUserIdentifier(input: string): string {
  const trimmed = input.trim().toLowerCase();
  if (trimmed.includes('@')) {
    return trimmed;
  }
  // If user entered plain username like "kuba", map to standard consistent domain
  return `${trimmed.replace(/[^a-z0-9._-]/g, '')}@mindbase.app`;
}

// Extract display username from email or metadata
export function getDisplayUsername(user: { email?: string; user_metadata?: any }): string {
  if (user.user_metadata?.username) {
    return user.user_metadata.username;
  }
  if (!user.email) return 'Użytkownik';
  if (user.email.endsWith('@mindbase.app')) {
    return user.email.replace('@mindbase.app', '');
  }
  return user.email.split('@')[0];
}

/**
 * Fetch books belonging to the currently authenticated user.
 * The PostgreSQL table is the source of truth. user_metadata is used only
 * as a one-time legacy fallback when the table cannot be read at all.
 */
export async function fetchUserBooks(
  userId: string
): Promise<{ books: Book[]; source: 'table' | 'metadata' | 'local' }> {
  const { data: tableData, error: tableError } = await supabase
    .from('books')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  // An empty table is a valid result. Do NOT restore old metadata here:
  // doing that makes deleted books come back after a refresh.
  if (!tableError) {
    const cleanList = filterOutNpcBooks(
      (tableData || []).map((row: any) => ({
        id: String(row.id),
        title: String(row.title || ''),
        author: row.author || '',
        notes: row.notes || '',
        isbn: row.isbn || '',
        created_at: row.created_at || new Date().toISOString(),
        updated_at: row.updated_at,
        user_id: row.user_id,
      }))
    );
    try {
      localStorage.setItem(`${LOCAL_STORAGE_BOOKS_KEY}_${userId}`, JSON.stringify(cleanList));
    } catch {}
    return { books: cleanList, source: 'table' };
  }

  console.warn('Supabase table fetch error:', tableError.message);

  // Legacy fallback for installations that have not created public.books yet.
  try {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (!userError && userData.user?.id === userId && Array.isArray(userData.user.user_metadata?.books)) {
      const metaBooks = filterOutNpcBooks(userData.user.user_metadata.books);
      try {
        localStorage.setItem(`${LOCAL_STORAGE_BOOKS_KEY}_${userId}`, JSON.stringify(metaBooks));
      } catch {}
      return { books: metaBooks, source: 'metadata' };
    }
  } catch (err) {
    console.warn('Supabase metadata fetch error:', err);
  }

  try {
    const cached = localStorage.getItem(`${LOCAL_STORAGE_BOOKS_KEY}_${userId}`);
    if (cached) return { books: filterOutNpcBooks(JSON.parse(cached)), source: 'local' };
  } catch (err) {
    console.error('LocalStorage read error:', err);
  }
  return { books: [], source: 'local' };
}

/** Save the complete library to Supabase safely. */
export async function syncBooksToSupabase(
  userId: string,
  books: Book[]
): Promise<{ success: boolean; error?: string; source?: 'table' | 'metadata' }> {
  const cleanBooks: Book[] = filterOutNpcBooks(books).map((b) => ({
    ...b,
    id: ensureUUID(b.id),
    user_id: userId,
    updated_at: new Date().toISOString(),
  }));

  try {
    localStorage.setItem(`${LOCAL_STORAGE_BOOKS_KEY}_${userId}`, JSON.stringify(cleanBooks));
  } catch {}

  const payload = cleanBooks.map((b) => ({
    id: b.id,
    user_id: userId,
    title: b.title,
    author: b.author || '',
    notes: b.notes || '',
    isbn: b.isbn || '',
    created_at: b.created_at || new Date().toISOString(),
    updated_at: b.updated_at || new Date().toISOString(),
  }));

  // Prefer the real database. Never delete everything and then insert again:
  // a failed insert used to erase the user's whole library.
  const { error: tableError } = await supabase
    .from('books')
    .upsert(payload, { onConflict: 'id' });

  if (!tableError) {
    // Remove rows that were deleted in the UI, but only after upsert succeeds.
    const { data: existing, error: existingError } = await supabase
      .from('books')
      .select('id')
      .eq('user_id', userId);

    if (!existingError) {
      const keep = new Set(cleanBooks.map((b) => b.id));
      const obsolete = (existing || []).map((r: any) => String(r.id)).filter((id) => !keep.has(id));
      if (obsolete.length) {
        const { error: deleteError } = await supabase.from('books').delete().in('id', obsolete).eq('user_id', userId);
        if (deleteError) console.warn('Supabase cleanup warning:', deleteError.message);
      }
    }
    return { success: true, source: 'table' };
  }

  console.warn('Supabase table sync error:', tableError.message);

  // Compatibility fallback for old deployments without the table.
  try {
    const { error: metaError } = await supabase.auth.updateUser({
      data: { books: cleanBooks, last_synced_at: new Date().toISOString() },
    });
    if (!metaError) return { success: true, source: 'metadata' };
    return { success: false, error: metaError.message };
  } catch (err: any) {
    return { success: false, error: err?.message || tableError.message };
  }
}

/**
 * Total Reset utility:
 * Completely purges all books, removes NPC books, wipes Supabase storage and local storage
 */
export async function resetAllBooksData(userId?: string): Promise<{ success: boolean }> {
  try {
    localStorage.removeItem('mindbase_guest_books');
    localStorage.removeItem('mindbase_local_books_cache');
    if (userId) {
      localStorage.removeItem(`${LOCAL_STORAGE_BOOKS_KEY}_${userId}`);
    }

    if (userId) {
      // Clear Supabase user_metadata
      await supabase.auth.updateUser({
        data: {
          books: [],
          last_synced_at: new Date().toISOString(),
        },
      });

      // Clear public.books table
      await supabase.from('books').delete().eq('user_id', userId);
    }
    return { success: true };
  } catch (err) {
    console.error('Error during total reset:', err);
    return { success: false };
  }
}

