import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../lib/api";
import { useState } from "react";
import {
  Trophy,
  Clock,
  Calendar,
  Filter,
  TrendingUp,
  BarChart3,
} from "lucide-react";
import MatchCard from "../components/sports/MatchCard";
import StatCard from "../components/ui/StatCard";

export default function Results() {
  const [selectedLeague, setSelectedLeague] =
    useState<string>("premier_league");
  const [daysBack, setDaysBack] = useState(7);
  const [sortBy, setSortBy] = useState<"date" | "goals">("date");

  const { data: leagues } = useQuery({
    queryKey: ["leagues"],
    queryFn: () => apiClient.getLeagues(),
  });

  const { data: results, isLoading } = useQuery({
    queryKey: ["results", selectedLeague, daysBack],
    queryFn: () => apiClient.getResults(selectedLeague, daysBack),
  });

  // Calculate statistics
  const totalGoals = Array.isArray(results)
    ? results.reduce(
        (sum, result) => sum + result.home_score + result.away_score,
        0
      )
    : 0;
  const avgGoals =
    Array.isArray(results) && results.length > 0
      ? Math.round((totalGoals / results.length) * 10) / 10
      : 0;
  const highScoringMatches = Array.isArray(results)
    ? results.filter((result) => result.home_score + result.away_score >= 4)
        .length
    : 0;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-dark-900 via-dark-800 to-dark-900">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Trophy className="h-8 w-8 animate-pulse mx-auto text-primary-600" />
            <p className="mt-2 text-gray-500">Loading results...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-dark-900 via-dark-800 to-dark-900">
      <div className="space-y-8 p-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gradient mb-2">
              Match Results
            </h1>
            <p className="text-gray-400 text-lg">
              Recent match results and statistics
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="badge-premium">
              <Trophy className="w-4 h-4 mr-2" />
              Live Results
            </div>
          </div>
        </div>

        {/* Statistics Overview */}
        {Array.isArray(results) && results.length > 0 && (
          <div className="grid-premium-4">
            <StatCard
              title="Total Matches"
              value={results.length}
              subtitle="Completed games"
              icon={<Trophy className="w-6 h-6" />}
              color="info"
            />
            <StatCard
              title="Total Goals"
              value={totalGoals}
              subtitle={`${avgGoals} per match`}
              icon={<BarChart3 className="w-6 h-6" />}
              color="success"
            />
            <StatCard
              title="High Scoring"
              value={highScoringMatches}
              subtitle="4+ goals matches"
              icon={<TrendingUp className="w-6 h-6" />}
              color="warning"
            />
            <StatCard
              title="Avg Goals"
              value={avgGoals}
              subtitle="Per match"
              icon={<BarChart3 className="w-6 h-6" />}
              color="primary"
            />
          </div>
        )}

        {/* Filters */}
        <div className="card-premium">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-100">Filter & Sort</h2>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setSortBy("date")}
                className={`p-2 rounded-lg transition-colors ${
                  sortBy === "date"
                    ? "bg-primary-500/20 text-primary-400"
                    : "text-gray-400 hover:text-gray-200"
                }`}
              >
                <Calendar className="w-5 h-5" />
              </button>
              <button
                onClick={() => setSortBy("goals")}
                className={`p-2 rounded-lg transition-colors ${
                  sortBy === "goals"
                    ? "bg-primary-500/20 text-primary-400"
                    : "text-gray-400 hover:text-gray-200"
                }`}
              >
                <BarChart3 className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-3">
                Select League
              </label>
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <select
                  value={selectedLeague}
                  onChange={(e) => setSelectedLeague(e.target.value)}
                  className="select pl-10"
                >
                  {leagues &&
                    Object.entries(leagues).map(([key, league]) => (
                      <option key={key} value={key}>
                        {league.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-3">
                Days Back
              </label>
              <div className="space-y-3">
                <input
                  type="range"
                  min="1"
                  max="30"
                  value={daysBack}
                  onChange={(e) => setDaysBack(Number(e.target.value))}
                  className="w-full h-2 bg-dark-700 rounded-lg appearance-none cursor-pointer slider"
                />
                <div className="flex justify-between text-sm text-gray-400">
                  <span>1 day</span>
                  <span className="text-primary-400 font-semibold">
                    {daysBack} days
                  </span>
                  <span>30 days</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-3">
                Quick Filters
              </label>
              <div className="flex flex-wrap gap-2">
                <button className="badge-premium text-xs">Today</button>
                <button className="badge-premium text-xs">This Week</button>
                <button className="badge-premium text-xs">High Goals</button>
              </div>
            </div>
          </div>
        </div>

        {/* Results Display */}
        <div className="space-y-6">
          {Array.isArray(results) && results.length === 0 ? (
            <div className="card-premium text-center py-16">
              <Trophy className="h-16 w-16 text-gray-400 mx-auto mb-6" />
              <h3 className="text-2xl font-medium text-gray-200 mb-4">
                No results found
              </h3>
              <p className="text-gray-400 text-lg mb-6">
                No recent matches for the selected league and time period.
              </p>
              <div className="flex justify-center space-x-4">
                <button onClick={() => setDaysBack(30)} className="btn-primary">
                  View Last 30 Days
                </button>
                <button
                  onClick={() => setSelectedLeague("premier_league")}
                  className="btn-secondary"
                >
                  Switch to Premier League
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Results Summary */}
              <div className="card-premium">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-200">
                      {leagues?.[selectedLeague]?.name || "League"} Results
                    </h3>
                    <p className="text-gray-400">
                      {Array.isArray(results) ? results.length : 0} matches
                      completed
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-gray-400">
                      Last {daysBack} days
                    </div>
                    <div className="text-sm text-gray-300">
                      {leagues?.[selectedLeague]?.country || ""}
                    </div>
                  </div>
                </div>
              </div>

              {/* Results Grid */}
              <div className="grid-premium-2">
                {Array.isArray(results) &&
                  results
                    .sort((a, b) => {
                      if (sortBy === "date") {
                        return (
                          new Date(b.date).getTime() -
                          new Date(a.date).getTime()
                        );
                      } else {
                        const aGoals = a.home_score + a.away_score;
                        const bGoals = b.home_score + b.away_score;
                        return bGoals - aGoals;
                      }
                    })
                    .map((result, index) => (
                      <MatchCard
                        key={result.id}
                        fixture={result}
                        variant="result"
                        className="animate-slide-up"
                        style={{ animationDelay: `${index * 100}ms` }}
                      />
                    ))}
              </div>
            </>
          )}
        </div>

        {/* Recent Highlights */}
        {Array.isArray(results) && results.length > 0 && (
          <div className="card-premium">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-100">
                Match Highlights
              </h2>
              <div className="badge-premium">
                <TrendingUp className="w-4 h-4 mr-2" />
                Top Performances
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Highest Scoring Match */}
              {(() => {
                const highestScoring = results.reduce((max, match) => {
                  const totalGoals = match.home_score + match.away_score;
                  const maxGoals = max.home_score + max.away_score;
                  return totalGoals > maxGoals ? match : max;
                });
                return (
                  <div className="p-6 bg-dark-700/50 rounded-xl border border-dark-600/50">
                    <h3 className="text-lg font-semibold text-gray-200 mb-3">
                      Highest Scoring Match
                    </h3>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-sports-gold mb-2">
                        {highestScoring.home_score + highestScoring.away_score}
                      </div>
                      <div className="text-sm text-gray-300 mb-1">
                        {highestScoring.home_team} {highestScoring.home_score} -{" "}
                        {highestScoring.away_score} {highestScoring.away_team}
                      </div>
                      <div className="text-xs text-gray-400">
                        {new Date(highestScoring.date).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Most Goals by Team */}
              {(() => {
                const teamGoals: { [key: string]: number } = {};
                results.forEach((match) => {
                  teamGoals[match.home_team] =
                    (teamGoals[match.home_team] || 0) + match.home_score;
                  teamGoals[match.away_team] =
                    (teamGoals[match.away_team] || 0) + match.away_score;
                });
                const topScorer = Object.entries(teamGoals).reduce(
                  (max, [team, goals]) =>
                    goals > max.goals ? { team, goals } : max,
                  { team: "", goals: 0 }
                );
                return (
                  <div className="p-6 bg-dark-700/50 rounded-xl border border-dark-600/50">
                    <h3 className="text-lg font-semibold text-gray-200 mb-3">
                      Top Scoring Team
                    </h3>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-sports-victory mb-2">
                        {topScorer.goals}
                      </div>
                      <div className="text-sm text-gray-300 mb-1">
                        {topScorer.team}
                      </div>
                      <div className="text-xs text-gray-400">Goals scored</div>
                    </div>
                  </div>
                );
              })()}

              {/* Recent Form */}
              <div className="p-6 bg-dark-700/50 rounded-xl border border-dark-600/50">
                <h3 className="text-lg font-semibold text-gray-200 mb-3">
                  Recent Activity
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Matches played:</span>
                    <span className="text-gray-200">{results.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Total goals:</span>
                    <span className="text-gray-200">{totalGoals}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Avg per match:</span>
                    <span className="text-gray-200">{avgGoals}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">High scoring:</span>
                    <span className="text-gray-200">{highScoringMatches}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
