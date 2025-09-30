#!/usr/bin/env python3
"""
Local News Scout - API Service
FastAPI service for RAG queries and data access
"""

import os
import json
import logging
import hashlib
import yaml
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from urllib.parse import urlparse

import requests
import chromadb
from chromadb.utils import embedding_functions
from fastapi import FastAPI, HTTPException, status, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from chromadb.config import Settings
from typing import Optional
import time

# Import FlashScore scraper
import sys
sys.path.append('/app/scraper')
from football_data_api import FootballDataAPI

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Pydantic models
class QueryRequest(BaseModel):
    query: str
    max_results: int = 5

class QueryResponse(BaseModel):
    answer: str
    sources: List[Dict[str, Any]]

class EntityResponse(BaseModel):
    entity_type: str
    entity_name: str
    count: int

class ArticleResponse(BaseModel):
    title: str
    url: str
    date: str
    source: str
    category: str = "unknown"
    entities: Dict[str, List[str]]

class FixtureResponse(BaseModel):
    id: str
    league: str
    league_key: str
    country: str
    home_team: str
    away_team: str
    date: str
    time: str
    venue: str
    status: str
    matchday: str
    season: str
    competition_type: str

class ResultResponse(BaseModel):
    id: str
    league: str
    league_key: str
    country: str
    home_team: str
    away_team: str
    home_score: int
    away_score: int
    date: str
    time: str
    venue: str
    status: str
    matchday: str
    season: str
    competition_type: str
    attendance: Optional[int] = None
    referee: Optional[str] = None

class LeagueTableEntry(BaseModel):
    position: int
    team: str
    played: int
    won: int
    drawn: int
    lost: int
    goals_for: int
    goals_against: int
    goal_difference: int
    points: int
    league: str
    season: str

# Initialize FastAPI app
app = FastAPI(
    title="Football News API",
    description="Comprehensive API for football news aggregation, RAG queries, and FlashScore data",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure this properly for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Response Models
class APIResponse(BaseModel):
    success: bool
    message: str
    data: Optional[Dict[str, Any]] = None
    timestamp: str = Field(default_factory=lambda: datetime.now().isoformat())

class ErrorResponse(BaseModel):
    success: bool = False
    error: str
    details: Optional[str] = None
    timestamp: str = Field(default_factory=lambda: datetime.now().isoformat())

class NewsAPI:
    def __init__(self):
        self.ollama_url = os.getenv('OLLAMA_URL', 'http://localhost:11434')
        self.chroma_url = os.getenv('CHROMA_URL', 'http://localhost:8000')
        
        # Initialize caches
        self.embedding_cache = {}
        self.llm_cache = {}
        
        # Initialize Football Data API
        self.football_data_api = FootballDataAPI()
        
        # Initialize ChromaDB client
        try:
            # Try PersistentClient first (local file-based)
            self.chroma_client = chromadb.PersistentClient(path="/app/data/chroma")
            
            # Get existing collection (created by scraper)
            self.collection = self.chroma_client.get_collection(
                name="news_articles"
            )
            logger.info("ChromaDB connected successfully")
            
        except Exception as e:
            logger.error(f"Failed to connect to ChromaDB: {e}")
            self.chroma_client = None
            self.collection = None

    def _check_ollama(self) -> bool:
        """Check if Ollama service is available"""
        try:
            response = requests.get(f"{self.ollama_url}/api/tags", timeout=5)
            return response.status_code == 200
        except:
            return False

    def get_embedding(self, text: str) -> List[float]:
        """Get embedding from Ollama with caching"""
        # Create cache key
        cache_key = hashlib.md5(text.encode()).hexdigest()
        
        # Check cache first
        if cache_key in self.embedding_cache:
            return self.embedding_cache[cache_key]
        
        try:
            response = requests.post(
                f"{self.ollama_url}/api/embeddings",
                json={
                    "model": "nomic-embed-text",
                    "prompt": text
                },
                timeout=30  # Increased timeout
            )
            response.raise_for_status()
            embedding = response.json()['embedding']
            
            # Cache the result
            self.embedding_cache[cache_key] = embedding
            return embedding
        except Exception as e:
            logger.error(f"Failed to get embedding: {e}")
            return []

    def query_llm(self, query: str, context: str) -> str:
        """Query the local LLM with context and caching - simplified for performance"""
        # Create cache key
        cache_key = hashlib.md5(f"{query}:{context}".encode()).hexdigest()
        
        # Check cache first
        if cache_key in self.llm_cache:
            return self.llm_cache[cache_key]
        
        try:
            # Better prompt for more natural responses
            prompt = f"""Based on these news articles, answer this question: {query}

Articles:
{context[:400]}

Please provide a clear, helpful answer based on the information above. If the articles don't contain enough information, say so."""

            response = requests.post(
                f"{self.ollama_url}/api/generate",
                json={
                    "model": "phi3:mini",
                    "prompt": prompt,
                    "stream": False,
                    "options": {
                        "temperature": 0.5,
                        "top_p": 0.9,
                        "max_tokens": 100,  # Reduced for faster response
                        "num_predict": 80   # Reduced for faster response
                    }
                },
                timeout=10  # Reduced timeout
            )
            response.raise_for_status()
            answer = response.json()['response']
            
            # Cache the result
            self.llm_cache[cache_key] = answer
            return answer
        except Exception as e:
            logger.error(f"Failed to query LLM: {e}")
            # Create a better fallback response using the context
            if context:
                # Extract key information from the context
                lines = context.split('\n')
                titles = [line for line in lines if line.startswith('Title:')]
                contents = [line for line in lines if line.startswith('Content:')]
                
                if titles:
                    title = titles[0].replace('Title: ', '')
                    if contents:
                        content_preview = contents[0].replace('Content: ', '')[:200] + "..."
                        return f"Based on the article '{title}', here's what I found: {content_preview}"
                    else:
                        return f"I found an article titled '{title}' that might be relevant to your question about '{query}'."
                else:
                    return f"I found some relevant articles about '{query}', but I'm having trouble generating a detailed answer right now. The articles contain information about this topic, but I'd recommend checking the sources below for more details."
            else:
                return f"I found some relevant articles about '{query}', but I'm having trouble generating a detailed answer right now. The articles contain information about this topic, but I'd recommend checking the sources below for more details."

    def search_articles(self, query: str, max_results: int = 5) -> List[Dict[str, Any]]:
        """Search for relevant articles using vector similarity"""
        if not self.collection:
            return []
        
        try:
            # Get query embedding
            query_embedding = self.get_embedding(query)
            if not query_embedding:
                return []
            
            # Search in ChromaDB
            results = self.collection.query(
                query_embeddings=[query_embedding],
                n_results=max_results,
                include=['documents', 'metadatas', 'distances']
            )
            
            # Format results
            articles = []
            if results['documents'] and results['documents'][0]:
                for i, doc in enumerate(results['documents'][0]):
                    metadata = results['metadatas'][0][i]
                    distance = results['distances'][0][i]
                    
                    # Parse entities from metadata
                    entities = {}
                    if 'entities' in metadata:
                        try:
                            entities = json.loads(metadata['entities'])
                        except:
                            entities = {}
                    
                    articles.append({
                        'content': doc,
                        'title': metadata.get('title', ''),
                        'url': metadata.get('url', ''),
                        'date': metadata.get('date', ''),
                        'source': metadata.get('source', ''),
                        'entities': entities,
                        'similarity': 1 - distance  # Convert distance to similarity
                    })
            
            return articles
            
        except Exception as e:
            logger.error(f"Failed to search articles: {e}")
            return []

    def get_rag_answer(self, query: str, max_results: int = 5) -> Dict[str, Any]:
        """Get RAG answer with sources using ChromaDB"""
        try:
            # Use ChromaDB for vector search if available
            if self.collection:
                # Search in ChromaDB using text query (ChromaDB will handle embedding)
                results = self.collection.query(
                    query_texts=[query],
                    n_results=max_results,
                    include=['documents', 'metadatas', 'distances']
                )
                
                if not results['documents'] or not results['documents'][0]:
                    return {
                        'answer': "I couldn't find any relevant articles to answer your question. The scraper may still be collecting data.",
                        'sources': []
                    }
                
                # Build context from search results
                context_parts = []
                sources = []
                
                for i, doc in enumerate(results['documents'][0]):
                    metadata = results['metadatas'][0][i]
                    distance = results['distances'][0][i]
                    
                    context_parts.append(f"Title: {metadata.get('title', '')}\nContent: {doc}\n")
                    
                    sources.append({
                        'title': metadata.get('title', ''),
                        'url': metadata.get('url', ''),
                        'date': metadata.get('date', ''),
                        'source': metadata.get('source', ''),
                        'similarity': round(1 - distance, 3)
                    })
                
                context = "\n".join(context_parts)
                
                # Get answer from LLM
                answer = self.query_llm(query, context)
                
                return {
                    'answer': answer,
                    'sources': sources
                }
            else:
                # Fallback to JSON file if ChromaDB not available
                articles_data = self.get_articles(days=7, limit=max_results)
                
                if not articles_data:
                    return {
                        'answer': "I couldn't find any recent articles to answer your question. The scraper may still be collecting data.",
                        'sources': []
                    }
                
                # Simple keyword matching
                query_lower = query.lower()
                relevant_articles = []
                
                for article in articles_data:
                    title = article.title.lower()
                    if any(word in title for word in query_lower.split()):
                        relevant_articles.append(article)
                
                if not relevant_articles:
                    relevant_articles = articles_data[:max_results]
                
                # Build context from articles
                context_parts = []
                sources = []
                
                for article in relevant_articles[:max_results]:
                    articles_file = '/app/data/articles.json'
                    article_content = ""
                    if os.path.exists(articles_file):
                        with open(articles_file, 'r') as f:
                            all_articles = json.load(f)
                            for art in all_articles:
                                if art.get('url') == article.url:
                                    article_content = art.get('content', '')
                                    break
                    
                    context_parts.append(f"Title: {article.title}\nContent: {article_content}\n")
                    
                    sources.append({
                        'title': article.title,
                        'url': article.url,
                        'date': article.date,
                        'source': article.source,
                        'similarity': 0.8
                    })
                
                context = "\n".join(context_parts)
                answer = self.query_llm(query, context)
                
                return {
                    'answer': answer,
                    'sources': sources
                }
            
        except Exception as e:
            logger.error(f"RAG answer failed: {e}")
            return {
                'answer': f"Sorry, I encountered an error while processing your question: {str(e)}",
                'sources': []
            }

    def get_entities(self, days: int = 7) -> List[EntityResponse]:
        """Get top entities from recent articles"""
        try:
            # Read articles from JSON file
            articles_file = '/app/data/articles.json'
            if not os.path.exists(articles_file):
                logger.info("Articles file not found")
                return []
            
            with open(articles_file, 'r') as f:
                articles_data = json.load(f)
            
            # Get articles from the last N days
            cutoff_date = (datetime.now() - timedelta(days=days)).isoformat()
            
            entity_counts = {
                'ORG': {},
                'PERSON': {},
                'GPE': {}
            }
            
            for article_data in articles_data:
                article_date = article_data.get('date', '')
                if article_date >= cutoff_date:
                    entities = article_data.get('entities', {})
                    
                    for entity_type, entity_list in entities.items():
                        if entity_type in entity_counts:
                            for entity in entity_list:
                                entity_counts[entity_type][entity] = entity_counts[entity_type].get(entity, 0) + 1
            
            # Format results
            entities = []
            for entity_type, counts in entity_counts.items():
                for entity_name, count in sorted(counts.items(), key=lambda x: x[1], reverse=True)[:10]:
                    entities.append(EntityResponse(
                        entity_type=entity_type,
                        entity_name=entity_name,
                        count=count
                    ))
            
            return entities
            
        except Exception as e:
            logger.error(f"Failed to get entities: {e}")
            return []

    def get_articles(self, days: int = 7, limit: int = 50) -> List[ArticleResponse]:
        """Get recent articles from ChromaDB"""
        try:
            if not self.collection:
                logger.info("ChromaDB collection not available")
                return []
            
            # Get all articles from ChromaDB
            results = self.collection.get(
                include=['metadatas', 'documents']
            )
            
            if not results['metadatas']:
                logger.info("No articles found in ChromaDB")
                return []
            
            logger.info(f"Loaded {len(results['metadatas'])} articles from ChromaDB")
            
            # Filter by date
            cutoff_date = (datetime.now() - timedelta(days=days)).isoformat()
            logger.info(f"Cutoff date: {cutoff_date}")
            
            articles = []
            seen_urls = set()
            
            for metadata in results['metadatas']:
                article_date = metadata.get('date', '')
                url = metadata.get('url', '')
                
                logger.info(f"Checking article: {metadata.get('title', '')} - Date: {article_date}")
                
                if article_date >= cutoff_date and url not in seen_urls:
                    seen_urls.add(url)
                    
                    # Parse entities
                    entities = metadata.get('entities', {})
                    if isinstance(entities, str):
                        try:
                            entities = json.loads(entities)
                        except:
                            entities = {}
                    
                    articles.append(ArticleResponse(
                        title=metadata.get('title', ''),
                        url=url,
                        date=article_date,
                        source=metadata.get('source', ''),
                        category=metadata.get('category', 'unknown'),
                        entities=entities
                    ))
                    
                    if len(articles) >= limit:
                        break
            
            # Sort by date (newest first)
            articles.sort(key=lambda x: x.date, reverse=True)
            
            logger.info(f"Returning {len(articles)} articles")
            return articles
            
        except Exception as e:
            logger.error(f"Failed to get articles: {e}")
            return []

# Initialize API
news_api = NewsAPI()

@app.get("/", response_model=APIResponse)
async def root():
    """Health check endpoint"""
    return APIResponse(
        success=True,
        message="Football News API is running",
        data={"version": "2.0.0", "status": "healthy"}
    )

@app.get("/health", response_model=APIResponse)
async def health_check():
    """Detailed health check"""
    try:
        # Check Ollama connection
        ollama_status = "connected" if news_api._check_ollama() else "disconnected"
        
        # Check ChromaDB connection
        chroma_status = "connected" if news_api.chroma_client else "disconnected"
        
        return APIResponse(
            success=True,
            message="All services operational",
            data={
                "ollama": ollama_status,
                "chromadb": chroma_status,
                "api": "running"
            }
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Service unavailable: {str(e)}"
        )

@app.post("/query", response_model=QueryResponse)
async def query_articles(request: QueryRequest):
    """Query articles using RAG"""
    try:
        result = news_api.get_rag_answer(request.query, request.max_results)
        return QueryResponse(**result)
    except Exception as e:
        logger.error(f"Query failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/entities")
async def get_entities(days: int = 7):
    """Get top entities from recent articles"""
    try:
        entities = news_api.get_entities(days)
        return {"entities": entities}
    except Exception as e:
        logger.error(f"Failed to get entities: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/articles")
async def get_articles(days: int = 7, limit: int = 50):
    """Get recent articles"""
    try:
        articles = news_api.get_articles(days, limit)
        return {"articles": articles}
    except Exception as e:
        logger.error(f"Failed to get articles: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/rag")
async def rag_query(query_data: Dict[str, Any]):
    """RAG query endpoint"""
    try:
        query = query_data.get("query", "")
        max_results = query_data.get("max_results", 5)
        
        if not query:
            raise HTTPException(status_code=400, detail="Query is required")
        
        result = news_api.get_rag_answer(query, max_results)
        return result
        
    except Exception as e:
        logger.error(f"RAG query failed: {e}")
        raise HTTPException(status_code=500, detail="RAG query failed")

@app.post("/ingest")
async def reindex_articles():
    """Trigger reindexing of articles (placeholder for future use)"""
    return {"message": "Reindexing not implemented yet"}

@app.get("/categories")
async def get_categories():
    """Get available categories"""
    try:
        # Load config to get categories
        config_path = "/app/config.yaml"
        try:
            with open(config_path, 'r') as f:
                config = yaml.safe_load(f)
            categories = config.get('categories', {})
        except FileNotFoundError:
            categories = {
                'tech': {
                    'name': 'Technology',
                    'description': 'Latest technology news, startups, and innovations'
                }
            }
        
        return {"categories": categories}
    except Exception as e:
        logger.error(f"Error getting categories: {e}")
        raise HTTPException(status_code=500, detail="Failed to get categories")

@app.get("/articles/category/{category}")
async def get_articles_by_category(category: str, days: int = 7, limit: int = 100):
    """Get articles filtered by category"""
    try:
        articles = news_api.get_articles(days=days, limit=limit)
        
        # Filter by category - articles is a list of ArticleResponse objects
        filtered_articles = [
            article for article in articles 
            if article.category == category
        ]
        
        return {
            "articles": filtered_articles,
            "total": len(filtered_articles),
            "category": category
        }
    except Exception as e:
        logger.error(f"Error getting articles for category {category}: {e}")
        raise HTTPException(status_code=500, detail="Failed to get articles")

@app.post("/config/save")
async def save_configuration(config_data: Dict[str, Any]):
    """Save configuration to file"""
    try:
        config_path = "/app/config.yaml"
        with open(config_path, 'w') as f:
            yaml.dump(config_data, f, default_flow_style=False, indent=2)
        
        logger.info("Configuration saved successfully")
        return {"message": "Configuration saved successfully"}
    except Exception as e:
        logger.error(f"Error saving configuration: {e}")
        raise HTTPException(status_code=500, detail="Failed to save configuration")

@app.get("/config/load")
async def load_configuration():
    """Load current configuration"""
    try:
        config_path = "/app/config.yaml"
        with open(config_path, 'r') as f:
            config = yaml.safe_load(f)
        return {"config": config}
    except FileNotFoundError:
        return {"config": news_api.get_default_config()}
    except Exception as e:
        logger.error(f"Error loading configuration: {e}")
        raise HTTPException(status_code=500, detail="Failed to load configuration")

@app.post("/config/validate")
async def validate_configuration(config_data: Dict[str, Any]):
    """Validate configuration data"""
    try:
        # Basic validation
        if 'categories' not in config_data:
            return {"valid": False, "error": "Missing 'categories' section"}
        
        categories = config_data['categories']
        if not isinstance(categories, dict):
            return {"valid": False, "error": "Categories must be a dictionary"}
        
        for category_id, category_data in categories.items():
            if not isinstance(category_data, dict):
                return {"valid": False, "error": f"Category '{category_id}' must be a dictionary"}
            
            required_fields = ['name', 'rss_feeds', 'websites']
            for field in required_fields:
                if field not in category_data:
                    return {"valid": False, "error": f"Category '{category_id}' missing required field: {field}"}
            
            if not isinstance(category_data['rss_feeds'], list):
                return {"valid": False, "error": f"Category '{category_id}' rss_feeds must be a list"}
            
            if not isinstance(category_data['websites'], list):
                return {"valid": False, "error": f"Category '{category_id}' websites must be a list"}
        
        return {"valid": True, "message": "Configuration is valid"}
    except Exception as e:
        logger.error(f"Error validating configuration: {e}")
        return {"valid": False, "error": f"Validation error: {str(e)}"}

@app.post("/scraper/trigger")
async def trigger_scraper(category: str = None):
    """Manually trigger the scraper for a specific category or all categories"""
    try:
        # This would typically trigger the scraper service
        # For now, we'll return a success message
        # In a real implementation, you'd send a message to the scraper service
        
        if category:
            logger.info(f"Manual scraper trigger requested for category: {category}")
            return {
                "message": f"Scraper triggered for category: {category}",
                "category": category,
                "status": "triggered"
            }
        else:
            logger.info("Manual scraper trigger requested for all categories")
            return {
                "message": "Scraper triggered for all categories",
                "category": "all",
                "status": "triggered"
            }
    except Exception as e:
        logger.error(f"Error triggering scraper: {e}")
        raise HTTPException(status_code=500, detail="Failed to trigger scraper")

@app.get("/scraper/status")
async def get_scraper_status():
    """Get scraper status and last run information"""
    try:
        # Load current configuration to get categories count
        config_response = await load_configuration()
        categories_count = len(config_response.get('config', {}).get('categories', {}))
        
        # This would typically check the scraper service status
        # For now, we'll return basic information
        return {
            "status": "running",
            "last_run": "2024-01-01T00:00:00Z",
            "next_run": "2024-01-01T02:00:00Z",
            "categories_configured": categories_count
        }
    except Exception as e:
        logger.error(f"Error getting scraper status: {e}")
        raise HTTPException(status_code=500, detail="Failed to get scraper status")

# FlashScore endpoints
@app.get("/fixtures/{league_key}")
async def get_fixtures(league_key: str, days_ahead: int = 7):
    """Get upcoming fixtures for a specific league"""
    try:
        fixtures = news_api.football_data_api.get_fixtures(league_key, days_ahead)
        return [FixtureResponse(**fixture) for fixture in fixtures]
    except Exception as e:
        logger.error(f"Error getting fixtures for {league_key}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get fixtures: {e}")

@app.get("/fixtures")
async def get_all_fixtures(days_ahead: int = 7):
    """Get upcoming fixtures for all leagues"""
    try:
        all_fixtures = news_api.football_data_api.get_all_fixtures(days_ahead)
        result = {}
        for league_key, fixtures in all_fixtures.items():
            result[league_key] = [FixtureResponse(**fixture) for fixture in fixtures]
        return result
    except Exception as e:
        logger.error(f"Error getting all fixtures: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get fixtures: {e}")

@app.get("/results/{league_key}")
async def get_results(league_key: str, days_back: int = 7):
    """Get recent results for a specific league"""
    try:
        results = news_api.football_data_api.get_results(league_key, days_back)
        return [ResultResponse(**result) for result in results]
    except Exception as e:
        logger.error(f"Error getting results for {league_key}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get results: {e}")

@app.get("/results")
async def get_all_results(days_back: int = 7):
    """Get recent results for all leagues"""
    try:
        all_results = news_api.football_data_api.get_all_results(days_back)
        result = {}
        for league_key, results in all_results.items():
            result[league_key] = [ResultResponse(**result) for result in results]
        return result
    except Exception as e:
        logger.error(f"Error getting all results: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get results: {e}")

@app.get("/league-table/{league_key}")
async def get_league_table(league_key: str):
    """Get league table for a specific league"""
    try:
        table = news_api.football_data_api.get_league_table(league_key)
        return [LeagueTableEntry(**entry) for entry in table]
    except Exception as e:
        logger.error(f"Error getting league table for {league_key}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get league table: {e}")

@app.get("/leagues")
async def get_available_leagues():
    """Get list of available leagues"""
    try:
        leagues = news_api.football_data_api.leagues
        return {
            league_key: {
                "name": league_info["name"],
                "country": league_info["country"],
                "key": league_key
            }
            for league_key, league_info in leagues.items()
        }
    except Exception as e:
        logger.error(f"Error getting leagues: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get leagues: {e}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
