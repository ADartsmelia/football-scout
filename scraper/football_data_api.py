#!/usr/bin/env python3
"""
Football Data API Integration
Uses Football-Data.org API to get real football fixtures, results, and league tables
"""

import os
import json
import logging
import requests
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
import time

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class FootballDataAPI:
    def __init__(self):
        # Football-Data.org API (free tier: 10 requests per minute)
        self.base_url = "https://api.football-data.org/v4"
        self.api_key = os.getenv("FOOTBALL_DATA_API_KEY", "YOUR_API_KEY_HERE")
        
        self.session = requests.Session()
        self.session.headers.update({
            'X-Auth-Token': self.api_key,
            'User-Agent': 'Football-News-App/1.0'
        })
        
        # League configurations with Football-Data.org competition IDs
        self.leagues = {
            "premier_league": {
                "name": "Premier League",
                "country": "England",
                "competition_id": "PL",
                "season": "2024"
            },
            "la_liga": {
                "name": "La Liga",
                "country": "Spain", 
                "competition_id": "PD",
                "season": "2024"
            },
            "bundesliga": {
                "name": "Bundesliga",
                "country": "Germany",
                "competition_id": "BL1",
                "season": "2024"
            },
            "serie_a": {
                "name": "Serie A",
                "country": "Italy",
                "competition_id": "SA",
                "season": "2024"
            },
            "ligue_1": {
                "name": "Ligue 1",
                "country": "France",
                "competition_id": "FL1",
                "season": "2024"
            },
            "champions_league": {
                "name": "Champions League",
                "country": "Europe",
                "competition_id": "CL",
                "season": "2024"
            }
        }
    
    def get_fixtures(self, league_key: str, days_ahead: int = 7) -> List[Dict[str, Any]]:
        """Get upcoming fixtures for a specific league"""
        try:
            league = self.leagues.get(league_key)
            if not league:
                logger.error(f"Unknown league: {league_key}")
                return self._get_fallback_fixtures(league_key, days_ahead)
            
            logger.info(f"Fetching fixtures for {league['name']}")
            
            # Calculate date range
            date_from = datetime.now().strftime("%Y-%m-%d")
            date_to = (datetime.now() + timedelta(days=days_ahead)).strftime("%Y-%m-%d")
            
            # Make API request
            url = f"{self.base_url}/competitions/{league['competition_id']}/matches"
            params = {
                'dateFrom': date_from,
                'dateTo': date_to,
                'status': 'SCHEDULED'
            }
            
            response = self.session.get(url, params=params, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                fixtures = self._parse_fixtures(data.get('matches', []), league)
                logger.info(f"Retrieved {len(fixtures)} fixtures for {league['name']}")
                return fixtures
            else:
                logger.warning(f"API request failed with status {response.status_code}, using fallback data")
                return self._get_fallback_fixtures(league_key, days_ahead)
                
        except Exception as e:
            logger.error(f"Error fetching fixtures for {league_key}: {e}")
            return self._get_fallback_fixtures(league_key, days_ahead)
    
    def get_results(self, league_key: str, days_back: int = 7) -> List[Dict[str, Any]]:
        """Get recent results for a specific league"""
        try:
            league = self.leagues.get(league_key)
            if not league:
                logger.error(f"Unknown league: {league_key}")
                return self._get_fallback_results(league_key, days_back)
            
            logger.info(f"Fetching results for {league['name']}")
            
            # Calculate date range
            date_from = (datetime.now() - timedelta(days=days_back)).strftime("%Y-%m-%d")
            date_to = datetime.now().strftime("%Y-%m-%d")
            
            # Make API request
            url = f"{self.base_url}/competitions/{league['competition_id']}/matches"
            params = {
                'dateFrom': date_from,
                'dateTo': date_to,
                'status': 'FINISHED'
            }
            
            response = self.session.get(url, params=params, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                results = self._parse_results(data.get('matches', []), league)
                logger.info(f"Retrieved {len(results)} results for {league['name']}")
                return results
            else:
                logger.warning(f"API request failed with status {response.status_code}, using fallback data")
                return self._get_fallback_results(league_key, days_back)
                
        except Exception as e:
            logger.error(f"Error fetching results for {league_key}: {e}")
            return self._get_fallback_results(league_key, days_back)
    
    def get_league_table(self, league_key: str) -> List[Dict[str, Any]]:
        """Get league table for a specific league"""
        try:
            league = self.leagues.get(league_key)
            if not league:
                logger.error(f"Unknown league: {league_key}")
                return self._get_fallback_table(league_key)
            
            logger.info(f"Fetching league table for {league['name']}")
            
            # Make API request
            url = f"{self.base_url}/competitions/{league['competition_id']}/standings"
            
            response = self.session.get(url, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                table = self._parse_league_table(data.get('standings', []), league)
                logger.info(f"Retrieved league table for {league['name']}")
                return table
            else:
                logger.warning(f"API request failed with status {response.status_code}, using fallback data")
                return self._get_fallback_table(league_key)
                
        except Exception as e:
            logger.error(f"Error fetching league table for {league_key}: {e}")
            return self._get_fallback_table(league_key)
    
    def _parse_fixtures(self, matches: List[Dict], league: Dict[str, str]) -> List[Dict[str, Any]]:
        """Parse fixtures from API response"""
        fixtures = []
        
        for match in matches:
            try:
                fixture = {
                    "id": str(match.get('id', '')),
                    "league": league['name'],
                    "league_key": league['name'].lower().replace(' ', '_'),
                    "country": league['country'],
                    "home_team": match.get('homeTeam', {}).get('name', 'Unknown'),
                    "away_team": match.get('awayTeam', {}).get('name', 'Unknown'),
                    "date": match.get('utcDate', '').split('T')[0] if match.get('utcDate') else '',
                    "time": match.get('utcDate', '').split('T')[1][:5] if match.get('utcDate') else '',
                    "venue": match.get('venue', 'Unknown'),
                    "status": match.get('status', 'SCHEDULED'),
                    "matchday": f"Matchday {match.get('matchday', 1)}",
                    "season": league['season'],
                    "competition_type": "league" if league['name'] != "Champions League" else "cup"
                }
                fixtures.append(fixture)
            except Exception as e:
                logger.warning(f"Error parsing fixture: {e}")
                continue
        
        return fixtures
    
    def _parse_results(self, matches: List[Dict], league: Dict[str, str]) -> List[Dict[str, Any]]:
        """Parse results from API response"""
        results = []
        
        for match in matches:
            try:
                score = match.get('score', {})
                full_time = score.get('fullTime', {})
                
                result = {
                    "id": str(match.get('id', '')),
                    "league": league['name'],
                    "league_key": league['name'].lower().replace(' ', '_'),
                    "country": league['country'],
                    "home_team": match.get('homeTeam', {}).get('name', 'Unknown'),
                    "away_team": match.get('awayTeam', {}).get('name', 'Unknown'),
                    "home_score": full_time.get('home', 0),
                    "away_score": full_time.get('away', 0),
                    "date": match.get('utcDate', '').split('T')[0] if match.get('utcDate') else '',
                    "time": match.get('utcDate', '').split('T')[1][:5] if match.get('utcDate') else '',
                    "venue": match.get('venue', 'Unknown'),
                    "status": match.get('status', 'FINISHED'),
                    "matchday": f"Matchday {match.get('matchday', 1)}",
                    "season": league['season'],
                    "competition_type": "league" if league['name'] != "Champions League" else "cup",
                    "attendance": match.get('attendance', None),
                    "referee": match.get('referees', [{}])[0].get('name', 'Unknown') if match.get('referees') else 'Unknown'
                }
                results.append(result)
            except Exception as e:
                logger.warning(f"Error parsing result: {e}")
                continue
        
        return results
    
    def _parse_league_table(self, standings: List[Dict], league: Dict[str, str]) -> List[Dict[str, Any]]:
        """Parse league table from API response"""
        table = []
        
        try:
            # Get the first standings group (usually the main table)
            if standings and len(standings) > 0:
                table_data = standings[0].get('table', [])
                
                for team_data in table_data:
                    try:
                        team_info = team_data.get('team', {})
                        
                        table_entry = {
                            "position": team_data.get('position', 0),
                            "team": team_info.get('name', 'Unknown'),
                            "played": team_data.get('playedGames', 0),
                            "won": team_data.get('won', 0),
                            "drawn": team_data.get('draw', 0),
                            "lost": team_data.get('lost', 0),
                            "goals_for": team_data.get('goalsFor', 0),
                            "goals_against": team_data.get('goalsAgainst', 0),
                            "goal_difference": team_data.get('goalDifference', 0),
                            "points": team_data.get('points', 0),
                            "league": league['name'],
                            "season": league['season']
                        }
                        table.append(table_entry)
                    except Exception as e:
                        logger.warning(f"Error parsing table entry: {e}")
                        continue
        except Exception as e:
            logger.warning(f"Error parsing standings: {e}")
        
        return table
    
    def _get_fallback_fixtures(self, league_key: str, days_ahead: int) -> List[Dict[str, Any]]:
        """Generate fallback fixture data when API is unavailable"""
        logger.info(f"Using fallback data for {league_key} fixtures")
        
        league = self.leagues.get(league_key, {
            "name": "Unknown League",
            "country": "Unknown",
            "competition_id": "UNKNOWN"
        })
        
        teams = self._get_league_teams(league['name'])
        fixtures = []
        
        for i in range(min(days_ahead, 5)):  # Limit to 5 days
            match_date = datetime.now() + timedelta(days=i)
            
            for j in range(2):  # 2 matches per day
                home_team = teams[j % len(teams)]
                away_team = teams[(j + 1) % len(teams)]
                
                fixture = {
                    "id": f"fallback_fixture_{league_key}_{i}_{j}",
                    "league": league['name'],
                    "league_key": league_key,
                    "country": league['country'],
                    "home_team": home_team,
                    "away_team": away_team,
                    "date": match_date.strftime("%Y-%m-%d"),
                    "time": f"{18 + j}:00",
                    "venue": f"{home_team} Stadium",
                    "status": "scheduled",
                    "matchday": f"Matchday {i + 1}",
                    "season": "2024/25",
                    "competition_type": "league"
                }
                fixtures.append(fixture)
        
        return fixtures
    
    def _get_fallback_results(self, league_key: str, days_back: int) -> List[Dict[str, Any]]:
        """Generate fallback result data when API is unavailable"""
        logger.info(f"Using fallback data for {league_key} results")
        
        league = self.leagues.get(league_key, {
            "name": "Unknown League",
            "country": "Unknown",
            "competition_id": "UNKNOWN"
        })
        
        teams = self._get_league_teams(league['name'])
        results = []
        
        for i in range(min(days_back, 5)):  # Limit to 5 days
            match_date = datetime.now() - timedelta(days=i)
            
            for j in range(2):  # 2 matches per day
                home_team = teams[j % len(teams)]
                away_team = teams[(j + 1) % len(teams)]
                
                result = {
                    "id": f"fallback_result_{league_key}_{i}_{j}",
                    "league": league['name'],
                    "league_key": league_key,
                    "country": league['country'],
                    "home_team": home_team,
                    "away_team": away_team,
                    "home_score": j + 1,
                    "away_score": (j + 2) % 3,
                    "date": match_date.strftime("%Y-%m-%d"),
                    "time": f"{15 + j}:00",
                    "venue": f"{home_team} Stadium",
                    "status": "finished",
                    "matchday": f"Matchday {i + 1}",
                    "season": "2024/25",
                    "competition_type": "league",
                    "attendance": 45000 + (j * 5000),
                    "referee": f"Referee {j + 1}"
                }
                results.append(result)
        
        return results
    
    def _get_fallback_table(self, league_key: str) -> List[Dict[str, Any]]:
        """Generate fallback league table when API is unavailable"""
        logger.info(f"Using fallback data for {league_key} league table")
        
        league = self.leagues.get(league_key, {
            "name": "Unknown League",
            "country": "Unknown",
            "competition_id": "UNKNOWN"
        })
        
        teams = self._get_league_teams(league['name'])
        table = []
        
        for i, team in enumerate(teams[:10]):  # Top 10 teams
            position = i + 1
            played = 20 + i
            won = 12 + i
            drawn = 4
            lost = played - won - drawn
            points = (won * 3) + drawn
            goals_for = 30 + (i * 2)
            goals_against = 20 + i
            goal_difference = goals_for - goals_against
            
            table_entry = {
                "position": position,
                "team": team,
                "played": played,
                "won": won,
                "drawn": drawn,
                "lost": lost,
                "goals_for": goals_for,
                "goals_against": goals_against,
                "goal_difference": goal_difference,
                "points": points,
                "league": league['name'],
                "season": "2024/25"
            }
            table.append(table_entry)
        
        return table
    
    def _get_league_teams(self, league_name: str) -> List[str]:
        """Get teams for a specific league"""
        teams_by_league = {
            "Premier League": [
                "Arsenal", "Chelsea", "Liverpool", "Manchester City", "Manchester United",
                "Tottenham", "Newcastle", "Brighton", "West Ham", "Aston Villa",
                "Crystal Palace", "Fulham", "Brentford", "Wolves", "Everton",
                "Nottingham Forest", "Bournemouth", "Sheffield United", "Burnley", "Luton"
            ],
            "La Liga": [
                "Real Madrid", "Barcelona", "Atletico Madrid", "Sevilla", "Real Sociedad",
                "Villarreal", "Real Betis", "Valencia", "Athletic Bilbao", "Osasuna",
                "Getafe", "Celta Vigo", "Mallorca", "Las Palmas", "Cadiz",
                "Rayo Vallecano", "Alaves", "Granada", "Almeria", "Real Valladolid"
            ],
            "Bundesliga": [
                "Bayern Munich", "Borussia Dortmund", "RB Leipzig", "Bayer Leverkusen", "Eintracht Frankfurt",
                "Wolfsburg", "Freiburg", "Union Berlin", "Borussia Mönchengladbach", "Stuttgart",
                "Hoffenheim", "Mainz", "Augsburg", "Werder Bremen", "Bochum",
                "Cologne", "Heidenheim", "Darmstadt"
            ],
            "Serie A": [
                "Juventus", "Inter Milan", "AC Milan", "Napoli", "Atalanta",
                "Roma", "Lazio", "Fiorentina", "Bologna", "Torino",
                "Monza", "Genoa", "Lecce", "Sassuolo", "Udinese",
                "Empoli", "Verona", "Cagliari", "Salernitana", "Frosinone"
            ],
            "Ligue 1": [
                "Paris Saint-Germain", "Marseille", "Monaco", "Lyon", "Lille",
                "Rennes", "Nice", "Lens", "Reims", "Montpellier",
                "Toulouse", "Brest", "Strasbourg", "Nantes", "Metz",
                "Le Havre", "Clermont", "Lorient"
            ],
            "Champions League": [
                "Real Madrid", "Barcelona", "Bayern Munich", "Manchester City", "Arsenal",
                "Liverpool", "Inter Milan", "AC Milan", "Napoli", "Atletico Madrid",
                "Paris Saint-Germain", "Borussia Dortmund", "RB Leipzig", "Porto", "Benfica",
                "Ajax", "PSV", "Celtic", "Rangers", "Galatasaray"
            ]
        }
        
        return teams_by_league.get(league_name, ["Team A", "Team B", "Team C", "Team D"])
    
    def get_all_fixtures(self, days_ahead: int = 7) -> Dict[str, List[Dict[str, Any]]]:
        """Get fixtures for all leagues"""
        all_fixtures = {}
        
        for league_key in self.leagues.keys():
            fixtures = self.get_fixtures(league_key, days_ahead)
            all_fixtures[league_key] = fixtures
            
            # Rate limiting - Football-Data.org allows 10 requests per minute
            time.sleep(6)  # Wait 6 seconds between requests
        
        return all_fixtures
    
    def get_all_results(self, days_back: int = 7) -> Dict[str, List[Dict[str, Any]]]:
        """Get results for all leagues"""
        all_results = {}
        
        for league_key in self.leagues.keys():
            results = self.get_results(league_key, days_back)
            all_results[league_key] = results
            
            # Rate limiting
            time.sleep(6)  # Wait 6 seconds between requests
        
        return all_results

def main():
    """Test the Football Data API"""
    api = FootballDataAPI()
    
    print("Testing Football Data API...")
    print(f"API Key configured: {'Yes' if api.api_key != 'YOUR_API_KEY_HERE' else 'No (using fallback data)'}")
    
    # Test fixtures
    print("\n=== FIXTURES ===")
    fixtures = api.get_fixtures("premier_league", 3)
    for fixture in fixtures[:3]:
        print(f"{fixture['home_team']} vs {fixture['away_team']} - {fixture['date']} {fixture['time']}")
    
    # Test results
    print("\n=== RESULTS ===")
    results = api.get_results("premier_league", 3)
    for result in results[:3]:
        print(f"{result['home_team']} {result['home_score']}-{result['away_score']} {result['away_team']} - {result['date']}")
    
    # Test league table
    print("\n=== LEAGUE TABLE ===")
    table = api.get_league_table("premier_league")
    for team in table[:5]:
        print(f"{team['position']}. {team['team']} - {team['points']} pts")

if __name__ == "__main__":
    main()

