# Architecture

One repository holds three parts that are released together. Only the API is public.

## A bump while driving

1. `GyroService` reads the gyroscope 20 times per second. It calculates the turning speed
   (`mag`), how far that is from its moving average (`delta`), and how suddenly it changed (`jerk`),
   using the sensor's own clock.
2. `PotholeDetector` applies fixed limits. All of them must be true:

   | Rule | Limit |
   | --- | --- |
   | Sudden change (`jerk`) | 60 rad/s² or more |
   | Different from the average (`delta`) | 1.3 rad/s or more |
   | Speed | 4 m/s (14 km/h) or more |
   | Age of the GPS position | 5 seconds or less |
   | Time since the last bump | more than 3 seconds |
   | Distance from the last pothole | 10 meters or more |

3. The app sends the event with the position at that moment. Without internet the event is lost;
   there is no offline queue yet.

The limits were chosen by hand. Nobody has measured their accuracy yet, and speed bumps or a phone
that moves in its holder can trigger them.

## A manual report

1. The app takes the photo and the position together, and shrinks the photo.
2. The API re-encodes the photo, which removes hidden data such as GPS.
3. If `ML_SERVICE_URL` is set, the API asks the photo checker. A photo that does not look like a
   pothole is rejected (`422`). If the checker is down, the report is refused (`503`).
4. The API stores the photo and the event.

The app always sends a photo. The API also accepts a manual report without one and marks it
`not_checked`.

## Decisions

- **PHP without a framework.** It can run on cheap shared hosting. Composer is only needed for
  development tools.
- **The API calls the photo checker, not the phone.** There is one public address to protect, and
  the app cannot skip the check.
- **No native folders in git.** Expo generates `android/` and `ios/` from `mobile/app.config.js`.
- **Points and badges stay on the phone.** They are for fun and not proof of anything.
