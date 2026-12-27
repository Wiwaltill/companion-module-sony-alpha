# ATEM SDI Pro ISO and two cameras

Use three independent connections named atem_sdi_pro_iso, sony1 and sony2. No ATEM traffic goes through Sony. Validate each recorder first.

[ATEM source](https://github.com/bitfocus/companion-module-bmd-atem/blob/c0b4d109f8791f8ad65aee1536ae0a32cef703eb/src/variables/lib.ts) sets $(atem_sdi_pro_iso:record_active) to a boolean comparison with Recording. False can include missing status. Confirm the installed version in Variables. Check connection feedback separately.

1. START button, press actions in parallel. Select ATEM **Recording: Start or Stop** explicitly on, then **Start Recording** for sony1 and sony2. Avoid the ATEM default toggle. No artificial delays. WLAN cannot guarantee frame sync.
2. STOP button, use Companion internal conditional actions with a numeric custom variable stop_until initialized to zero and excluded from persistence. If all devices are reachable and the deadline is still in the future, clear it first and run ATEM explicitly off and both Sony Stop Recording actions in parallel. Otherwise arm only when reachable, writing $(internal:time_unix) + 5. Use the same comparison for orange STOP REC? feedback. Clear on connection loss and startup using triggers. The [5.1 clock](https://github.com/bitfocus/companion/blob/v5.1.0/companion/lib/Internal/Time.ts) has whole-second resolution, giving roughly four to five seconds. Test expiry before use. This group recipe is unverified in the UI. Sony smart confirmation applies only to its own camera.
3. For tally, prioritize errors (dark red), unreachable (gray), pending or unknown (yellow), all recording (red), mixed active (orange), all idle and ready (green). Compare both Sony recording_status strings with active or inactive and check recording_available. Require operator verification of ATEM media readiness. Never infer readiness from recording false alone.

Test loss of one camera while the other recorders continue. A partial start needs an operator decision. No automatic rollback or retries.
