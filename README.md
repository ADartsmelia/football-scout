# ⚽ Football News API & React Frontend

A comprehensive football news aggregation platform with AI-powered search capabilities, built with Python FastAPI backend and React/Vite frontend.

## 🏗️ Architecture

### Backend (Python FastAPI)

- **API Service**: Comprehensive REST API with OpenAPI documentation
- **News Scraper**: Web scraping service for football news articles
- **FlashScore Integration**: Football fixtures, results, and league tables
- **ChromaDB**: Vector database for semantic search
- **Ollama**: Local LLM for embeddings and RAG queries

### Frontend (React + Vite)

- **Modern React**: TypeScript, React Query, React Router
- **Tailwind CSS**: Responsive design system
- **Component-based**: Modular, reusable UI components
- **Real-time Updates**: Live data fetching and caching

## 🚀 Quick Start

### Prerequisites

- Docker & Docker Compose
- Node.js 20+ (for frontend development)
- Python 3.11+ (for backend development)

### Backend Setup

1. **Start the backend services:**

```bash
docker compose up -d
```

2. **Install Ollama models:**

```bash
docker exec -it football-api-ollama ollama pull phi3:mini
docker exec -it football-api-ollama ollama pull nomic-embed-text
```

3. **Access API documentation:**

- Swagger UI: http://localhost:8001/docs
- ReDoc: http://localhost:8001/redoc

### Frontend Setup

1. **Install dependencies:**

```bash
cd frontend
npm install
```

2. **Start development server:**

```bash
npm run dev
```

3. **Access the application:**

- Frontend: http://localhost:5173
- API: http://localhost:8001

## 📡 API Endpoints

### Health & Status

- `GET /` - Health check
- `GET /health` - Detailed service status

### Articles

- `GET /articles` - Get recent articles
- `GET /articles/category/{category}` - Get articles by category
- `GET /entities` - Get top entities from articles

### RAG Queries

- `POST /rag` - AI-powered question answering
- `POST /query` - Legacy RAG endpoint

### Football Data

- `GET /leagues` - Available leagues
- `GET /fixtures` - Upcoming fixtures (all leagues)
- `GET /fixtures/{league}` - Fixtures for specific league
- `GET /results` - Recent results (all leagues)
- `GET /results/{league}` - Results for specific league
- `GET /league-table/{league}` - League standings

### Scraper Control

- `POST /scraper/trigger` - Trigger scraping
- `GET /scraper/status` - Scraper status

### Configuration

- `GET /categories` - Available categories
- `GET /config/load` - Load configuration
- `POST /config/save` - Save configuration
- `POST /config/validate` - Validate configuration

## 🎨 Frontend Features

### Pages

- **Dashboard**: Overview with system status and quick actions
- **Articles**: Football news with filtering and search
- **Fixtures**: Upcoming matches with league selection
- **Results**: Recent match results with statistics
- **League Tables**: Current standings with visual indicators
- **Chat**: AI-powered Q&A about football news

### Components

- **Layout**: Responsive sidebar navigation
- **API Client**: Type-safe API integration
- **React Query**: Data fetching and caching
- **Tailwind CSS**: Modern, responsive styling

## 🔧 Configuration

### Backend Configuration (`football_config.yaml`)

```yaml
categories:
  football:
    name: "Football News"
    websites:
      - "https://www.espn.com/soccer"
      - "https://www.bbc.com/sport/football"
      - "https://www.skysports.com/football"
      - "https://www.goal.com"

settings:
  default_category: "football"
  max_articles_per_category: 100
  scrape_interval_hours: 1
  language_filter: "en"
  min_article_length: 100
  max_article_length: 10000
```

### Frontend Configuration

Create `frontend/.env.local`:

```env
VITE_API_URL=http://localhost:8001
```

## 🏃‍♂️ Development

### Backend Development

```bash
# Run API in development mode
cd api
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8001
```

### Frontend Development

```bash
# Run frontend in development mode
cd frontend
npm run dev
```

### Building for Production

```bash
# Build frontend
cd frontend
npm run build

# Build Docker images
docker compose build
```

## 📊 Data Flow

1. **Scraper** → Fetches articles from configured websites
2. **ChromaDB** → Stores articles with vector embeddings
3. **API** → Serves articles and handles RAG queries
4. **Frontend** → Displays data and handles user interactions
5. **Ollama** → Generates embeddings and answers RAG queries

## 🔍 Features

### News Aggregation

- Multi-source football news scraping
- Entity extraction (people, organizations, locations)
- Content filtering and deduplication
- Semantic search capabilities

### Football Data

- Top 6 leagues: Premier League, La Liga, Bundesliga, Serie A, Ligue 1, Champions League
- Fixtures, results, and league tables
- Real-time data updates
- League comparison analytics

### AI-Powered Search

- RAG (Retrieval-Augmented Generation) queries
- Semantic article search
- Context-aware responses
- Source attribution

## 🛠️ Technology Stack

### Backend

- **FastAPI**: Modern Python web framework
- **ChromaDB**: Vector database
- **Ollama**: Local LLM server
- **Trafilatura**: Web content extraction
- **spaCy**: NLP processing
- **BeautifulSoup**: HTML parsing

### Frontend

- **React 18**: UI framework
- **TypeScript**: Type safety
- **Vite**: Build tool
- **React Query**: Data fetching
- **React Router**: Navigation
- **Tailwind CSS**: Styling
- **Lucide React**: Icons

### Infrastructure

- **Docker**: Containerization
- **Docker Compose**: Orchestration
- **ChromaDB**: Vector storage
- **Ollama**: LLM services

## 📈 Performance

- **Caching**: In-memory caching for embeddings and LLM responses
- **Resource Limits**: Docker container resource management
- **Async Processing**: FastAPI async endpoints
- **Query Optimization**: React Query caching and stale-while-revalidate

## 🔒 Security

- **CORS**: Configured for frontend access
- **Input Validation**: Pydantic model validation
- **Error Handling**: Graceful error responses
- **Container Isolation**: Docker-based deployment

## 📝 API Documentation

The API includes comprehensive OpenAPI documentation:

- **Swagger UI**: http://localhost:8001/docs
- **ReDoc**: http://localhost:8001/redoc
- **OpenAPI JSON**: http://localhost:8001/openapi.json

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For issues and questions:

1. Check the API documentation
2. Review the logs: `docker logs football-api-server`
3. Check service status: `docker ps`
4. Verify Ollama models: `docker exec -it football-api-ollama ollama list`

---

**Built with ❤️ for football fans everywhere! ⚽**

