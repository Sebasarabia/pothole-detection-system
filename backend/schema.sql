-- Database and tables for SDB Pothole Detector backend

-- Create database (adjust name/charset as needed)
CREATE DATABASE IF NOT EXISTS `removed_name`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `removed_name`;

-- Devices table: optional registry of client devices
CREATE TABLE IF NOT EXISTS `devices` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `device_uid` VARCHAR(128) NOT NULL,
  `platform` VARCHAR(32) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_device_uid` (`device_uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Events table: stores pothole detection records (automatic or manual)
CREATE TABLE IF NOT EXISTS `events` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `device_id` INT UNSIGNED NULL,
  `type` ENUM('auto','manual') NOT NULL DEFAULT 'auto',
  `severity` VARCHAR(12) NULL,
  `lat` DECIMAL(10,7) NOT NULL,
  `lon` DECIMAL(10,7) NOT NULL,
  `ts` BIGINT NOT NULL, -- client timestamp in ms since epoch
  `delta` FLOAT NULL,
  `mag` FLOAT NULL,
  `jerk` FLOAT NULL,
  `speed_kmh` FLOAT NULL,
  `image_path` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ts` (`ts`),
  KEY `idx_type` (`type`),
  KEY `idx_device` (`device_id`),
  KEY `idx_geo` (`lat`, `lon`),
  CONSTRAINT `fk_events_device` FOREIGN KEY (`device_id`) REFERENCES `devices` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Optional: example user creation (customize and run separately if desired)
-- CREATE USER 'pothole_user'@'%' IDENTIFIED BY 'change-me';
-- GRANT ALL PRIVILEGES ON `pothole_db`.* TO 'pothole_user'@'%';
-- FLUSH PRIVILEGES;

