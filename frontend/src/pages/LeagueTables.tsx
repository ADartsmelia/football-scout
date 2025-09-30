import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../lib/api";
import { useState } from "react";
import { Table, Trophy, Filter, TrendingUp, BarChart3 } from "lucide-react";
import LeagueTable from "../components/sports/LeagueTable";
import StatCard from "../components/ui/StatCard";

export default function LeagueTables() {
  const [selectedLeague, setSelectedLeague] =
    useState<string>("premier_league");
  const [viewMode, setViewMode] = useState<"table" | "stats">("table");

  const { data: leagues } = useQuery({
    queryKey: ["leagues"],
    queryFn: () => apiClient.getLeagues(),
  });

  const { data: leagueTable, isLoading } = useQuery({
    queryKey: ["league-table", selectedLeague],
    queryFn: () => apiClient.getLeagueTable(selectedLeague),
  });

  // Calculate league statistics
  const leagueStats = leagueTable
    ? {
        totalTeams: leagueTable.length,
        totalMatches: leagueTable.reduce((sum, team) => sum + team.played, 0),
        totalGoals: leagueTable.reduce((sum, team) => sum + team.goals_for, 0),
        avgPoints: Math.round(
          leagueTable.reduce((sum, team) => sum + team.points, 0) /
            leagueTable.length
        ),
        leader: leagueTable[0],
        topScorer: leagueTable.reduce((max, team) =>
          team.goals_for > max.goals_for ? team : max
        ),
        bestDefense: leagueTable.reduce((min, team) =>
          team.goals_against < min.goals_against ? team : min
        ),
      }
    : null;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-dark-900 via-dark-800 to-dark-900">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Table className="h-8 w-8 animate-pulse mx-auto text-primary-600" />
            <p className="mt-2 text-gray-500">Loading league table...</p>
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
              League Tables
            </h1>
            <p className="text-gray-400 text-lg">
              Current standings and statistics for top football leagues
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="badge-premium">
              <Trophy className="w-4 h-4 mr-2" />
              Live Standings
            </div>
          </div>
        </div>

        {/* League Statistics */}
        {leagueStats && (
          <div className="grid-premium-4">
            <StatCard
              title="League Leader"
              value={leagueStats.leader.team}
              subtitle={`${leagueStats.leader.points} points`}
              icon={<Trophy className="w-6 h-6" />}
              color="warning"
            />
            <StatCard
              title="Top Scorer"
              value={leagueStats.topScorer.team}
              subtitle={`${leagueStats.topScorer.goals_for} goals`}
              icon={<BarChart3 className="w-6 h-6" />}
              color="success"
            />
            <StatCard
              title="Best Defense"
              value={leagueStats.bestDefense.team}
              subtitle={`${leagueStats.bestDefense.goals_against} conceded`}
              icon={<TrendingUp className="w-6 h-6" />}
              color="info"
            />
            <StatCard
              title="Total Teams"
              value={leagueStats.totalTeams}
              subtitle={`${leagueStats.totalMatches} matches played`}
              icon={<Table className="w-6 h-6" />}
              color="primary"
            />
          </div>
        )}

        {/* League Selector */}
        <div className="card-premium">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-100">Select League</h2>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setViewMode("table")}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === "table"
                    ? "bg-primary-500/20 text-primary-400"
                    : "text-gray-400 hover:text-gray-200"
                }`}
              >
                <Table className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode("stats")}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === "stats"
                    ? "bg-primary-500/20 text-primary-400"
                    : "text-gray-400 hover:text-gray-200"
                }`}
              >
                <BarChart3 className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {leagues &&
              Object.entries(leagues).map(([key, league]) => (
                <button
                  key={key}
                  onClick={() => setSelectedLeague(key)}
                  className={`p-4 rounded-xl border transition-all duration-200 ${
                    selectedLeague === key
                      ? "bg-primary-500/20 border-primary-500/50 text-primary-300"
                      : "bg-dark-700/50 border-dark-600/50 text-gray-300 hover:border-primary-500/30 hover:bg-dark-700/70"
                  }`}
                >
                  <div className="text-center">
                    <div className="text-sm font-semibold mb-1">
                      {league.name}
                    </div>
                    <div className="text-xs text-gray-400">
                      {league.country}
                    </div>
                  </div>
                </button>
              ))}
          </div>
        </div>

        {/* League Table */}
        {leagueTable && leagueTable.length > 0 ? (
          <LeagueTable
            entries={leagueTable}
            leagueName={leagues?.[selectedLeague]?.name || "League"}
            className="animate-fade-in"
          />
        ) : (
          <div className="card-premium text-center py-16">
            <Table className="h-16 w-16 text-gray-400 mx-auto mb-6" />
            <h3 className="text-2xl font-medium text-gray-200 mb-4">
              No league table available
            </h3>
            <p className="text-gray-400 text-lg mb-6">
              League table data is not available for the selected league.
            </p>
            <button
              onClick={() => setSelectedLeague("premier_league")}
              className="btn-primary"
            >
              View Premier League
            </button>
          </div>
        )}

        {/* Additional Statistics */}
        {leagueStats && viewMode === "stats" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Goals Statistics */}
            <div className="card-premium">
              <h3 className="text-xl font-bold text-gray-100 mb-6">
                Goals Statistics
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-4 bg-dark-700/50 rounded-xl">
                  <div>
                    <div className="text-sm text-gray-400">
                      Total Goals Scored
                    </div>
                    <div className="text-2xl font-bold text-sports-victory">
                      {leagueStats.totalGoals}
                    </div>
                  </div>
                  <BarChart3 className="w-8 h-8 text-sports-victory" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-dark-700/50 rounded-xl text-center">
                    <div className="text-sm text-gray-400">Avg Goals/Team</div>
                    <div className="text-xl font-bold text-primary-400">
                      {Math.round(
                        leagueStats.totalGoals / leagueStats.totalTeams
                      )}
                    </div>
                  </div>
                  <div className="p-4 bg-dark-700/50 rounded-xl text-center">
                    <div className="text-sm text-gray-400">Avg Goals/Match</div>
                    <div className="text-xl font-bold text-sports-gold">
                      {Math.round(
                        (leagueStats.totalGoals / leagueStats.totalMatches) * 10
                      ) / 10}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Team Performance */}
            <div className="card-premium">
              <h3 className="text-xl font-bold text-gray-100 mb-6">
                Team Performance
              </h3>
              <div className="space-y-4">
                <div className="p-4 bg-dark-700/50 rounded-xl">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-gray-400">League Leader</span>
                    <Trophy className="w-5 h-5 text-sports-gold" />
                  </div>
                  <div className="text-lg font-semibold text-gray-200">
                    {leagueStats.leader.team}
                  </div>
                  <div className="text-sm text-gray-400">
                    {leagueStats.leader.points} points
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-dark-700/50 rounded-xl">
                    <div className="text-sm text-gray-400">Top Scorer</div>
                    <div className="text-lg font-semibold text-gray-200">
                      {leagueStats.topScorer.team}
                    </div>
                    <div className="text-sm text-sports-victory">
                      {leagueStats.topScorer.goals_for} goals
                    </div>
                  </div>
                  <div className="p-4 bg-dark-700/50 rounded-xl">
                    <div className="text-sm text-gray-400">Best Defense</div>
                    <div className="text-lg font-semibold text-gray-200">
                      {leagueStats.bestDefense.team}
                    </div>
                    <div className="text-sm text-blue-400">
                      {leagueStats.bestDefense.goals_against} conceded
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* League Comparison */}
        {leagues && (
          <div className="card-premium">
            <h3 className="text-xl font-bold text-gray-100 mb-6">
              League Comparison
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Object.entries(leagues)
                .slice(0, 6)
                .map(([key, league]) => (
                  <div
                    key={key}
                    className="p-4 bg-dark-700/50 rounded-xl border border-dark-600/50 hover:border-primary-500/30 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-semibold text-gray-200">
                        {league.name}
                      </h4>
                      <div className="w-3 h-3 bg-primary-500 rounded-full"></div>
                    </div>
                    <div className="text-sm text-gray-400 mb-2">
                      {league.country}
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Status:</span>
                      <span className="text-green-400">Active</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
