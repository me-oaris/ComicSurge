# ComicSurge Documentation

## Important Files and Their Purposes

### Frontend Files

#### `comicsurge-frontend/src/app/page.tsx`
The main page component of the application. It handles the user interface for searching manga, displaying results, and showing manga details. It includes functionality for:
- Searching manga by title
- Finding similar manga based on a title
- Displaying manga details in a modal
- Toggling adult content visibility

#### `comicsurge-frontend/src/utils/mangaSearch.ts`
Provides the manga search functionality used throughout the application. It includes:
- A `MangaSearchWorker` class that handles searching manga titles
- The `useMangaSearch` React hook for integrating search functionality into components
- Caching mechanisms to improve performance
- Text normalization for better search results

#### `comicsurge-frontend/src/components/MangaAutocomplete.tsx`
A reusable component for manga search with autocomplete functionality. It displays suggestions as the user types and allows selecting from the suggestions.

#### `comicsurge-frontend/src/components/ErrorBoundary.tsx`
A React error boundary component that catches JavaScript errors in child components and displays a fallback UI instead of crashing the application.

### Backend Files

#### `comicsurge-backend/server.py`
The main FastAPI server implementation. It provides endpoints for:
- `/recommend`: Get manga recommendations based on a query
- `/similar`: Find manga similar to a specific title
- `/feedback`: Record user feedback on recommendations

It uses a pre-built FAISS index for efficient semantic search and a sentence transformer model for computing text similarity.

#### `comicsurge-backend/scraper.py`
A script for scraping manga data from AniList GraphQL API. It fetches manga information including titles, descriptions, cover images, and metadata.

#### `comicsurge-backend/index_builder.py`
A script for building the FAISS search index from manga descriptions. It encodes the descriptions using a sentence transformer model and creates a similarity search index.

### `comicsurge-frontend/src/config/env.ts`
This file exports a `config` object that contains environment-specific variables for the frontend application. It reads from `process.env` to get the values, allowing you to configure the application for different environments (development, production, etc.) without changing the code.

The variables are prefixed with `NEXT_PUBLIC_` to be exposed to the browser in a Next.js application.

### Frontend Data File

#### `comicsurge-frontend/anilist_manga.json` and `comicsurge-frontend/public/anilist_manga.json`

The `anilist_manga.json` file contains all the manga data used by the frontend for its search functionality. For the application to work correctly, this file must be present in two locations:

1.  **`comicsurge-frontend/public/anilist_manga.json`**: The file must be in the `public` directory to be served statically. The frontend fetches this file to power the client-side search.
2.  **`comicsurge-frontend/anilist_manga.json`**: It is recommended to also keep a copy of this file in the root of the frontend directory. This can serve as a source file that can be copied to the `public` directory as part of a build process, or for easier access and management.

### Frontend Environment Variables

To configure the frontend, create a `.env.local` file in the `comicsurge-frontend` directory and add the following variables:

```
NEXT_PUBLIC_API_URL=localhost:3001
NEXT_PUBLIC_API_TIMEOUT=30000
NEXT_PUBLIC_APP_NAME=ComicSurge
NEXT_PUBLIC_APP_URL=https://comicsurge.next.app
NEXT_PUBLIC_ENABLE_ANALYTICS=false
NEXT_PUBLIC_ENABLE_DEBUG=false
NEXT_PUBLIC_GA_ID=
NEXT_PUBLIC_GTM_ID=
```

**Variable Explanations:**

*   `NEXT_PUBLIC_API_URL`: The URL of the backend API.
*   `NEXT_PUBLIC_API_TIMEOUT`: The timeout for API requests in milliseconds.
*   `NEXT_PUBLIC_APP_NAME`: The name of the application.
*   `NEXT_PUBLIC_APP_URL`: The URL of the application.
*   `NEXT_PUBLIC_ENABLE_ANALYTICS`: Set to `true` to enable analytics.
*   `NEXT_PUBLIC_ENABLE_DEBUG`: Set to `true` to enable debug mode.
*   `NEXT_PUBLIC_GA_ID`: Your Google Analytics ID.
*   `NEXT_PUBLIC_GTM_ID`: Your Google Tag Manager ID.

### Backend Environment Variables

The backend server requires the following environment variables to be set:

*   `INDEX_URL`: The URL to the FAISS index file (`manga_index.faiss`).
*   `DATA_URL`: The URL to the manga data file (`anilist_manga.json`).

These variables are used to download the necessary files if they are not already present in the `comicsurge-backend` directory. You can set them in your environment or create a `.env` file in the `comicsurge-backend` directory and use a library like `python-dotenv` to load them.

**Example `.env` file for the backend:**

```
INDEX_URL=https://example.com/manga_index.faiss
DATA_URL=https://example.com/anilist_manga.json
```

## Usage Instructions

### Searching for Manga

1. Enter a manga title or keywords in the search box
2. Select a manga from the autocomplete suggestions or press Enter to search
3. Browse through the search results
4. Click on a manga card to view more details

### Finding Similar Manga

1. Enter a manga title in the "Find Similar" search box
2. Select a manga from the autocomplete suggestions
3. Browse through the similar manga results
4. Click on a manga card to view more details

### Viewing Manga Details

1. Click on a manga card in the search results
2. A modal will appear with detailed information about the manga
3. Click outside the modal or press Escape to close it

## Development Guidelines

### Adding New Features

1. **Frontend**: Add new components in the `src/components` directory and update the main page as needed
2. **Backend**: Add new endpoints in `server.py` following the existing pattern

### Updating the Manga Database

1. Run the scraper script to fetch updated manga data:
   ```
   python scraper.py
   ```

2. Rebuild the search index:
   ```
   python index_builder.py
   ```

### Deployment

#### Frontend Deployment

1. Build the frontend for production:
   ```
   cd comicsurge-frontend
   npm run build
   ```

2. Deploy the built files from the `.next` directory to your hosting provider

#### Backend Deployment

1. Install the required dependencies on your server
2. Copy the backend files to your server
3. Start the server using a production ASGI server like Gunicorn:
   ```
   gunicorn -k uvicorn.workers.UvicornWorker server:app
   ```