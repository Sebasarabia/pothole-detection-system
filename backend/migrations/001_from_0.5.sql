-- Upgrades a database created by version 0.5.0 or older. Back it up first and run this once.
-- Everyone has to log in again. Existing passwords keep working.

ALTER TABLE users
  CHANGE password_bcrypt password_hash VARCHAR(255) NOT NULL,
  DROP COLUMN password_sha512; -- fast hash, it made the bcrypt hash pointless

DROP TABLE sessions; -- held usable tokens in plain text
CREATE TABLE sessions (
  token_hash CHAR(64) CHARACTER SET ascii NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  PRIMARY KEY (token_hash),
  KEY idx_user (user_id),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE events
  DROP KEY idx_type,
  DROP KEY idx_geo,
  ADD COLUMN verification ENUM('not_checked','passed') NOT NULL DEFAULT 'not_checked' AFTER image_path,
  ADD COLUMN ml_distance FLOAT NULL AFTER verification;
UPDATE events SET image_path = SUBSTRING(image_path, LENGTH('/uploads/') + 1) WHERE image_path LIKE '/uploads/%';

CREATE TABLE rate_limits (
  bucket CHAR(64) CHARACTER SET ascii NOT NULL,
  hits INT UNSIGNED NOT NULL,
  expires_at INT UNSIGNED NOT NULL,
  PRIMARY KEY (bucket),
  KEY idx_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
