# Changelog

## 0.1.0-rc.1 · 2026-12-27

- Cancel stalled operations and discard expired commands or commands invalidated by polling.
- Allow explicit Stop immediately after confirmed Start while retaining Smart and Toggle debounce.
- Bound packet assembly, reject malformed frames and continuously drain events.
- Verify the extracted prerelease archive in CI.

## 0.1.0-dev.8 · 2026-12-27

- Hide raw diagnostic variables by default. Enable Show raw variables (_raw) to keep existing raw references working.

## 0.1.0-dev.7 · 2026-12-27

- Shorten the SSH fingerprint label. Both input formats remain supported.
- Remove the experimental recording switch. Check existing triggers before upgrading previously locked connections.

## 0.1.0-dev.6 · 2026-12-27

- Add an estimated elapsed recording timer, three variables and an updated Smart Recording preset.

## 0.1.0-dev.5 · 2026-12-27

- Add a model-specific USB-C indicator fallback when the camera omits its power source.

## 0.1.0-dev.4 · 2026-12-27

- Add movie destination, automatic remaining time selection, power and thermal indicators with diagnostic values and three status presets.

## 0.1.0-dev.3 · 2026-12-27

- Read Sony battery percentage and per-slot remaining movie capacity. Add a manual monitor slot, remaining time preset and configurable low-time warning.

## 0.1.0-dev.2 · 2026-12-27

- Identify invalid fingerprint positions and missing fields. Accept the optional SHA256 prefix while retaining strict host verification.

## 0.1.0-dev.1 · 2026-12-27

- Added experimental pinned SSH and Sony PTP/IP transport, identity checks and full property polling.
- Added read-only default, movie actions, explicit unknown states and per-camera confirmation.
- Added Stream Deck presets, host and transport tests, CI packaging and supervised validation guides.
- No physical camera or production approval.
