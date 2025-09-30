import { useState, useEffect } from "react";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Star,
  Trophy,
  Target,
  Zap,
} from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: {
    value: number;
    direction: "up" | "down" | "neutral";
    period: string;
  };
  icon?: React.ReactNode;
  color?: "primary" | "success" | "warning" | "danger" | "info";
  className?: string;
  animated?: boolean;
}

export default function StatCard({
  title,
  value,
  subtitle,
  trend,
  icon,
  color = "primary",
  className = "",
  animated = true,
}: StatCardProps) {
  const [displayValue, setDisplayValue] = useState(animated ? 0 : value);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    const element = document.getElementById(
      `stat-${title.replace(/\s+/g, "-")}`
    );
    if (element) {
      observer.observe(element);
    }

    return () => observer.disconnect();
  }, [title]);

  useEffect(() => {
    if (isVisible && animated && typeof value === "number") {
      const duration = 2000;
      const startTime = Date.now();
      const startValue = 0;
      const endValue = value;

      const animate = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Easing function for smooth animation
        const easeOutQuart = 1 - Math.pow(1 - progress, 4);
        const currentValue =
          startValue + (endValue - startValue) * easeOutQuart;

        setDisplayValue(Math.round(currentValue));

        if (progress < 1) {
          requestAnimationFrame(animate);
        }
      };

      requestAnimationFrame(animate);
    }
  }, [isVisible, animated, value]);

  const getColorClasses = () => {
    switch (color) {
      case "success":
        return {
          bg: "from-green-500/20 to-emerald-500/20",
          border: "border-green-500/30",
          text: "text-green-400",
          icon: "text-green-400",
        };
      case "warning":
        return {
          bg: "from-yellow-500/20 to-amber-500/20",
          border: "border-yellow-500/30",
          text: "text-yellow-400",
          icon: "text-yellow-400",
        };
      case "danger":
        return {
          bg: "from-red-500/20 to-rose-500/20",
          border: "border-red-500/30",
          text: "text-red-400",
          icon: "text-red-400",
        };
      case "info":
        return {
          bg: "from-blue-500/20 to-cyan-500/20",
          border: "border-blue-500/30",
          text: "text-blue-400",
          icon: "text-blue-400",
        };
      default:
        return {
          bg: "from-primary-500/20 to-primary-600/20",
          border: "border-primary-500/30",
          text: "text-primary-400",
          icon: "text-primary-400",
        };
    }
  };

  const getTrendIcon = () => {
    if (!trend) return null;

    switch (trend.direction) {
      case "up":
        return <TrendingUp className="w-4 h-4 text-green-400" />;
      case "down":
        return <TrendingDown className="w-4 h-4 text-red-400" />;
      default:
        return <Minus className="w-4 h-4 text-gray-400" />;
    }
  };

  const getTrendColor = () => {
    if (!trend) return "text-gray-400";

    switch (trend.direction) {
      case "up":
        return "text-green-400";
      case "down":
        return "text-red-400";
      default:
        return "text-gray-400";
    }
  };

  const colorClasses = getColorClasses();

  return (
    <div
      id={`stat-${title.replace(/\s+/g, "-")}`}
      className={`stat-card group hover:shadow-glow transition-all duration-300 ${className}`}
    >
      {/* Background Gradient */}
      <div
        className={`absolute inset-0 bg-gradient-to-br ${colorClasses.bg} rounded-2xl opacity-50 group-hover:opacity-70 transition-opacity duration-300`}
      />

      {/* Content */}
      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div
            className={`p-3 rounded-xl bg-gradient-to-br ${colorClasses.bg} ${colorClasses.border} border backdrop-blur-sm`}
          >
            {icon || <Star className={`w-6 h-6 ${colorClasses.icon}`} />}
          </div>
          {trend && (
            <div
              className={`flex items-center space-x-1 text-sm ${getTrendColor()}`}
            >
              {getTrendIcon()}
              <span className="font-medium">{trend.value}%</span>
            </div>
          )}
        </div>

        {/* Value */}
        <div className="mb-2">
          <div
            className={`stat-value ${colorClasses.text} group-hover:scale-110 transition-transform duration-300`}
          >
            {typeof value === "number" ? displayValue.toLocaleString() : value}
          </div>
          {subtitle && (
            <div className="text-gray-400 text-sm mt-1">{subtitle}</div>
          )}
        </div>

        {/* Title */}
        <div className="stat-label text-gray-300 group-hover:text-gray-200 transition-colors duration-200">
          {title}
        </div>

        {/* Trend Period */}
        {trend && (
          <div className="mt-3 text-xs text-gray-500">vs {trend.period}</div>
        )}
      </div>

      {/* Hover Effect */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
    </div>
  );
}

// Predefined stat card variants
export function MatchStatCard({
  matches,
  wins,
  draws,
  losses,
}: {
  matches: number;
  wins: number;
  draws: number;
  losses: number;
}) {
  return (
    <StatCard
      title="Match Statistics"
      value={matches}
      subtitle={`${wins}W ${draws}D ${losses}L`}
      icon={<Target className="w-6 h-6" />}
      color="info"
    />
  );
}

export function GoalsStatCard({
  goalsFor,
  goalsAgainst,
}: {
  goalsFor: number;
  goalsAgainst: number;
}) {
  const goalDifference = goalsFor - goalsAgainst;
  return (
    <StatCard
      title="Goal Difference"
      value={goalDifference > 0 ? `+${goalDifference}` : goalDifference}
      subtitle={`${goalsFor} for, ${goalsAgainst} against`}
      icon={<Zap className="w-6 h-6" />}
      color={
        goalDifference > 0
          ? "success"
          : goalDifference < 0
          ? "danger"
          : "warning"
      }
    />
  );
}

export function PointsStatCard({
  points,
  maxPoints,
}: {
  points: number;
  maxPoints: number;
}) {
  const percentage = Math.round((points / maxPoints) * 100);
  return (
    <StatCard
      title="Points"
      value={points}
      subtitle={`${percentage}% of maximum`}
      icon={<Trophy className="w-6 h-6" />}
      color="warning"
    />
  );
}

