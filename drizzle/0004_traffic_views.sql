CREATE TABLE IF NOT EXISTS c109_traffic_views (
  day TEXT NOT NULL,
  section TEXT NOT NULL,
  views INTEGER NOT NULL CHECK (views >= 0),
  PRIMARY KEY(day, section)
);
