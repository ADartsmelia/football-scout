import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../lib/api";
import { useState } from "react";
import { ExternalLink, RefreshCw, Calendar, Newspaper } from "lucide-react";

export default function Articles() {
  const [selectedSource, setSelectedSource] = useState<string>("All");
  const [maxArticles, setMaxArticles] = useState(20);

  const {
    data: articles,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["articles", "football"],
    queryFn: () => apiClient.getArticlesByCategory("football", 7, 100),
  });

  const { data: scraperStatus } = useQuery({
    queryKey: ["scraper-status"],
    queryFn: () => apiClient.getScraperStatus(),
  });

  const handleTriggerScraper = async () => {
    try {
      await apiClient.triggerScraper("football");
      refetch();
    } catch (error) {
      console.error("Failed to trigger scraper:", error);
    }
  };

  const filteredArticles =
    articles?.articles
      ?.filter(
        (article) =>
          selectedSource === "All" || article.source === selectedSource
      )
      .slice(0, maxArticles) || [];

  const sources = [...new Set(articles?.articles?.map((a) => a.source) || [])];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto text-primary-600" />
          <p className="mt-2 text-gray-500">Loading articles...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">
            Football Articles
          </h1>
          <p className="mt-1 text-sm text-gray-400">
            Latest football news from major sources
          </p>
        </div>
        <div className="flex space-x-3">
          <button onClick={handleTriggerScraper} className="btn-primary">
            <RefreshCw className="h-4 w-4" />
            Trigger Scraper
          </button>
          <button onClick={() => refetch()} className="btn-secondary">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Filter by Source
            </label>
            <select
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
              className="input"
            >
              <option value="All">All Sources</option>
              {sources.map((source) => (
                <option key={source} value={source}>
                  {source}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Max Articles
            </label>
            <input
              type="range"
              min="5"
              max="50"
              value={maxArticles}
              onChange={(e) => setMaxArticles(Number(e.target.value))}
              className="w-full"
            />
            <div className="text-sm text-gray-400 mt-1">
              {maxArticles} articles
            </div>
          </div>
        </div>
      </div>

      {/* Articles List */}
      <div className="space-y-4">
        {filteredArticles.length === 0 ? (
          <div className="card text-center py-12">
            <Newspaper className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-100 mb-2">
              No articles found
            </h3>
            <p className="text-gray-400">
              Try triggering the scraper to fetch new articles.
            </p>
          </div>
        ) : (
          filteredArticles.map((article, index) => (
            <div
              key={index}
              className="card hover:shadow-glow transition-all duration-300"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-medium text-gray-100 mb-2 hover:text-primary-300 transition-colors duration-200">
                    {article.title}
                  </h3>
                  <div className="flex items-center space-x-4 text-sm text-gray-400 mb-3">
                    <span className="flex items-center">
                      <Calendar className="h-4 w-4 mr-1" />
                      {new Date(article.date).toLocaleDateString()}
                    </span>
                    <span>{article.source}</span>
                    <span className="px-2 py-1 bg-primary-500/20 text-primary-300 rounded-full text-xs border border-primary-500/30">
                      {article.category}
                    </span>
                  </div>
                  {article.entities &&
                    Object.keys(article.entities).length > 0 && (
                      <div className="mb-3">
                        <p className="text-sm font-medium text-gray-300 mb-1">
                          Key Entities:
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {Object.entries(article.entities)
                            .slice(0, 5)
                            .map(([type, entities]) =>
                              entities.slice(0, 3).map((entity, i) => (
                                <span
                                  key={`${type}-${i}`}
                                  className="px-2 py-1 bg-dark-700/50 text-gray-300 rounded text-xs border border-dark-600/50"
                                >
                                  {entity}
                                </span>
                              ))
                            )}
                        </div>
                      </div>
                    )}
                </div>
                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary ml-4"
                >
                  <ExternalLink className="h-4 w-4" />
                  Read
                </a>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
