#!/usr/bin/env python3
"""
Link-based News Scraper - Scrapes websites directly without RSS feeds
"""

import os
import json
import hashlib
import logging
import requests
import yaml
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from urllib.parse import urljoin, urlparse
import time
import random

# Web scraping libraries
import trafilatura
from bs4 import BeautifulSoup
from langdetect import detect
from langdetect.lang_detect_exception import LangDetectException

# NLP libraries
import spacy
import chromadb
from chromadb.config import Settings

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class LinkNewsScraper:
    def __init__(self, config_path: str = "/app/config.yaml"):
        self.ollama_url = os.getenv('OLLAMA_URL', 'http://localhost:11434')
        self.chroma_url = os.getenv('CHROMA_URL', 'http://localhost:8000')
        
        # Load configuration
        self.config = self.load_config(config_path)
        self.categories = self.config.get('categories', {})
        self.settings = self.config.get('settings', {})
        
        # Initialize ChromaDB
        self.chroma_client = chromadb.PersistentClient(path="/app/data/chroma")
        self.collection_name = "news_articles"
        
        try:
            self.collection = self.chroma_client.get_collection(self.collection_name)
        except:
            self.collection = self.chroma_client.create_collection(
                name=self.collection_name,
                metadata={"description": "News articles from various sources"}
            )
        
        # Initialize spaCy for NER
        try:
            self.nlp = spacy.load("en_core_web_sm")
        except OSError:
            logger.error("spaCy model not found. Please install en_core_web_sm")
            self.nlp = None
        
        # Track processed URLs
        self.processed_urls = set()
        self.load_processed_urls()
        
        logger.info("Link-based News Scraper initialized successfully")
    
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
    
    def get_news_sources(self) -> List[Dict[str, Any]]:
        """Get news sources from configuration categories"""
        sources = []
        for category_id, category_data in self.categories.items():
            category_name = category_data.get('name', category_id.title())
            
            # Add websites for direct scraping
            for website in category_data.get('websites', []):
                sources.append({
                    "name": f"{category_name} Website",
                    "base_url": website,
                    "category": category_id
                })
        
        logger.info(f"Loaded {len(sources)} news sources from {len(self.categories)} categories")
        return sources
    
    def load_processed_urls(self):
        """Load previously processed URLs from file"""
        try:
            with open('/app/data/processed_urls.json', 'r') as f:
                self.processed_urls = set(json.load(f))
            logger.info(f"Loaded {len(self.processed_urls)} processed URLs")
        except FileNotFoundError:
            logger.info("No processed URLs file found, starting fresh")
        except Exception as e:
            logger.error(f"Error loading processed URLs: {e}")
    
    def save_processed_urls(self):
        """Save processed URLs to file"""
        try:
            os.makedirs('/app/data', exist_ok=True)
            with open('/app/data/processed_urls.json', 'w') as f:
                json.dump(list(self.processed_urls), f)
        except Exception as e:
            logger.error(f"Error saving processed URLs: {e}")
    
    def extract_base_url(self, url: str) -> str:
        """Extract base URL from full URL"""
        parsed = urlparse(url)
        return f"{parsed.scheme}://{parsed.netloc}"
    
    def get_source_name(self, url: str) -> str:
        """Get source name from URL"""
        parsed = urlparse(url)
        return parsed.netloc.replace('www.', '')
    
    def is_english(self, text: str) -> bool:
        """Check if text is in English"""
        try:
            language = detect(text)
            return language == 'en'
        except LangDetectException:
            return False
    
    def extract_entities(self, text: str) -> Dict[str, List[str]]:
        """Extract named entities from text"""
        if not self.nlp:
            return {"PERSON": [], "ORG": [], "GPE": []}
        
        doc = self.nlp(text)
        entities = {"PERSON": [], "ORG": [], "GPE": []}
        
        for ent in doc.ents:
            if ent.label_ in entities:
                entities[ent.label_].append(ent.text)
        
        # Remove duplicates
        for key in entities:
            entities[key] = list(set(entities[key]))
        
        return entities
    
    def scrape_website(self, source: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Scrape a website for articles"""
        base_url = source['base_url']
        category = source['category']
        articles = []
        
        try:
            logger.info(f"Scraping website: {base_url}")
            
            # Get the main page
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
            
            response = requests.get(base_url, headers=headers, timeout=30)
            response.raise_for_status()
            
            # Parse HTML
            soup = BeautifulSoup(response.content, 'html.parser')
            
            # Find article links - common patterns
            article_links = []
            
            # Look for common article link patterns
            for link in soup.find_all('a', href=True):
                href = link.get('href')
                if not href:
                    continue
                
                # Convert relative URLs to absolute
                full_url = urljoin(base_url, href)
                
                # Skip if already processed
                if full_url in self.processed_urls:
                    continue
                
                # Check if this looks like an article link
                if self.is_article_link(full_url, link):
                    article_links.append(full_url)
            
            # Limit number of articles per website
            max_articles = self.settings.get('max_articles_per_category', 50)
            article_links = article_links[:max_articles]
            
            logger.info(f"Found {len(article_links)} potential articles on {base_url}")
            
            # Process each article
            for article_url in article_links:
                try:
                    article_data = self.process_article(article_url, category)
                    if article_data:
                        articles.append(article_data)
                        self.processed_urls.add(article_url)
                    
                    # Small delay to be respectful
                    time.sleep(random.uniform(0.5, 1.5))
                    
                except Exception as e:
                    logger.error(f"Error processing article {article_url}: {e}")
                    continue
            
            # Save processed URLs
            self.save_processed_urls()
            
        except Exception as e:
            logger.error(f"Error scraping website {base_url}: {e}")
        
        return articles
    
    def is_article_link(self, url: str, link_element) -> bool:
        """Determine if a link is likely an article"""
        # Skip certain patterns
        skip_patterns = [
            '/tag/', '/category/', '/author/', '/page/',
            '/search/', '/login/', '/register/', '/contact/',
            '/about/', '/privacy/', '/terms/', '/sitemap',
            '.pdf', '.jpg', '.png', '.gif', '.css', '.js'
        ]
        
        for pattern in skip_patterns:
            if pattern in url.lower():
                return False
        
        # Look for article indicators in the link text or URL
        link_text = link_element.get_text().strip().lower()
        url_lower = url.lower()
        
        # Check for article-like patterns
        article_indicators = [
            'article', 'news', 'story', 'post', 'blog',
            '2024', '2025', 'january', 'february', 'march',
            'april', 'may', 'june', 'july', 'august',
            'september', 'october', 'november', 'december'
        ]
        
        # Check if URL or link text contains article indicators
        for indicator in article_indicators:
            if indicator in url_lower or indicator in link_text:
                return True
        
        # Check if link text is substantial (likely a headline)
        if len(link_text) > 20 and len(link_text) < 200:
            return True
        
        return False
    
    def process_article(self, url: str, category: str) -> Optional[Dict[str, Any]]:
        """Process a single article"""
        try:
            logger.info(f"Processing article: {url}")
            
            # Get article content
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
            
            response = requests.get(url, headers=headers, timeout=30)
            response.raise_for_status()
            
            # Extract content using trafilatura
            content = trafilatura.extract(response.content)
            if not content:
                logger.warning(f"No content extracted from {url}")
                return None
            
            # Check language
            if not self.is_english(content):
                logger.info(f"Skipping non-English article: {url}")
                return None
            
            # Check content length
            min_length = self.settings.get('min_article_length', 100)
            max_length = self.settings.get('max_article_length', 10000)
            
            if len(content) < min_length or len(content) > max_length:
                logger.info(f"Article length not suitable: {len(content)} chars")
                return None
            
            # Extract metadata
            soup = BeautifulSoup(response.content, 'html.parser')
            
            # Try to get title
            title = None
            for selector in ['h1', 'title', '.entry-title', '.post-title', '.article-title']:
                title_elem = soup.select_one(selector)
                if title_elem:
                    title = title_elem.get_text().strip()
                    break
            
            if not title:
                title = "Untitled Article"
            
            # Try to get publication date
            pub_date = None
            for selector in ['time', '.date', '.published', '.post-date', '[datetime]']:
                date_elem = soup.select_one(selector)
                if date_elem:
                    date_text = date_elem.get('datetime') or date_elem.get_text().strip()
                    try:
                        pub_date = datetime.fromisoformat(date_text.replace('Z', '+00:00'))
                    except:
                        try:
                            pub_date = datetime.strptime(date_text, '%Y-%m-%d')
                        except:
                            pass
                    if pub_date:
                        break
            
            if not pub_date:
                pub_date = datetime.now()
            
            # Extract entities
            entities = self.extract_entities(content)
            
            # Create article record
            url_hash = hashlib.md5(url.encode()).hexdigest()
            article_record = {
                'title': title,
                'url': url,
                'content': content,
                'date': pub_date.isoformat(),
                'source': self.get_source_name(url),
                'category': category,
                'url_hash': url_hash,
                'processed_at': datetime.now().isoformat()
            }
            
            # Store in ChromaDB
            self.collection.add(
                documents=[content],
                metadatas=[{
                    'title': title,
                    'url': url,
                    'date': pub_date.isoformat(),
                    'source': self.get_source_name(url),
                    'category': category,
                    'entities': json.dumps(entities)
                }],
                ids=[url_hash]
            )
            
            logger.info(f"Successfully processed article: {title}")
            return article_record
            
        except Exception as e:
            logger.error(f"Error processing article {url}: {e}")
            return None
    
    def run_scraper(self):
        """Run the scraper for all configured sources"""
        logger.info("Starting link-based news scraper...")
        
        sources = self.get_news_sources()
        if not sources:
            logger.warning("No sources configured")
            return
        
        total_articles = 0
        
        for source in sources:
            try:
                articles = self.scrape_website(source)
                total_articles += len(articles)
                logger.info(f"Scraped {len(articles)} articles from {source['base_url']}")
            except Exception as e:
                logger.error(f"Error scraping {source['base_url']}: {e}")
                continue
        
        logger.info(f"Scraping completed. Total articles processed: {total_articles}")

def main():
    """Main function"""
    scraper = LinkNewsScraper()
    scraper.run_scraper()

if __name__ == "__main__":
    main()


