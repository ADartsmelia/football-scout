#!/usr/bin/env python3
"""
Free Football API Integration
Uses completely free APIs to get real football fixtures, results, and league tables
No API keys required, no fallback data - only real data
"""

import os
import json
import logging
import requests
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
import time
import re

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class FreeFootballAPI:
    def __init__(self):
        # ESPN API (completely free, no API key required)
        self.espn_base_url = "https://site.api.espn.com/apis/site/v2/sports/soccer"
        
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
            'Accept': 'application/json',
            'Accept-Language': 'en-US,en;q=0.9',
        })
        
        # League configurations with ESPN league slugs
        self.leagues = {
            "premier_league": {
                "name": "Premier League",
                "country": "England",
                "espn_slug": "eng.1",
                "espn_id": "23"
            },
            "la_liga": {
                "name": "La Liga",
                "country": "Spain", 
                "espn_slug": "esp.1",
                "espn_id": "15"
            },
            "bundesliga": {
                "name": "Bundesliga",
                "country": "Germany",
                "espn_slug": "ger.1",
                "espn_id": "9"
            },
            "serie_a": {
                "name": "Serie A",
                "country": "Italy",
                "espn_slug": "ita.1",
                "espn_id": "12"
            },
            "ligue_1": {
                "name": "Ligue 1",
                "country": "France",
                "espn_slug": "fra.1",
                "espn_id": "10"
            },
            "champions_league": {
                "name": "Champions League",
                "country": "Europe",
                "espn_slug": "uefa.champions",
                "espn_id": "4"
            }
        }
    
    def get_fixtures(self, league_key: str, days_ahead: int = 7) -> List[Dict[str, Any]]:
        """Get upcoming fixtures for a specific league"""
        try:
            league = self.leagues.get(league_key)
            if not league:
                logger.error(f"Unknown league: {league_key}")
                return []
            
            logger.info(f"Fetching real fixtures for {league['name']} from ESPN")
            
            # ESPN API endpoint for upcoming games
            url = f"{self.espn_base_url}/{league['espn_slug']}/scoreboard"
            
            response = self.session.get(url, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                fixtures = self._parse_espn_fixtures(data.get('events', []), league)
                logger.info(f"Retrieved {len(fixtures)} real fixtures for {league['name']}")
                return fixtures
            else:
                logger.error(f"ESPN API request failed with status {response.status_code}")
                return []
                
        except Exception as e:
            logger.error(f"Error fetching fixtures for {league_key}: {e}")
            return []
    
    def get_results(self, league_key: str, days_back: int = 7) -> List[Dict[str, Any]]:
        """Get recent results for a specific league"""
        try:
            league = self.leagues.get(league_key)
            if not league:
                logger.error(f"Unknown league: {league_key}")
                return []
            
            logger.info(f"Fetching real results for {league['name']} from ESPN")
            
            # ESPN API endpoint for completed games
            url = f"{self.espn_base_url}/{league['espn_slug']}/scoreboard"
            
            response = self.session.get(url, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                results = self._parse_espn_results(data.get('events', []), league)
                logger.info(f"Retrieved {len(results)} real results for {league['name']}")
                return results
            else:
                logger.error(f"ESPN API request failed with status {response.status_code}")
                return []
                
        except Exception as e:
            logger.error(f"Error fetching results for {league_key}: {e}")
            return []
    
    def get_league_table(self, league_key: str) -> List[Dict[str, Any]]:
        """Get league table for a specific league"""
        try:
            league = self.leagues.get(league_key)
            if not league:
                logger.error(f"Unknown league: {league_key}")
                return []
            
            logger.info(f"Fetching real league table for {league['name']} from ESPN")
            
            # ESPN API endpoint for standings
            url = f"{self.espn_base_url}/{league['espn_slug']}/standings"
            
            response = self.session.get(url, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                table = self._parse_espn_standings(data.get('children', []), league)
                logger.info(f"Retrieved real league table for {league['name']}")
                return table
            else:
                logger.error(f"ESPN API request failed with status {response.status_code}")
                return []
                
        except Exception as e:
            logger.error(f"Error fetching league table for {league_key}: {e}")
            return []
    
    def _parse_espn_fixtures(self, events: List[Dict], league: Dict[str, str]) -> List[Dict[str, Any]]:
        """Parse fixtures from ESPN API response"""
        fixtures = []
        
        for event in events:
            try:
                # Check if it's a scheduled/future game
                if event.get('status', {}).get('type', {}).get('name') in ['STATUS_SCHEDULED', 'STATUS_IN_PROGRESS']:
                    competition = event.get('competitions', [{}])[0]
                    date_str = event.get('date', '')
                    
                    # Parse date
                    if date_str:
                        try:
                            dt = datetime.fromisoformat(date_str.replace('Z', '+00:00'))
                            date = dt.strftime("%Y-%m-%d")
                            time = dt.strftime("%H:%M")
                        except:
                            date = ""
                            time = ""
                    else:
                        date = ""
                        time = ""
                    
                    # Get teams
                    competitors = competition.get('competitors', [])
                    home_team = ""
                    away_team = ""
                    
                    if len(competitors) >= 2:
                        for comp in competitors:
                            if comp.get('homeAway') == 'home':
                                home_team = comp.get('team', {}).get('displayName', '')
                            elif comp.get('homeAway') == 'away':
                                away_team = comp.get('team', {}).get('displayName', '')
                    
                    fixture = {
                        "id": str(event.get('id', '')),
                        "league": league['name'],
                        "league_key": league['name'].lower().replace(' ', '_'),
                        "country": league['country'],
                        "home_team": home_team,
                        "away_team": away_team,
                        "date": date,
                        "time": time,
                        "venue": competition.get('venue', {}).get('fullName', 'Unknown'),
                        "status": event.get('status', {}).get('type', {}).get('name', 'SCHEDULED'),
                        "matchday": f"Matchday {competition.get('week', {}).get('number', 1)}",
                        "season": competition.get('season', {}).get('year', '2024'),
                        "competition_type": "league" if league['name'] != "Champions League" else "cup"
                    }
                    fixtures.append(fixture)
            except Exception as e:
                logger.warning(f"Error parsing ESPN fixture: {e}")
                continue
        
        return fixtures
    
    def _parse_espn_results(self, events: List[Dict], league: Dict[str, str]) -> List[Dict[str, Any]]:
        """Parse results from ESPN API response"""
        results = []
        
        for event in events:
            try:
                # Check if it's a completed game
                if event.get('status', {}).get('type', {}).get('name') == 'STATUS_FINAL':
                    competition = event.get('competitions', [{}])[0]
                    date_str = event.get('date', '')
                    
                    # Parse date
                    if date_str:
                        try:
                            dt = datetime.fromisoformat(date_str.replace('Z', '+00:00'))
                            date = dt.strftime("%Y-%m-%d")
                            time = dt.strftime("%H:%M")
                        except:
                            date = ""
                            time = ""
                    else:
                        date = ""
                        time = ""
                    
                    # Get teams and scores
                    competitors = competition.get('competitors', [])
                    home_team = ""
                    away_team = ""
                    home_score = 0
                    away_score = 0
                    
                    if len(competitors) >= 2:
                        for comp in competitors:
                            if comp.get('homeAway') == 'home':
                                home_team = comp.get('team', {}).get('displayName', '')
                                home_score = comp.get('score', 0)
                            elif comp.get('homeAway') == 'away':
                                away_team = comp.get('team', {}).get('displayName', '')
                                away_score = comp.get('score', 0)
                    
                    result = {
                        "id": str(event.get('id', '')),
                        "league": league['name'],
                        "league_key": league['name'].lower().replace(' ', '_'),
                        "country": league['country'],
                        "home_team": home_team,
                        "away_team": away_team,
                        "home_score": home_score,
                        "away_score": away_score,
                        "date": date,
                        "time": time,
                        "venue": competition.get('venue', {}).get('fullName', 'Unknown'),
                        "status": "finished",
                        "matchday": f"Matchday {competition.get('week', {}).get('number', 1)}",
                        "season": competition.get('season', {}).get('year', '2024'),
                        "competition_type": "league" if league['name'] != "Champions League" else "cup",
                        "attendance": competition.get('attendance', None),
                        "referee": competition.get('officials', [{}])[0].get('displayName', 'Unknown') if competition.get('officials') else 'Unknown'
                    }
                    results.append(result)
            except Exception as e:
                logger.warning(f"Error parsing ESPN result: {e}")
                continue
        
        return results
    
    def _parse_espn_standings(self, children: List[Dict], league: Dict[str, str]) -> List[Dict[str, Any]]:
        """Parse league table from ESPN API response"""
        table = []
        
        try:
            # ESPN standings structure
            for child in children:
                standings = child.get('standings', {}).get('entries', [])
                
                for entry in standings:
                    try:
                        team = entry.get('team', {})
                        stats = entry.get('stats', [])
                        
                        # Extract stats
                        stats_dict = {}
                        for stat in stats:
                            stats_dict[stat.get('type', '')] = stat.get('value', 0)
                        
                        table_entry = {
                            "position": entry.get('overall', {}).get('rank', 0),
                            "team": team.get('displayName', 'Unknown'),
                            "played": stats_dict.get('gamesPlayed', 0),
                            "won": stats_dict.get('wins', 0),
                            "drawn": stats_dict.get('ties', 0),
                            "lost": stats_dict.get('losses', 0),
                            "goals_for": stats_dict.get('pointsFor', 0),
                            "goals_against": stats_dict.get('pointsAgainst', 0),
                            "goal_difference": stats_dict.get('pointDifferential', 0),
                            "points": stats_dict.get('points', 0),
                            "league": league['name'],
                            "season": "2024/25"
                        }
                        table.append(table_entry)
                    except Exception as e:
                        logger.warning(f"Error parsing table entry: {e}")
                        continue
        except Exception as e:
            logger.warning(f"Error parsing standings: {e}")
        
        return table
    
    def get_all_fixtures(self, days_ahead: int = 7) -> Dict[str, List[Dict[str, Any]]]:
        """Get fixtures for all leagues"""
        all_fixtures = {}
        
        for league_key in self.leagues.keys():
            fixtures = self.get_fixtures(league_key, days_ahead)
            all_fixtures[league_key] = fixtures
            
            # Small delay to be respectful to ESPN
            time.sleep(1)
        
        return all_fixtures
    
    def get_all_results(self, days_back: int = 7) -> Dict[str, List[Dict[str, Any]]]:
        """Get results for all leagues"""
        all_results = {}
        
        for league_key in self.leagues.keys():
            results = self.get_results(league_key, days_back)
            all_results[league_key] = results
            
            # Small delay to be respectful to ESPN
            time.sleep(1)
        
        return all_results

def main():
    """Test the Free Football API"""
    api = FreeFootballAPI()
    
    print("Testing Free Football API (ESPN)...")
    print("No API key required - completely free!")
    
    # Test fixtures
    print("\n=== REAL FIXTURES ===")
    fixtures = api.get_fixtures("premier_league", 3)
    if fixtures:
        for fixture in fixtures[:3]:
            print(f"{fixture['home_team']} vs {fixture['away_team']} - {fixture['date']} {fixture['time']}")
    else:
        print("No fixtures available")
    
    # Test results
    print("\n=== REAL RESULTS ===")
    results = api.get_results("premier_league", 3)
    if results:
        for result in results[:3]:
            print(f"{result['home_team']} {result['home_score']}-{result['away_score']} {result['away_team']} - {result['date']}")
    else:
        print("No results available")
    
    # Test league table
    print("\n=== REAL LEAGUE TABLE ===")
    table = api.get_league_table("premier_league")
    if table:
        for team in table[:5]:
            print(f"{team['position']}. {team['team']} - {team['points']} pts")
    else:
        print("No league table available")

if __name__ == "__main__":
    main()
