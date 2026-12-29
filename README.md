# mindbase

Prywatna biblioteka książek z logowaniem i synchronizacją przez Supabase.

## Wymagania

- Node.js 24 lub nowszy
- npm

## Praca lokalna

```sh
npm ci
npm run dev
```

Kontrola typów i build produkcyjny:

```sh
npm run check
```

Podgląd zbudowanej wersji:

```sh
npm run preview
```

Build trafia do `dist/`. Katalog `dist/` oraz `node_modules/` są generowane lokalnie i nie powinny trafiać do repozytorium.

## Supabase

`src/lib/supabase.ts` zawiera URL projektu i klucz `anon`, który jest publicznym kluczem klienta. Nie zastępuj go kluczem `service_role` ani innym sekretem serwerowym. Dostęp do danych musi być ograniczony przez Row Level Security.

`SUPABASE_SETUP.sql` tworzy tabelę `books`, włącza RLS i ogranicza rekordy do zalogowanego właściciela. Uruchom skrypt w SQL Editorze projektu Supabase, jeśli tabela i polityka nie zostały jeszcze utworzone.

Przed publikacją ustaw w Supabase Auth:

- **Site URL** na `https://mindbase.twinelabs.me`,
- dozwolony adres przekierowania na `https://mindbase.twinelabs.me/**`.

## Publikacja: GitHub Pages + Namecheap

Workflow `.github/workflows/deploy-pages.yml` buduje i publikuje stronę po `push` do gałęzi `main` albo ręcznie przez GitHub Actions.

1. Utwórz repozytorium GitHub i wypchnij do gałęzi `main` pliki źródłowe. Nie dodawaj `node_modules/`, `dist/` ani plików `.env`.
2. Workflow włączy GitHub Pages i skonfiguruje źródło **GitHub Actions**. Jeśli GitHub nie pozwoli na automatyczną konfigurację, wybierz tę opcję ręcznie w **Settings → Pages → Build and deployment → Source**.
3. W **Settings → Pages → Custom domain** wpisz `mindbase.twinelabs.me`.
4. W Namecheap, w **Advanced DNS**, dodaj rekord CNAME: host `mindbase`, wartość `bytwine.github.io` (bez nazwy repozytorium).
5. Workflow zapisze `mindbase.twinelabs.me` do `dist/CNAME` i ustawi ścieżkę zasobów dla własnej domeny.
6. Po propagacji DNS włącz **Enforce HTTPS** w ustawieniach GitHub Pages.

Jeśli repozytorium i domena nie są jeszcze podpięte do Git, najpierw utwórz repozytorium i dodaj je jako `origin`. Workflow nie publikuje zmian, dopóki pliki nie zostaną wypchnięte na GitHub.
