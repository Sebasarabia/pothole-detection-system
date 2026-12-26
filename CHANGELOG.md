# Changelog

Based on [Keep a Changelog](https://keepachangelog.com) and
[Semantic Versioning](https://semver.org).

## [Unreleased]

Planned as 0.6.0.

### Changed

- The project is now called Pothole Detection System (before: SDB). App, API and photo checker are in
  one repository.
- The app only talks to the API. The API asks the photo checker.
- Passwords need at least 15 characters. Existing passwords still work.
- Existing servers must run `backend/migrations/001_from_sdb.sql`.
- Automatic detection needs a speed of 14 km/h again.

### Fixed

- Automatic detections used the position where detection was started.
- Potholes loaded from the server had no position on the map.
- Gyroscope samples that arrived late could hide a pothole or invent one.
- The report form was cleared on every position update.
- Movement to the east or west was measured wrong when looking for repeated potholes.
- Daily streaks did not grow in time zones behind UTC.

### Security

- Stopped storing a fast SHA-512 copy of every password.
- Session tokens are stored as hashes and end on logout.
- Creating events always needs a login. User and device IDs are no longer public.
- Added rate limits and strict input checks. Photos are re-encoded.
- Reported text can no longer run as code in the map.
- Error messages no longer show database details.
- Moved the app from Expo SDK 54 to 57 and forced fixed versions of `minimatch` and `parse5`, so
  `npm audit` reports no known vulnerabilities.
- Removed unused packages, and Android permissions that were not needed.

### Removed

- Generated `android/` and `ios/` folders, and code to get around a hosting provider's browser check.

## [0.5.0] - 2025-09-16

Last version under the name SDB. Older versions are only described in the commit history.
