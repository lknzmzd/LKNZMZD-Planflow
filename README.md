# LKNZMZD Planflow

Local-first personal calendar and task planner. Release v0.2.0: weekly planner, duration-based time blocks, daily planned minutes, overlap warnings and drag-to-day rescheduling. Untimed activities remain visible in their day. Existing backups remain compatible; missing duration defaults to 30 minutes.

## Deployment
Connect this repository to Cloudflare Pages, production branch `main`, framework preset None, build command `npm run build`, output directory `dist`. Add `planflow.lknzmzd.com` as a custom domain.

## Privacy and limitations
Data stays in this browser's local storage. Export backups regularly. Reminders are in-app only; no background delivery or cross-device synchronization. Shared identity and integrations are future work.

## Development
Run `npm test` and `npm run build` with Node.js 22 or newer.

## v0.3.0
Weekday, biweekly and yearly recurrence with optional end date. Calendar interchange supports single-day floating local-time and all-day events; UTC, timezone-specific, recurring ICS and multi-day events are skipped on import. Export includes pending materialized activities only, not recurrence rules. Import merges rather than replaces and detects matching UID or title/date/time.
