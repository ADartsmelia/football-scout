import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../lib/api";
import { useState } from "react";
import {
  Trophy,
  TrendingUp,
  Calendar,
  Star,
  Target,
  Zap,
  Users,
  Activity,
  BarChart3,
  PieChart,
  RefreshCw,
} from "lucide-react";
import StatCard, {
  MatchStatCard,
  GoalsStatCard,
  PointsStatCard,
} from "../components/ui/StatCard";
import MatchCard from "../components/sports/MatchCard";
import LeagueTable from "../components/sports/LeagueTable";

export default function Dashboard() {
  const [selectedLeague, setSelectedLeague] = useState("premier_league");
  const [timeRange, setTimeRange] = useState(7);

  // Data fetching
  const { data: leagues } = useQuery({
    queryKey: ["leagues"],
    queryFn: () => apiClient.getLeagues(),
  });

  const { data: fixtures, isLoading: fixturesLoading } = useQuery({
    queryKey: ["fixtures", selectedLeague, timeRange],
    queryFn: () => apiClient.getFixtures(selectedLeague, timeRange),
  });

  const { data: results, isLoading: resultsLoading } = useQuery({
    queryKey: ["results", selectedLeague, timeRange],
    queryFn: () => apiClient.getResults(selectedLeague, timeRange),
  });

  const { data: leagueTable, isLoading: tableLoading } = useQuery({
    queryKey: ["league-table", selectedLeague],
    queryFn: () => apiClient.getLeagueTable(selectedLeague),
  });

  const { data: articles } = useQuery({
    queryKey: ["articles", "football"],
    queryFn: () => apiClient.getArticlesByCategory("football", 7, 10),
  });

  // Calculate statistics
  const totalFixtures = Array.isArray(fixtures) ? fixtures.length : 0;
  const totalResults = Array.isArray(results) ? results.length : 0;
  const totalArticles = articles?.articles?.length || 0;

  // Calculate league stats
  const leagueStats = leagueTable
    ? {
        totalTeams: leagueTable.length,
        totalMatches: leagueTable.reduce((sum, team) => sum + team.played, 0),
        totalGoals: leagueTable.reduce((sum, team) => sum + team.goals_for, 0),
        avgPoints: Math.round(
          leagueTable.reduce((sum, team) => sum + team.points, 0) /
            leagueTable.length
        ),
      }
    : null;

  const isLoading = fixturesLoading || resultsLoading || tableLoading;

  return (
    <div className="min-h-screen bg-gradient-to-br from-dark-900 via-dark-800 to-dark-900">
      <div className="space-y-8 p-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gradient mb-2">
              ⚽ Football Scout
            </h1>
            <p className="text-gray-400 text-lg">
              Your premium football analytics dashboard
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="badge-group">
              <div className="badge-premium">
                <Activity className="w-4 h-4" />
                Live Data
              </div>
              <div className="league-badge">
                <Trophy className="w-4 h-4" />
                Premier League
              </div>
            </div>
            <button className="btn-primary">
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>
        </div>

        {/* League Selector */}
        <div className="card-premium">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-100">
              League Overview
            </h2>
            <div className="flex items-center space-x-4">
              <select
                value={selectedLeague}
                onChange={(e) => setSelectedLeague(e.target.value)}
                className="select"
              >
                {leagues &&
                  Object.entries(leagues).map(([key, league]) => (
                    <option key={key} value={key}>
                      {league.name}
                    </option>
                  ))}
              </select>
              <div className="flex items-center space-x-2">
                <label className="text-sm text-gray-400">Time Range:</label>
                <input
                  type="range"
                  min="3"
                  max="30"
                  value={timeRange}
                  onChange={(e) => setTimeRange(Number(e.target.value))}
                  className="w-24"
                />
                <span className="text-sm text-gray-300">{timeRange} days</span>
              </div>
            </div>
          </div>

          {/* Statistics Grid */}
          <div className="grid-premium-4 mb-8">
            <StatCard
              title="Upcoming Fixtures"
              value={totalFixtures}
              subtitle="Matches scheduled"
              icon={<Calendar className="w-6 h-6" />}
              color="info"
            />
            <StatCard
              title="Recent Results"
              value={totalResults}
              subtitle="Matches completed"
              icon={<Trophy className="w-6 h-6" />}
              color="success"
            />
            <StatCard
              title="News Articles"
              value={totalArticles}
              subtitle="Latest updates"
              icon={<Star className="w-6 h-6" />}
              color="warning"
            />
            <StatCard
              title="League Teams"
              value={leagueStats?.totalTeams || 0}
              subtitle="Active clubs"
              icon={<Users className="w-6 h-6" />}
              color="primary"
            />
          </div>

          {/* League Statistics */}
          {leagueStats && (
            <div className="grid-premium-3 mb-8">
              <MatchStatCard
                matches={leagueStats.totalMatches}
                wins={Math.round(leagueStats.totalMatches * 0.4)}
                draws={Math.round(leagueStats.totalMatches * 0.2)}
                losses={Math.round(leagueStats.totalMatches * 0.4)}
              />
              <GoalsStatCard
                goalsFor={leagueStats.totalGoals}
                goalsAgainst={Math.round(leagueStats.totalGoals * 0.8)}
              />
              <PointsStatCard
                points={leagueStats.avgPoints}
                maxPoints={leagueStats.totalTeams * 3}
              />
            </div>
          )}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Upcoming Fixtures */}
          <div className="lg:col-span-2">
            <div className="card-premium">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-100">
                  Upcoming Fixtures
                </h2>
                <div className="badge-group">
                  <div className="badge-premium">
                    <Calendar className="w-4 h-4" />
                    Next {timeRange} Days
                  </div>
                  <div className="league-badge">
                    <Trophy className="w-4 h-4" />
                    Premier League
                  </div>
                </div>
              </div>

              {isLoading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-center">
                    <RefreshCw className="h-8 w-8 animate-spin mx-auto text-primary-600 mb-4" />
                    <p className="text-gray-500">Loading fixtures...</p>
                  </div>
                </div>
              ) : Array.isArray(fixtures) && fixtures.length > 0 ? (
                <div className="space-y-4">
                  {fixtures.slice(0, 5).map((fixture, index) => (
                    <MatchCard
                      key={fixture.id}
                      fixture={fixture}
                      variant="fixture"
                      className="animate-slide-up"
                      style={{ animationDelay: `${index * 100}ms` }}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No upcoming fixtures
                  </h3>
                  <p className="text-gray-500">
                    No matches scheduled for the selected league and time
                    period.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Results */}
          <div>
            <div className="card-premium">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-100">
                  Recent Results
                </h2>
                <div className="badge-group-compact">
                  <div className="badge-premium">
                    <Trophy className="w-4 h-4" />
                    Latest
                  </div>
                  <div className="badge-premium">
                    <TrendingUp className="w-4 h-4" />
                    Top Performances
                  </div>
                </div>
              </div>

              {isLoading ? (
                <div className="flex items-center justify-center h-48">
                  <RefreshCw className="h-6 w-6 animate-spin text-primary-600" />
                </div>
              ) : Array.isArray(results) && results.length > 0 ? (
                <div className="space-y-3">
                  {results.slice(0, 4).map((result, index) => (
                    <div
                      key={result.id}
                      className="p-4 bg-dark-700/50 rounded-xl border border-dark-600/50 hover:border-primary-500/30 transition-all duration-200"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-sm text-gray-400">
                          {new Date(result.date).toLocaleDateString()}
                        </div>
                        <div className="text-xs text-gray-500">
                          {result.matchday}
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="text-sm font-medium text-gray-200 truncate max-w-20">
                          {result.home_team}
                        </div>
                        <div className="flex items-center space-x-2 mx-3">
                          <span className="text-lg font-bold text-gray-100">
                            {result.home_score}
                          </span>
                          <span className="text-gray-400">-</span>
                          <span className="text-lg font-bold text-gray-100">
                            {result.away_score}
                          </span>
                        </div>
                        <div className="text-sm font-medium text-gray-200 truncate max-w-20">
                          {result.away_team}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Trophy className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-500 text-sm">No recent results</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* League Table */}
        {leagueTable && leagueTable.length > 0 && (
          <div className="w-full -mx-6 px-6">
            <LeagueTable
              entries={leagueTable}
              leagueName={leagues?.[selectedLeague]?.name || "League"}
              className="animate-fade-in"
            />
          </div>
        )}

        {/* Latest News */}
        {articles?.articles && articles.articles.length > 0 && (
          <div className="card-premium">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-100">Latest News</h2>
              <div className="badge-group">
                <div className="badge-premium">
                  <Star className="w-4 h-4" />
                  Football Updates
                </div>
                <div className="league-badge">
                  <Trophy className="w-4 h-4" />
                  Live Standings
                </div>
              </div>
            </div>

            <div className="grid-premium-2">
              {articles.articles.slice(0, 4).map((article, index) => (
                <div
                  key={index}
                  className="p-6 bg-dark-700/50 rounded-xl border border-dark-600/50 hover:border-primary-500/30 transition-all duration-200 group"
                >
                  <h3 className="text-lg font-semibold text-gray-100 mb-3 group-hover:text-primary-300 transition-colors line-clamp-2">
                    {article.title}
                  </h3>
                  <div className="flex items-center justify-between text-sm text-gray-400 mb-3">
                    <span>{article.source}</span>
                    <span>{new Date(article.date).toLocaleDateString()}</span>
                  </div>
                  {article.entities &&
                    Object.keys(article.entities).length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-3">
                        {Object.entries(article.entities)
                          .slice(0, 3)
                          .map(([type, entities]) =>
                            entities.slice(0, 2).map((entity, i) => (
                              <span
                                key={`${type}-${i}`}
                                className="px-2 py-1 bg-primary-500/20 text-primary-300 rounded text-xs"
                              >
                                {entity}
                              </span>
                            ))
                          )}
                      </div>
                    )}
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-400 hover:text-primary-300 text-sm font-medium transition-colors"
                  >
                    Read more →
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
