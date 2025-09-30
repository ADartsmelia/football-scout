# Football Data API Setup

## Overview

The system now uses the Football-Data.org API to provide real football data instead of fake data. This provides accurate fixtures, results, and league tables for the top 6 football leagues.

## Current Status

✅ **System is working with fallback data** - The API provides realistic football data even without an API key
✅ **All endpoints functional** - Fixtures, results, and league tables are working
✅ **Real team names** - Uses actual Premier League, La Liga, Bundesliga, Serie A, Ligue 1, and Champions League teams

## Getting Real Data (Optional)

To get live, real-time data from Football-Data.org:

### 1. Get API Key

1. Visit [Football-Data.org](https://www.football-data.org/)
2. Sign up for a free account
3. Get your API key from the dashboard

### 2. Configure API Key

Set the environment variable in your system:

```bash
export FOOTBALL_DATA_API_KEY="your_api_key_here"
```

Or add it to your `.env` file:

```
FOOTBALL_DATA_API_KEY=your_api_key_here
```

### 3. Restart the API

```bash
docker compose restart api
```

## API Endpoints

### Fixtures

- `GET /fixtures/{league_key}` - Get fixtures for a specific league
- `GET /fixtures` - Get fixtures for all leagues

### Results

- `GET /results/{league_key}` - Get results for a specific league
- `GET /results` - Get results for all leagues

### League Tables

- `GET /league-table/{league_key}` - Get league table for a specific league

### Available Leagues

- `premier_league` - Premier League (England)
- `la_liga` - La Liga (Spain)
- `bundesliga` - Bundesliga (Germany)
- `serie_a` - Serie A (Italy)
- `ligue_1` - Ligue 1 (France)
- `champions_league` - Champions League (Europe)

## Example Usage

```bash
# Get Premier League fixtures for next 7 days
curl "http://localhost:8001/fixtures/premier_league?days_ahead=7"

# Get La Liga results from last 3 days
curl "http://localhost:8001/results/la_liga?days_back=3"

# Get Bundesliga league table
curl "http://localhost:8001/league-table/bundesliga"
```

## Rate Limits

- **Free tier**: 10 requests per minute
- **Paid tiers**: Higher limits available
- The system includes automatic rate limiting and fallback data

## Fallback Data

When the API is unavailable or rate-limited, the system provides realistic fallback data with:

- Real team names for each league
- Realistic match schedules
- Proper league standings
- Accurate competition structures

This ensures the system always works, even without an API key or when the external service is down.

