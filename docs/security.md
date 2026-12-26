# Security and privacy

This page describes what the code does and which gaps are known. It is a self-review against the
documents below, not a certification or an external audit.

- [OWASP ASVS 5.0](https://owasp.org/www-project-application-security-verification-standard/),
  [API Security Top 10](https://owasp.org/API-Security/) and
  [MASVS](https://mas.owasp.org/MASVS/)
- [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) for passwords and
  [NIST SP 800-218 (SSDF)](https://csrc.nist.gov/pubs/sp/800/218/final) for development

## What is in place

| Topic | How |
| --- | --- |
| Passwords | At least 15 characters, common ones refused, no forced symbols; stored with Argon2id (bcrypt if PHP lacks it) |
| Sessions | Random 256-bit tokens, only their SHA-256 is stored, 30 days, ended by logout |
| Guessing | Rate limits per IP address and per account; same answer for a wrong email or password |
| Permissions | Only logged-in users create events; user and device IDs are never public |
| Input | Types, ranges and allowed values are checked; all SQL uses prepared statements |
| Photos | Decoded and re-encoded, random names, scripts disabled in the uploads folder |
| Errors | Details only in the server log |
| Phone | Token in Keychain/Keystore, no Android backup, unused permissions blocked |
| Map | User data is only shown as text; Leaflet is loaded with an integrity hash |
| Model | Weights checked with SHA-256; photo checker not reachable from outside |
| Repository | Tests, CodeQL, secret scan and dependency updates in CI; actions pinned to commits |

## Privacy

- Every event publishes an exact place and time, and the speed for automatic ones. Names are not
  published, but someone who knows a person's route could recognise a trip.
- Photos are public. They can show people, licence plates or houses.
- The app contacts OpenStreetMap and unpkg.com to draw the map. They see the phone's IP address.
- Rate limit records store hashes instead of IP addresses and emails. A short list of possible
  values could still be tested against them.

## Known gaps

- No email confirmation, password reset, second factor or account deletion in the app. App stores
  require account deletion.
- On PHP without Argon2id, passwords are limited to 72 bytes.
- Creating an account reveals if an email is already registered.
- The API speaks plain HTTP. **Put it behind HTTPS before real use**, and configure the web server
  to pass on the real client address (Apache `mod_remoteip`, nginx `realip`). Otherwise all users
  share one login limit.
- Pillow [CVE-2026-137940](https://github.com/python-pillow/Pillow/security/advisories/GHSA-rr9w-vmjp-9cg9)
  has no release with the fix yet (13.0.0 is the latest). It needs `ImageMath`, which this project
  does not use, and the photo checker only opens JPEG and PNG.
- No moderation: a logged-in user can report potholes that do not exist.
