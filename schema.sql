-- ساختار پایگاه‌دادهٔ D1 برای همگام‌سازی.
-- در داشبورد کلودفلر: Workers & Pages → D1 → sorathesab → تب Console،
-- این متن را یک بار اجرا کنید.

CREATE TABLE IF NOT EXISTS doc (
  id         TEXT PRIMARY KEY,
  rev        INTEGER NOT NULL DEFAULT 0,
  payload    TEXT    NOT NULL,
  updated_at INTEGER NOT NULL
);
