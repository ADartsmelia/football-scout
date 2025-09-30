#!/usr/bin/env python3
"""
Local News Scout - Scraper Service
Scrapes local tech and startup news, processes content, and stores in ChromaDB
"""

import os
import time
import hashlib
import logging
import requests
import feedparser
import schedule
import yaml
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from urllib.parse import urljoin, urlparse
import json

import spacy
import trafilatura
from bs4 import BeautifulSoup
from langdetect import detect
from langdetect.lang_detect_exception import LangDetectException
from markdownify import markdownify
import chromadb
from chromadb.config import Settings

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

class NewsScraper:
    def __init__(self, config_path: str = "/app/config.yaml"):
        self.ollama_url = os.getenv('OLLAMA_URL', 'http://localhost:11434')
        self.chroma_url = os.getenv('CHROMA_URL', 'http://localhost:8000')
        
        # Load configuration
        self.config = self.load_config(config_path)
        self.categories = self.config.get('categories', {})
        self.settings = self.config.get('settings', {})
        
        # Initialize spaCy for NER
        try:
            self.nlp = spacy.load("en_core_web_sm")
        except OSError:
            logger.error("spaCy model 'en_core_web_sm' not found. Please install it.")
            raise
    
    def load_config(self, config_path: str) -> Dict[str, Any]:
        """Load configuration from YAML file"""
        try:
            with open(config_path, 'r') as f:
                config = yaml.safe_load(f)
            logger.info(f"Loaded configuration from {config_path}")
            return config
        except FileNotFoundError:
            logger.warning(f"Config file {config_path} not found, using default configuration")
            return self.get_default_config()
        except Exception as e:
            logger.error(f"Error loading config: {e}, using default configuration")
            return self.get_default_config()
    
    def get_default_config(self) -> Dict[str, Any]:
        """Return default configuration if config file is not available"""
        return {
            'categories': {
                'tech': {
                    'name': 'Technology',
                    'description': 'Latest technology news, startups, and innovations',
                    'rss_feeds': [
                        'https://techcrunch.com/feed/',
                        'https://feeds.feedburner.com/oreilly/radar',
                        'https://www.wired.com/feed/rss'
                    ],
                    'websites': [
                        'https://techcrunch.com',
                        'https://www.wired.com',
                        'https://venturebeat.com'
                    ]
                }
            },
            'settings': {
                'default_category': 'tech',
                'max_articles_per_category': 50,
                'scrape_interval_hours': 2,
                'language_filter': 'en',
                'min_article_length': 100,
                'max_article_length': 10000
            }
        }
        
        # Initialize ChromaDB client
        try:
            # Try PersistentClient first (local file-based)
            self.chroma_client = chromadb.PersistentClient(path="/app/data/chroma")
            
            # Create or get collection with Ollama embedding function
            self.collection = self.chroma_client.get_or_create_collection(
                name="news_articles",
                embedding_function=embedding_functions.OllamaEmbeddingFunction(
                    url=self.ollama_url,
                    model_name="nomic-embed-text"
                ),
                metadata={"description": "Local news articles with embeddings"}
            )
            logger.info("ChromaDB connected successfully")
            
        except Exception as e:
            logger.error(f"Failed to connect to ChromaDB: {e}")
            self.chroma_client = None
            self.collection = None
        
        # Initialize processed URLs set
        self.processed_urls = set()
        
        # Get news sources from configuration
        self.news_sources = self.get_news_sources()
        
        # Load processed URLs
        self.load_processed_urls()
    
    def get_news_sources(self) -> List[Dict[str, Any]]:
        """Get news sources from configuration categories"""
        sources = []
        for category_id, category_data in self.categories.items():
            category_name = category_data.get('name', category_id.title())
            
            # Add RSS feeds
            for rss_url in category_data.get('rss_feeds', []):
                sources.append({
                    "name": f"{category_name} RSS",
                    "rss_url": rss_url,
                    "base_url": self.extract_base_url(rss_url),
                    "category": category_id
                })
            
            # Add websites for direct scraping
            for website in category_data.get('websites', []):
                sources.append({
                    "name": f"{category_name} Website",
                    "rss_url": None,
                    "base_url": website,
                    "category": category_id
                })
        
        logger.info(f"Loaded {len(sources)} news sources from {len(self.categories)} categories")
        return sources
    
    def extract_base_url(self, rss_url: str) -> str:
        """Extract base URL from RSS URL"""
        from urllib.parse import urlparse
        parsed = urlparse(rss_url)
        return f"{parsed.scheme}://{parsed.netloc}"

    def load_processed_urls(self):
        """Load previously processed URLs from file"""
        try:
            with open('/app/data/processed_urls.json', 'r') as f:
                data = json.load(f)
                self.processed_urls = set(data.get('urls', []))
                logger.info(f"Loaded {len(self.processed_urls)} processed URLs")
        except FileNotFoundError:
            logger.info("No processed URLs file found, starting fresh")
            self.processed_urls = set()

    def save_processed_urls(self):
        """Save processed URLs to file"""
        try:
            with open('/app/data/processed_urls.json', 'w') as f:
                json.dump({'urls': list(self.processed_urls)}, f)
        except Exception as e:
            logger.error(f"Failed to save processed URLs: {e}")

    def get_article_content(self, url: str) -> Optional[Dict[str, Any]]:
        """Extract article content from URL"""
        try:
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
            
            response = requests.get(url, headers=headers, timeout=30)
            response.raise_for_status()
            
            # Use trafilatura for content extraction
            content = trafilatura.extract(response.text, include_comments=False)
            
            if not content:
                # Fallback to BeautifulSoup
                soup = BeautifulSoup(response.text, 'html.parser')
                
                # Remove script and style elements
                for script in soup(["script", "style"]):
                    script.decompose()
                
                # Try to find main content
                main_content = soup.find('main') or soup.find('article') or soup.find('div', class_='content')
                if main_content:
                    content = main_content.get_text()
                else:
                    content = soup.get_text()
            
            # Clean up content
            content = ' '.join(content.split())
            
            # Detect language
            try:
                language = detect(content[:1000])  # Use first 1000 chars for detection
                if language != 'en':
                    logger.info(f"Skipping non-English article: {url} (detected: {language})")
                    return None
            except LangDetectException:
                logger.warning(f"Could not detect language for: {url}")
                return None
            
            # Extract title
            soup = BeautifulSoup(response.text, 'html.parser')
            title = soup.find('title')
            title = title.get_text().strip() if title else "Untitled"
            
            # Extract date (try multiple methods)
            date = None
            for date_selector in ['time', '.date', '.published', '[datetime]']:
                date_elem = soup.select_one(date_selector)
                if date_elem:
                    date_attr = date_elem.get('datetime') or date_elem.get('content')
                    if date_attr:
                        try:
                            from dateutil import parser
                            date = parser.parse(date_attr).isoformat()
                            break
                        except:
                            continue
            
            if not date:
                date = datetime.now().isoformat()
            
            return {
                'title': title,
                'content': content,
                'url': url,
                'date': date,
                'language': language
            }
            
        except Exception as e:
            logger.error(f"Failed to extract content from {url}: {e}")
            return None

    def extract_entities(self, text: str) -> Dict[str, List[str]]:
        """Extract named entities using spaCy"""
        doc = self.nlp(text)
        
        entities = {
            'ORG': [],
            'PERSON': [],
            'GPE': []  # Geopolitical entities (countries, cities, states)
        }
        
        for ent in doc.ents:
            if ent.label_ in entities:
                entity_text = ent.text.strip()
                if entity_text and entity_text not in entities[ent.label_]:
                    entities[ent.label_].append(entity_text)
        
        return entities

    def chunk_text(self, text: str, chunk_size: int = 800, overlap: int = 120) -> List[str]:
        """Split text into overlapping chunks"""
        if len(text) <= chunk_size:
            return [text]
        
        chunks = []
        start = 0
        
        while start < len(text):
            end = start + chunk_size
            
            # Try to break at sentence boundary
            if end < len(text):
                # Look for sentence endings within the last 100 characters
                for i in range(end, max(start + chunk_size - 100, start), -1):
                    if text[i] in '.!?':
                        end = i + 1
                        break
            
            chunk = text[start:end].strip()
            if chunk:
                chunks.append(chunk)
            
            start = end - overlap
            if start >= len(text):
                break
        
        return chunks

    def get_embedding(self, text: str) -> List[float]:
        """Get embedding from Ollama with reduced timeout"""
        try:
            response = requests.post(
                f"{self.ollama_url}/api/embeddings",
                json={
                    "model": "nomic-embed-text",
                    "prompt": text
                },
                timeout=10  # Further reduced timeout
            )
            response.raise_for_status()
            return response.json()['embedding']
        except Exception as e:
            logger.error(f"Failed to get embedding: {e}")
            return []

    def chunk_text(self, text: str, chunk_size: int = 1000, overlap: int = 200) -> List[str]:
        """Split text into overlapping chunks for better retrieval"""
        if len(text) <= chunk_size:
            return [text]
        
        chunks = []
        start = 0
        
        while start < len(text):
            end = start + chunk_size
            
            # Try to break at sentence boundary
            if end < len(text):
                # Look for sentence endings within the last 100 characters
                for i in range(max(start, end - 100), end):
                    if text[i] in '.!?':
                        end = i + 1
                        break
            
            chunk = text[start:end].strip()
            if chunk:
                chunks.append(chunk)
            
            start = end - overlap
            if start >= len(text):
                break
        
        return chunks

    def process_article(self, article_data: Dict[str, Any]) -> bool:
        """Process a single article and store in ChromaDB with embeddings"""
        try:
            url = article_data['url']
            url_hash = hashlib.sha1(url.encode()).hexdigest()
            
            # Check if already processed
            if url_hash in self.processed_urls:
                return False
            
            # Extract entities
            entities = self.extract_entities(article_data['content'])
            
            # Create article record
            article_record = {
                'url': url,
                'title': article_data['title'],
                'date': article_data['date'],
                'content': article_data['content'],
                'entities': entities,
                'source': self.get_source_name(url),
                'category': article_data.get('category', 'unknown'),
                'url_hash': url_hash,
                'processed_at': datetime.now().isoformat()
            }
            
            # Store in ChromaDB if available
            if self.collection:
                try:
                    # Get embedding for the article content (single embedding for the whole article)
                    embedding = self.get_embedding(article_data['content'])
                    if embedding:
                        # Store only the full article, not chunks, to reduce CPU usage
                        article_id = f"{url_hash}_full"
                        
                                self.collection.add(
                                    ids=[article_id],
                                    embeddings=[embedding],
                                    documents=[article_data['content']],
                                    metadatas=[{
                                        'url': url,
                                        'title': article_data['title'],
                                        'date': article_data['date'],
                                        'source': self.get_source_name(url),
                                        'category': article_data.get('category', 'unknown'),
                                        'entities': json.dumps(entities)
                                    }]
                                )
                        
                        logger.info(f"Stored article in ChromaDB: {article_data['title']}")
                    else:
                        logger.warning(f"Failed to get embedding for article: {article_data['title']}")
                        
                except Exception as e:
                    logger.error(f"Failed to store article in ChromaDB: {e}")
            
            # Also store in JSON file as backup
            articles_file = '/app/data/articles.json'
            try:
                # Load existing articles
                if os.path.exists(articles_file):
                    with open(articles_file, 'r') as f:
                        articles = json.load(f)
                else:
                    articles = []
                
                # Add new article
                articles.append(article_record)
                
                # Save back to file
                with open(articles_file, 'w') as f:
                    json.dump(articles, f, indent=2)
                
                # Mark as processed
                self.processed_urls.add(url_hash)
                logger.info(f"Processed article: {article_data['title']}")
                return True
                
            except Exception as e:
                logger.error(f"Failed to save article to file: {e}")
                return False
            
        except Exception as e:
            logger.error(f"Failed to process article {article_data.get('url', 'unknown')}: {e}")
        
        return False

    def get_source_name(self, url: str) -> str:
        """Get source name from URL"""
        for source in self.news_sources:
            if source['base_url'] in url:
                return source['name']
        return urlparse(url).netloc

    def scrape_rss_feed(self, source: Dict[str, str]) -> List[Dict[str, Any]]:
        """Scrape articles from RSS feed"""
        articles = []
        
        try:
            logger.info(f"Scraping RSS feed: {source['name']}")
            feed = feedparser.parse(source['rss_url'])
            
            for entry in feed.entries[:20]:  # Limit to 20 most recent articles
                try:
                    # Get article URL
                    url = entry.get('link', '')
                    if not url:
                        continue
                    
                    # Extract basic info from RSS
                    title = entry.get('title', '')
                    date = entry.get('published', '')
                    
                    # Get full article content
                    article_data = self.get_article_content(url)
                    if article_data:
                        # Add category information
                        article_data['category'] = source.get('category', 'unknown')
                        articles.append(article_data)
                    
                except Exception as e:
                    logger.error(f"Error processing RSS entry: {e}")
                    continue
                    
        except Exception as e:
            logger.error(f"Failed to scrape RSS feed {source['name']}: {e}")
        
        return articles

    def scrape_all_sources(self):
        """Scrape all configured news sources"""
        logger.info("Starting scraping cycle")
        total_processed = 0
        
        for source in self.news_sources:
            try:
                articles = self.scrape_rss_feed(source)
                
                for article in articles:
                    if self.process_article(article):
                        total_processed += 1
                
                # Small delay between sources
                time.sleep(2)
                
            except Exception as e:
                logger.error(f"Error scraping source {source['name']}: {e}")
                continue
        
        # Save processed URLs
        self.save_processed_urls()
        
        logger.info(f"Scraping cycle completed. Processed {total_processed} new articles")

    def run_scheduler(self):
        """Run the scraper on a schedule"""
        logger.info("Starting scraper scheduler")
        
        # Run immediately on startup
        self.scrape_all_sources()
        
        # Schedule every 2 hours
        schedule.every(2).hours.do(self.scrape_all_sources)
        
        while True:
            schedule.run_pending()
            time.sleep(60)  # Check every minute

def main():
    """Main entry point"""
    logger.info("Starting Local News Scout Scraper")
    
    scraper = NewsScraper()
    scraper.run_scheduler()

if __name__ == "__main__":
    main()
