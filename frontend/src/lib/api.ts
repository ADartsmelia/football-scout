import axios from "axios";

const API_BASE_URL = "http://localhost:8001";

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // Increased from 10000ms to 30000ms (30 seconds)
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor for logging
axiosClient.interceptors.request.use(
  (config) => {
    console.log(
      `Making ${config.method?.toUpperCase()} request to ${config.url}`
    );
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
axiosClient.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    console.error("API Error:", error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// API methods
export const apiClient = {
  // Health check
  async healthCheck() {
    return axiosClient.get("/health");
  },

  // Articles
  async getArticlesByCategory(
    category: string,
    days: number = 7,
    limit: number = 10
  ) {
    return axiosClient.get(
      `/articles/category/${category}?days=${days}&limit=${limit}`
    );
  },

  async getAllArticles(days: number = 7, limit: number = 20) {
    return axiosClient.get(`/articles?days=${days}&limit=${limit}`);
  },

  // RAG Chat
  async ragQuery(query: string, maxResults: number = 5) {
    return axiosClient.post("/rag", {
      query: query,
      max_results: maxResults,
    });
  },

  // Football Data
  async getLeagues() {
    return axiosClient.get("/leagues");
  },

  async getFixtures(leagueKey: string, daysAhead: number = 7) {
    return axiosClient.get(`/fixtures/${leagueKey}?days_ahead=${daysAhead}`);
  },

  async getAllFixtures(daysAhead: number = 7) {
    return axiosClient.get(`/fixtures?days_ahead=${daysAhead}`);
  },

  async getResults(leagueKey: string, daysBack: number = 7) {
    return axiosClient.get(`/results/${leagueKey}?days_back=${daysBack}`);
  },

  async getAllResults(daysBack: number = 7) {
    return axiosClient.get(`/results?days_back=${daysBack}`);
  },

  async getLeagueTable(leagueKey: string) {
    return axiosClient.get(`/league-table/${leagueKey}`);
  },

  // Statistics
  async getStats() {
    return axiosClient.get("/stats");
  },
};

export default apiClient;
