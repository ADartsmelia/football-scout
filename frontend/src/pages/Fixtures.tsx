import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../lib/api";
import { useState } from "react";
import { Calendar, Clock, MapPin, Filter, Grid, List } from "lucide-react";
import MatchCard from "../components/sports/MatchCard";

export default function Fixtures() {
  const [selectedLeague, setSelectedLeague] =
    useState<string>("premier_league");
  const [daysAhead, setDaysAhead] = useState(7);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const { data: leagues } = useQuery({
    queryKey: ["leagues"],
    queryFn: () => apiClient.getLeagues(),
  });

  const { data: fixtures, isLoading } = useQuery({
    queryKey: ["fixtures", selectedLeague, daysAhead],
    queryFn: () => apiClient.getFixtures(selectedLeague, daysAhead),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-dark-900 via-dark-800 to-dark-900">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Calendar className="h-8 w-8 animate-pulse mx-auto text-primary-600" />
            <p className="mt-2 text-gray-500">Loading fixtures...</p>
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
              Upcoming Fixtures
            </h1>
            <p className="text-gray-400 text-lg">
              View upcoming matches across top football leagues
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="badge-premium">
              <Calendar className="w-4 h-4 mr-2" />
              Live Schedule
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="card-premium">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-100">Filter & Search</h2>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === "grid"
                    ? "bg-primary-500/20 text-primary-400"
                    : "text-gray-400 hover:text-gray-200"
                }`}
              >
                <Grid className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === "list"
                    ? "bg-primary-500/20 text-primary-400"
                    : "text-gray-400 hover:text-gray-200"
                }`}
              >
                <List className="w-5 h-5" />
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
                Days Ahead
              </label>
              <div className="space-y-3">
                <input
                  type="range"
                  min="1"
                  max="30"
                  value={daysAhead}
                  onChange={(e) => setDaysAhead(Number(e.target.value))}
                  className="w-full h-2 bg-dark-700 rounded-lg appearance-none cursor-pointer slider"
                />
                <div className="flex justify-between text-sm text-gray-400">
                  <span>1 day</span>
                  <span className="text-primary-400 font-semibold">
                    {daysAhead} days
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
                <button className="badge-premium text-xs">This Month</button>
              </div>
            </div>
          </div>
        </div>

        {/* Fixtures Display */}
        <div className="space-y-6">
          {Array.isArray(fixtures) && fixtures.length === 0 ? (
            <div className="card-premium text-center py-16">
              <Calendar className="h-16 w-16 text-gray-400 mx-auto mb-6" />
              <h3 className="text-2xl font-medium text-gray-200 mb-4">
                No fixtures found
              </h3>
              <p className="text-gray-400 text-lg mb-6">
                No upcoming matches for the selected league and time period.
              </p>
              <div className="flex justify-center space-x-4">
                <button
                  onClick={() => setDaysAhead(30)}
                  className="btn-primary"
                >
                  View Next 30 Days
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
                      {leagues?.[selectedLeague]?.name || "League"} Fixtures
                    </h3>
                    <p className="text-gray-400">
                      {Array.isArray(fixtures) ? fixtures.length : 0} matches
                      found
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-gray-400">
                      Next {daysAhead} days
                    </div>
                    <div className="text-sm text-gray-300">
                      {leagues?.[selectedLeague]?.country || ""}
                    </div>
                  </div>
                </div>
              </div>

              {/* Fixtures Grid/List */}
              {viewMode === "grid" ? (
                <div className="grid-premium-2">
                  {Array.isArray(fixtures) &&
                    fixtures.map((fixture, index) => (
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
                <div className="space-y-4">
                  {Array.isArray(fixtures) &&
                    fixtures.map((fixture, index) => (
                      <div
                        key={fixture.id}
                        className="card-premium animate-slide-up"
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-4 mb-3">
                              <span className="badge-premium text-sm">
                                {fixture.matchday}
                              </span>
                              <span className="text-sm text-gray-400">
                                {fixture.season}
                              </span>
                              <span className="badge-victory text-xs">
                                {fixture.status}
                              </span>
                            </div>
                            <div className="flex items-center space-x-6">
                              <div className="text-xl font-semibold text-gray-100">
                                {fixture.home_team}
                              </div>
                              <div className="text-gray-400 text-lg">vs</div>
                              <div className="text-xl font-semibold text-gray-100">
                                {fixture.away_team}
                              </div>
                            </div>
                            <div className="flex items-center space-x-6 mt-3 text-sm text-gray-400">
                              <span className="flex items-center">
                                <Calendar className="h-4 w-4 mr-2" />
                                {new Date(fixture.date).toLocaleDateString()}
                              </span>
                              <span className="flex items-center">
                                <Clock className="h-4 w-4 mr-2" />
                                {fixture.time}
                              </span>
                              <span className="flex items-center">
                                <MapPin className="h-4 w-4 mr-2" />
                                {fixture.venue}
                              </span>
                            </div>
                          </div>
                          <div className="text-right ml-6">
                            <div className="text-sm text-gray-400">
                              {fixture.country}
                            </div>
                            <div className="text-sm font-medium text-gray-200">
                              {fixture.league}
                            </div>
                            <div className="mt-2">
                              <button className="btn-primary text-sm px-4 py-2">
                                View Details
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
