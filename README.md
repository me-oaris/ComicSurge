# ComicSurge

ComicSurge is a manga recommendation application that helps users discover new manga based on their interests. The application uses semantic search and natural language processing to provide accurate recommendations.

## Project Overview

ComicSurge consists of two main components:

1. **Frontend**: A Next.js web application that provides a user interface for searching and discovering manga.
2. **Backend**: A FastAPI server that handles manga recommendations using semantic search.

## Requirements

### Frontend Requirements

- Node.js (v14 or higher)
- npm or yarn

### Backend Requirements

- Python 3.8 or higher
- pip (Python package manager)

## Setup Instructions

### Backend Setup

1. Navigate to the backend directory:
   ```
   cd BackEnd
   ```

2. Install the required Python packages:
   ```
   pip install -r requirements.txt
   ```

3. Start the backend server:
   ```
   uvicorn server:app --reload --host 0.0.0.0 --port 8000
   ```

### Frontend Setup

1. Navigate to the frontend directory:
   ```
   cd FrontEnd
   ```

2. Install the required npm packages:
   ```
   npm install
   ```

3. Start the development server:
   ```
   npm run dev
   ```

4. Open your browser and navigate to `http://localhost:3000`

## Project Structure

### Frontend Structure

- `src/app`: Contains the main application pages
- `src/components`: Reusable UI components
- `src/utils`: Utility functions including manga search functionality
- `src/config`: Configuration files

### Backend Structure

- `server.py`: Main FastAPI server implementation
- `scraper.py`: Script for scraping manga data from AniList
- `index_builder.py`: Script for building the FAISS search index

**Note:** The `manga_index.faiss` and `anilist_manga.json` files are downloaded by the server on startup if they are not already present.

## Features

- **Manga Search**: Search for manga by title or keywords
- **Similar Manga**: Find manga similar to a specific title
- **Recommendations**: Get personalized manga recommendations
- **Autocomplete**: Real-time suggestions as you type

## Technologies Used

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS

### Backend

- FastAPI
- Sentence Transformers
- FAISS (Facebook AI Similarity Search)
- Python

## License

This project is licensed under the MIT License - see the LICENSE file for details.