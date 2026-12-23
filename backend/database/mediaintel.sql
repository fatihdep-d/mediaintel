-- Impor sekali ke database kosong. Akun diinisialisasi oleh php artisan mi:install.
CREATE TABLE IF NOT EXISTS portal_lock (id TINYINT UNSIGNED PRIMARY KEY) ENGINE=InnoDB;
INSERT IGNORE INTO portal_lock (id) VALUES (1);
CREATE TABLE IF NOT EXISTS items (
 kind VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 id BIGINT UNSIGNED NOT NULL,
 payload LONGTEXT NOT NULL,
 PRIMARY KEY(kind,id),
 CHECK (JSON_VALID(payload))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS sessions (
 token CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
 actor BIGINT UNSIGNED NOT NULL, expires BIGINT NOT NULL, created BIGINT NOT NULL,
 device VARCHAR(128) NOT NULL DEFAULT '', pending VARCHAR(128) NULL,
 KEY actor_expires (actor,expires), KEY session_expiry (expires)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS limits (
 bucket CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
 hits INT UNSIGNED NOT NULL, expires BIGINT NOT NULL, KEY limit_expiry (expires)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS traffic (
 story BIGINT UNSIGNED NOT NULL, day DATE NOT NULL, hits BIGINT UNSIGNED NOT NULL,
 PRIMARY KEY(story,day), KEY traffic_date (day)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS visitors (
 day DATE NOT NULL, visitor CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL, PRIMARY KEY(day,visitor)
) ENGINE=InnoDB;

