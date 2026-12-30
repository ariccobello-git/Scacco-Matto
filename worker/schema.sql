-- Scacco Matto – schema D1 (giurisdizione UE)
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  nick TEXT NOT NULL UNIQUE COLLATE NOCASE,
  token_hash TEXT NOT NULL UNIQUE,
  elo INTEGER NOT NULL DEFAULT 800,
  best_elo INTEGER NOT NULL DEFAULT 800,
  games INTEGER NOT NULL DEFAULT 0,
  wins INTEGER NOT NULL DEFAULT 0,
  draws INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  avatar TEXT NOT NULL DEFAULT 'N',
  consent_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_seen TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_players_elo ON players(elo DESC);

CREATE TABLE IF NOT EXISTS games (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'bot',
  result TEXT NOT NULL,
  color TEXT NOT NULL,
  bot_elo INTEGER NOT NULL,
  elo_before INTEGER NOT NULL,
  elo_after INTEGER NOT NULL,
  accuracy INTEGER,
  plies INTEGER NOT NULL,
  opening TEXT,
  day TEXT,
  pgn TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_games_player ON games(player_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_games_created ON games(created_at);
CREATE INDEX IF NOT EXISTS idx_games_day ON games(kind, day);

-- Limite richieste: hash IP con sale giornaliero, cancellato dopo 48 ore
CREATE TABLE IF NOT EXISTS rate (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  window TEXT NOT NULL
);
