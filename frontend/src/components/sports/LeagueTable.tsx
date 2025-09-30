import { useState } from "react";
import {
  Trophy,
  TrendingUp,
  TrendingDown,
  Minus,
  Star,
  AlertTriangle,
} from "lucide-react";

interface LeagueTableEntry {
  position: number;
  team: string;
  played: int;
  won: int;
  drawn: int;
  lost: int;
  goals_for: int;
  goals_against: int;
  goal_difference: int;
  points: int;
  league: string;
  season: string;
}

interface LeagueTableProps {
  entries: LeagueTableEntry[];
  leagueName: string;
  className?: string;
}

export default function LeagueTable({
  entries,
  leagueName,
  className = "",
}: LeagueTableProps) {
  const [sortBy, setSortBy] = useState<keyof LeagueTableEntry>("position");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const getPositionColor = (position: number) => {
    if (position <= 4)
      return "text-sports-gold bg-sports-gold/10 border-sports-gold/30";
    if (position <= 6) return "text-blue-400 bg-blue-500/10 border-blue-500/30";
    if (position >= entries.length - 3)
      return "text-red-400 bg-red-500/10 border-red-500/30";
    return "text-gray-400 bg-gray-500/10 border-gray-500/30";
  };

  const getPositionIcon = (position: number) => {
    if (position === 1)
      return <Trophy className="w-3 h-3 sm:w-4 sm:h-4 text-sports-gold" />;
    if (position <= 4)
      return <Star className="w-3 h-3 sm:w-4 sm:h-4 text-sports-gold" />;
    if (position >= entries.length - 2)
      return <AlertTriangle className="w-3 h-3 sm:w-4 sm:h-4 text-red-400" />;
    return null;
  };

  const handleSort = (column: keyof LeagueTableEntry) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder("asc");
    }
  };

  const sortedEntries = [...entries].sort((a, b) => {
    const aVal = a[sortBy];
    const bVal = b[sortBy];

    if (typeof aVal === "string" && typeof bVal === "string") {
      return sortOrder === "asc"
        ? aVal.localeCompare(bVal)
        : bVal.localeCompare(aVal);
    }

    return sortOrder === "asc"
      ? (aVal as number) - (bVal as number)
      : (bVal as number) - (aVal as number);
  });

  const getTrendIcon = (position: number, originalPosition: number) => {
    if (position < originalPosition)
      return <TrendingUp className="w-3 h-3 text-green-400" />;
    if (position > originalPosition)
      return <TrendingDown className="w-3 h-3 text-red-400" />;
    return <Minus className="w-3 h-3 text-gray-400" />;
  };

  return (
    <div className={`card-premium ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gradient mb-2">
            {leagueName}
          </h2>
          <p className="text-gray-400 text-sm">Current Season Standings</p>
        </div>
        <div className="flex items-center space-x-2">
          <div className="badge-premium">
            <Trophy className="w-4 h-4 mr-2" />
            League Table
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="table-premium w-full">
        <div className="table-header w-full">
          <div className="flex items-center px-3 sm:px-6 py-4 text-xs sm:text-sm font-semibold text-gray-300 min-h-[60px] w-full max-w-full">
            {/* Position */}
            <div className="w-12 sm:w-16 flex items-center justify-center">
              <button
                onClick={() => handleSort("position")}
                className="flex items-center justify-center hover:text-primary-400 transition-colors gap-1 text-xs sm:text-sm w-full"
              >
                Pos
                {sortBy === "position" && (
                  <span className="text-xs">
                    {sortOrder === "asc" ? "↑" : "↓"}
                  </span>
                )}
              </button>
            </div>
            {/* Team */}
            <div className="flex-1 min-w-0 px-2 flex items-center justify-start">
              <button
                onClick={() => handleSort("team")}
                className="flex items-center justify-center hover:text-primary-400 transition-colors gap-1 text-xs sm:text-sm w-full"
              >
                Team
                {sortBy === "team" && (
                  <span className="text-xs">
                    {sortOrder === "asc" ? "↑" : "↓"}
                  </span>
                )}
              </button>
            </div>
            <div className="w-8 sm:w-12 flex items-center justify-center">
              <button
                onClick={() => handleSort("played")}
                className="flex items-center justify-center hover:text-primary-400 transition-colors gap-1"
              >
                P
                {sortBy === "played" && (
                  <span className="text-xs">
                    {sortOrder === "asc" ? "↑" : "↓"}
                  </span>
                )}
              </button>
            </div>
            <div className="w-8 sm:w-12 flex items-center justify-center">
              <button
                onClick={() => handleSort("won")}
                className="flex items-center justify-center hover:text-primary-400 transition-colors gap-1"
              >
                W
                {sortBy === "won" && (
                  <span className="text-xs">
                    {sortOrder === "asc" ? "↑" : "↓"}
                  </span>
                )}
              </button>
            </div>
            <div className="w-8 sm:w-12 flex items-center justify-center">
              <button
                onClick={() => handleSort("drawn")}
                className="flex items-center justify-center hover:text-primary-400 transition-colors gap-1"
              >
                D
                {sortBy === "drawn" && (
                  <span className="text-xs">
                    {sortOrder === "asc" ? "↑" : "↓"}
                  </span>
                )}
              </button>
            </div>
            <div className="w-8 sm:w-12 flex items-center justify-center">
              <button
                onClick={() => handleSort("lost")}
                className="flex items-center justify-center hover:text-primary-400 transition-colors gap-1"
              >
                L
                {sortBy === "lost" && (
                  <span className="text-xs">
                    {sortOrder === "asc" ? "↑" : "↓"}
                  </span>
                )}
              </button>
            </div>
            <div className="w-8 sm:w-12 flex items-center justify-center">
              <button
                onClick={() => handleSort("goals_for")}
                className="flex items-center justify-center hover:text-primary-400 transition-colors gap-1"
              >
                GF
                {sortBy === "goals_for" && (
                  <span className="text-xs">
                    {sortOrder === "asc" ? "↑" : "↓"}
                  </span>
                )}
              </button>
            </div>
            <div className="w-8 sm:w-12 flex items-center justify-center">
              <button
                onClick={() => handleSort("goals_against")}
                className="flex items-center justify-center hover:text-primary-400 transition-colors gap-1"
              >
                GA
                {sortBy === "goals_against" && (
                  <span className="text-xs">
                    {sortOrder === "asc" ? "↑" : "↓"}
                  </span>
                )}
              </button>
            </div>
            <div className="w-8 sm:w-12 flex items-center justify-center">
              <button
                onClick={() => handleSort("goal_difference")}
                className="flex items-center justify-center hover:text-primary-400 transition-colors gap-1"
              >
                GD
                {sortBy === "goal_difference" && (
                  <span className="text-xs">
                    {sortOrder === "asc" ? "↑" : "↓"}
                  </span>
                )}
              </button>
            </div>
            <div className="w-8 sm:w-12 flex items-center justify-center">
              <button
                onClick={() => handleSort("points")}
                className="flex items-center justify-center hover:text-primary-400 transition-colors gap-1"
              >
                Pts
                {sortBy === "points" && (
                  <span className="text-xs">
                    {sortOrder === "asc" ? "↑" : "↓"}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="divide-y divide-dark-700/30 w-full">
          {sortedEntries.map((entry, index) => (
            <div key={entry.team} className="table-row group w-full">
              <div className="flex items-center px-3 sm:px-6 py-4 text-xs sm:text-sm min-h-[60px] w-full max-w-full">
                {/* Position */}
                <div className="w-12 sm:w-16 flex items-center justify-center">
                  <div
                    className={`badge ${getPositionColor(
                      entry.position
                    )} flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 rounded-full`}
                  >
                    <div className="flex items-center justify-center gap-1">
                      {getPositionIcon(entry.position)}
                      <span className="font-bold text-xs sm:text-sm">
                        {entry.position}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Team */}
                <div className="flex-1 min-w-0 px-2 flex items-center justify-start">
                  <div className="flex items-center space-x-2 sm:space-x-3">
                    <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-full flex items-center justify-center text-white font-bold text-xs">
                      {entry.team.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-gray-100 group-hover:text-primary-300 transition-colors text-xs sm:text-sm truncate">
                        {entry.team}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="w-8 sm:w-12 flex items-center justify-center text-gray-300 text-xs sm:text-sm">
                  {entry.played}
                </div>
                <div className="w-8 sm:w-12 flex items-center justify-center text-gray-300 text-xs sm:text-sm">
                  {entry.won}
                </div>
                <div className="w-8 sm:w-12 flex items-center justify-center text-gray-300 text-xs sm:text-sm">
                  {entry.drawn}
                </div>
                <div className="w-8 sm:w-12 flex items-center justify-center text-gray-300 text-xs sm:text-sm">
                  {entry.lost}
                </div>
                <div className="w-8 sm:w-12 flex items-center justify-center text-gray-300 text-xs sm:text-sm">
                  {entry.goals_for}
                </div>
                <div className="w-8 sm:w-12 flex items-center justify-center text-gray-300 text-xs sm:text-sm">
                  {entry.goals_against}
                </div>
                <div className="w-8 sm:w-12 flex items-center justify-center">
                  <span
                    className={`font-semibold text-xs sm:text-sm ${
                      entry.goal_difference > 0
                        ? "text-green-400"
                        : entry.goal_difference < 0
                        ? "text-red-400"
                        : "text-gray-400"
                    }`}
                  >
                    {entry.goal_difference > 0 ? "+" : ""}
                    {entry.goal_difference}
                  </span>
                </div>
                <div className="w-8 sm:w-12 flex items-center justify-center">
                  <span className="font-bold text-sm sm:text-lg text-primary-400">
                    {entry.points}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-6 flex items-center justify-center space-x-6 text-sm">
        <div className="flex items-center">
          <div className="w-3 h-3 bg-sports-gold rounded-full mr-2" />
          <span className="text-gray-400">Champions League</span>
        </div>
        <div className="flex items-center">
          <div className="w-3 h-3 bg-blue-500 rounded-full mr-2" />
          <span className="text-gray-400">Europa League</span>
        </div>
        <div className="flex items-center">
          <div className="w-3 h-3 bg-red-500 rounded-full mr-2" />
          <span className="text-gray-400">Relegation</span>
        </div>
      </div>
    </div>
  );
}
