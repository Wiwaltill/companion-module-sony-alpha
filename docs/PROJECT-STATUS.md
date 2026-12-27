# Development snapshot · 2026-12-27

Research and scaffolding complete. Phases 3–5 have a development implementation with SSH, model checks, readback, guarded movie button, independent instances, reconnect and presets. Phase 6 is limited to optional battery feedback. CI and acceptance procedures prepared.

Local Apple Silicon verification used Companion's Node 26.15.1 runtime. Type check, ESLint, formatting, controller, synthetic protocol, local SSH and Companion host wrapper tests, official module check, packaging and packaged module initialization passed. The public alpha2go a6700-9209.bin fixture parsed with raw D21D zero. No live camera, ATEM, Stream Deck, Companion UI import or extended rehearsal verified.

Main uncertainty is cross-model compatibility. The 7 IV may report different controls, state encoding, SSH behavior or no battery value. Direct start/stop is implemented via a status-guarded movie button. Keep control disabled until the manual check. No stable release or library submission.

Next collect firmware, module import outcome, sanitized errors and idle/active/idle recording_raw readings from each camera. See HARDWARE-TEST.md. Ask for the documents in RESEARCH.md if the model differs. Never request credentials.

Development build 2 adds precise configuration diagnostics after a real Companion import exposed non-ASCII fingerprint input. Camera handshake still unverified.
