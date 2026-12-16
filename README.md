# BookRank

A book discovery front end built with React and TypeScript. Browse a catalogue of ranked books from [OpenBookRank](https://openbookrank.com), filter by category, year, page count, rating and awards, and save favorites to a personal list.

There is no backend in this project. Book data comes from the public OpenBookRank API, and login and favorites are handled entirely in the browser.

## Features

- Browse and paginate the full OpenBookRank catalogue (52 books per page)
- Filter by search text (title or author), category, publication year, page count, minimum rating and awards (long category names are truncated, with the full name shown in a tooltip)
- Book cards with cover art, star rating, page count, awards and a link to the BookRank page
- Cover image fallback chain: OpenBookRank, then Open Library by ID, then Open Library by ISBN, then an icon
- Mock login with a 24-hour session
- Per-user favorites, keyed by book slug, that persist across visits (any book can be favorited)
- Light and dark theme toggle
- Friendly 404 page for unknown URLs
- Responsive layout (4, 2 or 1 grid columns) and a collapsible mobile menu

## Tech stack

| Area | Technology |
| --- | --- |
| UI | React 19, TypeScript |
| Components | Material UI 9 (`@mui/material`, `@mui/icons-material`) with Emotion |
| Routing | React Router 8 (`react-router`) |
| State | React Context (auth and favorites) |
| Storage | `sessionStorage` (session), `localStorage` (favorites) |
| Data | OpenBookRank public API and bulk data file |
| Build tooling | Vite 8 with `@vitejs/plugin-react` |
| Testing | Vitest, Testing Library (`react`, `dom`, `jest-dom`, `user-event`), jsdom |

## Setup

### Prerequisites

- Node.js 20.19 or newer (current Vite releases require it; check the Vite docs if install complains)
- npm (or an equivalent package manager)

### Install

```bash
git clone https://github.com/boltfang/project-2
cd books-app
npm install
```

### Configuration

No environment variables or API keys are required. The OpenBookRank URLs are constants at the top of `src/services/OpenBookRank.ts`:

```ts
const OPEN_BOOK_RANK_API_URL = "https://openbookrank.com/api/v1";
const OPEN_BOOK_RANK_BULK_URL = "https://openbookrank.com/open-data/books.ndjson";
```

An internet connection is needed to load the catalogue, categories and covers.

## Running the app

```bash
npm run dev            # start the dev server with hot reload
npm run build          # type-check (tsc) and create a production build in dist/
npm run preview        # serve the production build locally
```

Open the URL printed in the terminal (Vite defaults to `http://localhost:5173`).

### Demo accounts

| Email | Password |
| --- | --- |
| user1@example.com | Password1 |
| user2@example.com | Password2 |
| user3@example.com | Password3 |

These are hardcoded mock users for development only. See [Authentication](#authentication).

## Testing

Tests use Vitest with Testing Library in a jsdom environment, run through the wrapper script `test/run.mjs`.

```bash
npm test               # run the test suite once
npm run test:watch     # re-run tests on file changes
npm run test:coverage  # run tests with a V8 coverage report
npm run test:types     # type-check the test folder (tsc -p test)
```



### Folder structure

```
.
├── package.json                  # Scripts and dependencies
├── test/                         # Test runner (run.mjs), test config and tests
└── src/
    ├── main.tsx                  # Entry point, mounts <App /> into #app
    ├── App.tsx                   # Theme, providers and route table
    ├── style.css                 # Global styles and CSS variables (light/dark)
    ├── auth/
    │   ├── AuthContext.tsx       # AuthProvider: user, loading, error, login/logout
    │   ├── useAuth.ts            # Hook for consuming AuthContext
    │   ├── authService.ts        # Mock login/logout (fake network delay)
    │   ├── sessionStore.ts       # sessionStorage persistence and validation
    │   └── types.ts              # User, Session, LoginCredentials, AuthContextValue
    ├── favorites/
    │   ├── FavoritesContext.tsx  # FavoritesProvider: per-user favorites state
    │   ├── useFavorites.ts       # Hook for consuming FavoritesContext
    │   └── favoritesStore.ts     # localStorage persistence and pure helpers
    ├── services/
    │   └── OpenBookRank.ts       # API client, parsing, caching
    ├── layouts/
    │   └── MainLayout.tsx        # Navbar plus <Outlet />
    ├── pages/
    │   ├── Explore.tsx           # Catalogue browsing, filtering, pagination
    │   ├── Favorites.tsx         # The signed-in user's saved books
    │   ├── Login.tsx             # Login form
    │   └── NotFound.tsx          # 404 page with a link back to Explore
    ├── components/
    │   ├── NavBar.tsx            # Navigation, account controls, theme toggle
    │   ├── FilterSection.tsx     # Filter sidebar
    │   └── BookGrid/
    │       ├── BookGrid.tsx      # Responsive grid of cards
    │       └── BookCard/
    │           ├── BookCard.tsx
    │           └── FavoriteButton/FavoriteButton.tsx
    └── types/
        └── Book.ts               # View model used by the card components
```

### Component and provider tree

```mermaid
flowchart TD
    A[main.tsx] --> B[App]
    B --> C[ThemeProvider + CssBaseline]
    C --> D[AuthProvider]
    D --> E[FavoritesProvider]
    E --> F[BrowserRouter]
    F --> G[MainLayout]
    G --> H[NavBar]
    G --> I["Outlet (route page)"]
    I --> J[Explore]
    I --> K[Favorites]
    I --> L[Login]
    I --> Q[NotFound]
    J --> M[FilterSidebar]
    J --> N[BookGrid]
    K --> N
    N --> O[BookCard]
    O --> P[FavoriteButton]
```

### Routes

| Path | Page | Notes |
| --- | --- | --- |
| `/` and `/explore` | `Explore` | Public |
| `/favorites` | `Favorites` | Shows a "please log in" message when signed out |
| `/login` | `Login` | Redirects to `/explore` after a successful login |
| `*` (anything else) | `NotFound` | Shows "Page not found" with a button back to `/` |

### Data flow

1. **Catalogue.** `Explore` and `Favorites` call `getBookCatalog()`, which downloads the bulk `books.ndjson` file once, parses it line by line and caches the promise for the rest of the session. A failed request clears the cache so Retry works.
2. **Filtering.** `FilterSidebar` emits a `Filters` object. `Explore` applies search, category, year and rating filters to the in-memory catalogue immediately.
3. **Page count and award filters.** These fields are not in the bulk file, so when either is active, `Explore` fetches per-book details for every candidate book (4 at a time, debounced by 350 ms, cancellable). Results are cached per slug. No partial results are shown while loading or after an error.
4. **Display.** Catalogue entries and details are merged into the `Book` view model and passed to `BookGrid` and `BookCard`.
5. **Favorites.** `FavoriteButton` receives the book's `slug` and calls `toggleFavorite` from `FavoritesContext`, which updates state and writes to `localStorage` under the logged-in user's key. There is a single `FavoritesProvider` (in `App.tsx`), so the Explore grid, the Favorites page and every card share the same state. The Favorites page reads `favorites` straight from that context, resolves the slugs against the catalogue, then loads page counts and awards in the background, so un-favoriting a card removes it from the page immediately. Signed-out users who click the star are sent to `/login`.

### Authentication

Authentication is a front-end simulation with no server involved.

- `authService.login()` waits 500 ms (to simulate latency), checks credentials against the hardcoded `MOCK_USERS` array and returns a `Session`. The email is trimmed and case-insensitive. A wrong email or password returns the same generic error message.
- The session (`user`, `sessionId`, `expiresAt`) is stored in `sessionStorage` under `project2.session` and expires after 24 hours. It is also cleared when the browser tab closes.
- On startup, `AuthProvider` restores the session with `loadSession()`, which validates the stored shape at runtime and discards expired or malformed data.
- `login()` does not throw. Failures are exposed through `errorMessage`, and success through `isAuthenticated`.

> Passwords are stored in plain text in client code. This is for demonstration only. Replace `authService.ts` with real API calls before using this in production.

### Favorites storage

Favorites are stored per user in `localStorage` under the key `project2.favorites.v2.<userId>` as a JSON array of normalized book slugs (lowercased, whitespace removed). The store exposes pure helpers (`addSlug`, `removeSlug`, `normalizeSlug`) and tolerates missing or corrupt data by returning an empty list. The Favorites page matches these slugs against the catalogue's `slug` field.

## API documentation

### External: OpenBookRank

All requests are unauthenticated `GET` requests, made directly from the browser.

#### `GET https://openbookrank.com/open-data/books.ndjson`

Bulk catalogue, one JSON object per line. Fields used by this app:

| Field | Type | Description |
| --- | --- | --- |
| `id` | string | Book ID |
| `slug` | string | URL-safe identifier, used as the React key and detail lookup |
| `title` | string | Book title |
| `author` | string | Author name |
| `year` | number? | Publication year |
| `score` | number? | Rating from 0 to 10 |
| `categories` | string[] | Category slugs |
| `url` | string | Link to the book on BookRank |
| `openlibrary` | string? | Open Library ID, used for cover fallback |
| `isbn13` | string? | Preferred ISBN |
| `isbns` | string[]? | Fallback if `isbn13` is missing |

Lines that fail validation throw an error that includes the line number.

#### `GET https://openbookrank.com/api/v1/rankings/index.json`

Returns the category list used by the filter sidebar.

```json
{
  "categories": [
    {
      "category": "fantasy",
      "name": "Fantasy",
      "names": { "en": "Fantasy" },
      "count": 123,
      "url": "https://openbookrank.com/...",
      "api": "https://openbookrank.com/api/v1/..."
    }
  ]
}
```

Values above are illustrative; only the shape is taken from the client code.

#### `GET https://openbookrank.com/api/v1/books/{slug}.json`

Returns details for one book. The app reads:

| Field | Type | Description |
| --- | --- | --- |
| `pages` | number? | Page count |
| `awards` | array | Must be present. `hasAwards` is `awards.length > 0` |

#### Cover images

Tried in this order, falling through on load error:

1. `https://openbookrank.com/covers/{slug}-m.webp`
2. `https://covers.openlibrary.org/b/olid/{openLibraryId}-M.jpg?default=false`
3. `https://covers.openlibrary.org/b/isbn/{isbn}-M.jpg?default=false`

### Internal: `services/OpenBookRank.ts`

| Function | Returns | Description |
| --- | --- | --- |
| `getBookCatalog()` | `Promise<BookCatalogEntry[]>` | Fetches and caches the bulk catalogue |
| `getAllCategories()` | `Promise<Category[]>` | Fetches category list |
| `getBookDetailsForBooks(books, { signal, onProgress })` | `Promise<Map<slug, BookDetails>>` | Fetches details in batches of 4, supports cancellation via `AbortSignal` and progress callbacks |

### Internal: auth

```ts
interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  errorMessage: string | null;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  logout: () => void;
}
```

Use it through `useAuth()`, inside an `AuthProvider`.

### Internal: favorites

```ts
interface FavoritesContextValue {
  favorites: string[];
  isFavorite: (slug: string) => boolean;
  addFavorite: (slug: string) => void;
  removeFavorite: (slug: string) => void;
  toggleFavorite: (slug: string) => void;
}
```

Use it through `useFavorites()`, inside a `FavoritesProvider`. Add and remove do nothing when no user is logged in.

## Known issues

These come from reading the current code and are worth fixing:

1. **Stale favorites from older builds.** Earlier versions saved ISBNs instead of slugs under the same `localStorage` key. Those entries are ignored but never cleaned up. Bump `FAVORITES_KEY_PREFIX` in `favoritesStore.ts` (for example to `v3`) or clear the key in your browser to start fresh.
2. **Leftover and empty files.** `counter.ts`, the empty `BookDetails.ts`, the empty `README.txt` (this `README.md` replaces it) and unused rules in `style.css` (`.hero`, `#next-steps`, `.counter`, etc.) can be deleted.
3. **Theme is not persisted.** The light/dark choice resets on reload.
4. **Slow detail filters.** Page count and award filters fetch one request per candidate book, so broad searches can take a while.

## Contributing

1. Fork the repo and create a feature branch
2. Make your changes and confirm `npm run build` succeeds
3. Open a pull request describing the change

## License

This project is released under the MIT License.

Copyright (c) 2026 Kabir Maharjan, Vincent Dong, Matt Miller, Brice Creager

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the “Software”), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Acknowledgements

Book data and cover images are provided by [OpenBookRank](https://openbookrank.com) and [Open Library](https://openlibrary.org).
