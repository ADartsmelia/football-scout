import { useState } from "react";
import {
  Calendar,
  Clock,
  MapPin,
  Trophy,
  Star,
  TrendingUp,
} from "lucide-react";

interface MatchCardProps {
  fixture: {
    id: string;
    home_team: string;
    away_team: string;
    date: string;
    time: string;
    venue: string;
    league: string;
    country: string;
    matchday: string;
    season: string;
    status: string;
    home_score?: number;
    away_score?: number;
    competition_type: string;
  };
  variant?: "fixture" | "result";
  className?: string;
}

export default function MatchCard({
  fixture,
  variant = "fixture",
  className = "",
}: MatchCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  const isResult =
    variant === "result" &&
    fixture.home_score !== undefined &&
    fixture.away_score !== undefined;
  const isLive = fixture.status === "IN_PLAY" || fixture.status === "LIVE";
  const isFinished = fixture.status === "FINISHED";

  const getStatusColor = () => {
    if (isLive) return "text-red-400 bg-red-500/20 border-red-500/30";
    if (isFinished) return "text-green-400 bg-green-500/20 border-green-500/30";
    return "text-blue-400 bg-blue-500/20 border-blue-500/30";
  };

  const getStatusText = () => {
    if (isLive) return "LIVE";
    if (isFinished) return "FT";
    return "UPCOMING";
  };

  return (
    <div
      className={`match-card group ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className={`badge ${getStatusColor()}`}>
            {isLive && (
              <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse mr-2" />
            )}
            {getStatusText()}
          </div>
          <div className="league-badge">
            <Trophy className="w-4 h-4 mr-2" />
            {fixture.league}
          </div>
        </div>
        <div className="text-sm text-gray-400">{fixture.matchday}</div>
      </div>

      {/* Teams and Score */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex-1 text-center">
          <div className="team-name mb-2">{fixture.home_team}</div>
          <div className="text-sm text-gray-400">{fixture.country}</div>
        </div>

        <div className="flex items-center space-x-4 mx-6">
          {isResult ? (
            <div className="score-display">
              <div className="flex items-center space-x-2">
                <span
                  className={`text-3xl font-bold ${
                    fixture.home_score > fixture.away_score
                      ? "text-sports-victory"
                      : fixture.home_score < fixture.away_score
                      ? "text-sports-defeat"
                      : "text-sports-draw"
                  }`}
                >
                  {fixture.home_score}
                </span>
                <span className="text-gray-400 text-xl">-</span>
                <span
                  className={`text-3xl font-bold ${
                    fixture.away_score > fixture.home_score
                      ? "text-sports-victory"
                      : fixture.away_score < fixture.home_score
                      ? "text-sports-defeat"
                      : "text-sports-draw"
                  }`}
                >
                  {fixture.away_score}
                </span>
              </div>
            </div>
          ) : (
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-400 mb-1">VS</div>
              <div className="text-sm text-gray-500">vs</div>
            </div>
          )}
        </div>

        <div className="flex-1 text-center">
          <div className="team-name mb-2">{fixture.away_team}</div>
          <div className="text-sm text-gray-400">{fixture.country}</div>
        </div>
      </div>

      {/* Match Details */}
      <div className="flex items-center justify-between text-sm text-gray-400">
        <div className="flex items-center space-x-4">
          <div className="flex items-center">
            <Calendar className="w-4 h-4 mr-2" />
            {new Date(fixture.date).toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
          </div>
          <div className="flex items-center">
            <Clock className="w-4 h-4 mr-2" />
            {fixture.time}
          </div>
        </div>

        <div className="flex items-center">
          <MapPin className="w-4 h-4 mr-2" />
          <span className="truncate max-w-32">{fixture.venue}</span>
        </div>
      </div>

      {/* Hover Effects */}
      {isHovered && (
        <div className="absolute inset-0 bg-gradient-to-r from-primary-500/5 to-transparent rounded-2xl pointer-events-none" />
      )}

      {/* Result Analysis */}
      {isResult && (
        <div className="mt-4 pt-4 border-t border-dark-700/50">
          <div className="flex items-center justify-center space-x-6">
            <div className="flex items-center text-sm">
              <TrendingUp className="w-4 h-4 mr-2 text-sports-victory" />
              <span className="text-gray-400">Match Analysis</span>
            </div>
            <div className="flex items-center text-sm">
              <Star className="w-4 h-4 mr-2 text-sports-gold" />
              <span className="text-gray-400">Highlights</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
