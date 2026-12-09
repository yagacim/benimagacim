-- NoelTree 3D initial D1 schema

CREATE TABLE IF NOT EXISTS trees (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  owner_name TEXT NOT NULL,
  title TEXT NOT NULL,
  greeting TEXT NOT NULL DEFAULT '',
  theme TEXT NOT NULL DEFAULT 'emerald',
  topper TEXT NOT NULL DEFAULT 'star',
  lights TEXT NOT NULL DEFAULT 'warm',
  backdrop TEXT NOT NULL DEFAULT 'midnight',
  reveal_mode TEXT NOT NULL DEFAULT 'instant',
  owner_token_hash TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'tr',
  visit_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_trees_slug ON trees(slug);

CREATE TABLE IF NOT EXISTS decorations (
  id TEXT PRIMARY KEY,
  tree_id TEXT NOT NULL REFERENCES trees(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  kind TEXT NOT NULL,
  color TEXT NOT NULL,
  accent_color TEXT NOT NULL DEFAULT 'gold',
  sender_name TEXT NOT NULL,
  is_anonymous INTEGER NOT NULL DEFAULT 0,
  message TEXT NOT NULL,
  mood_emoji TEXT NOT NULL DEFAULT '✨',
  pos_x REAL NOT NULL,
  pos_y REAL NOT NULL,
  pos_z REAL NOT NULL,
  rotation_y REAL NOT NULL DEFAULT 0,
  is_opened INTEGER NOT NULL DEFAULT 0,
  owner_liked INTEGER NOT NULL DEFAULT 0,
  owner_reply TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_decorations_tree_created ON decorations(tree_id, created_at DESC);
