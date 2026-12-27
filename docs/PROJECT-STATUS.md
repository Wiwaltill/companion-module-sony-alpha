# Development snapshot · 2026-12-27

Research and scaffolding complete. Phases 3–5 have a development implementation with SSH, model checks, readback, guarded movie button, independent instances, reconnect and presets. Phase 6 adds experimental battery and per-slot time feedback. CI and acceptance procedures prepared.

Local Apple Silicon verification used Companion's Node 26.15.1 runtime. Type check, ESLint, formatting, controller, synthetic protocol, local SSH and Companion host wrapper tests, official module check, packaging and packaged module initialization passed. The public alpha2go a6700-9209.bin fixture parsed with raw D21D zero. ATEM, Stream Deck and extended rehearsal pending.

## First operator-reported hardware test

One ILCE-7M4 connected over shared Wi-Fi after Companion import. Manual recording produced D21D 0 → 1 → 0. After opt-in, recording_available was true. The operator confirmed that Companion started and stopped recording and the connection stayed up during the final trial. Exact installed development build and camera firmware were not confirmed.

Earlier Wi-Fi losses made the camera unreachable from the Mac. The cause remains unknown. This short run does not establish production reliability. Start and stop still use a status-guarded movie button.

The operator also confirmed Smart Recording on the same body. One press started recording. The stop prompt expired after five seconds with recording still active. Two presses within the window stopped recording.

The operator repeated each dedicated action after three seconds on the same body. A second Start left recording active and a second Stop left it idle. In a separate test, three rapid Start presses followed by three rapid Stop presses produced exactly one video file. The operator confirmed that recording stayed active after repeated starts and idle after repeated stops.

The operator disabled the Companion connection for ten seconds during recording. The camera recorded continuously and Companion displayed REC again after reactivation. In a separate test, the operator disabled MacBook Wi-Fi for 15 seconds during recording. The camera recorded continuously and Companion automatically displayed REC again after Wi-Fi was restored.

Next verify clip integrity and a second body independently before grouped operation. Record versions and run an event-length rehearsal. Avoid recording actions on new bodies during the manual checks in HARDWARE-TEST.md.

## 0.1.0-dev.3

Battery and remaining movie time reuse each property snapshot. Decoder, manual slot selection, thresholds and disconnect behavior passed automated checks. The operator confirmed that Companion matched the display of one ILCE-7M4 at 91% battery, 07:15:47 remaining on slot 1 and 04:56:21 on slot 2. The operator confirmed that remaining time updated continuously during recording. Warning thresholds still need hardware tests. Second camera unavailable.

## 0.1.0-dev.4

Added experimental movie routing with optional automatic remaining time selection, supply detection and thermal warnings. All use the existing read-only snapshot. Tests cover synthetic states, missing data, disconnect and warning feedbacks. No hardware validation for these new fields. Collect raw and interpreted readings with and without external power and compare the reported movie slot with the body. Never deliberately overheat equipment.

## 0.1.0-dev.5

Added a provisional ILCE-7M4 power fallback for paired USB-C observations. The operator confirmed that external_power switched to true with USB-C connected and false when disconnected on one ILCE-7M4. Other battery levels remain unverified. This test did not measure charging or power delivery.

The operator confirmed that active_card_slot followed a manual change of movie destination from slot 1 to slot 2. With Auto selected, remaining_time also followed the selected movie destination between slots 1 and 2. With simultaneous movie recording selected, the operator confirmed that active_card_slot showed both and remaining_time displayed the shorter of the two card times. File integrity on both cards remains unverified.

## 0.1.0-dev.6

Added a local recording estimate to smart and timer presets. No verified camera clock for clip duration found. Timer tests cover independent instances, repeated samples, time jumps, unknown states and reconnect. The operator confirmed on one ILCE-7M4 that the timer advanced during recording and reset to 00:00:00 on stop. Accuracy against clip duration and physical Stream Deck rendering remain unverified. Re-add presets to update existing layouts.

## 0.1.0-dev.8

Raw variable definitions and updates are optional per connection. The operator confirmed that the switch shows and hides the raw variables in Companion. Changing only this setting preserves the camera session. Normal variables and control logic continue using the same snapshot.

## 0.1.0-rc.1

Reviewed the Companion definitions, session controller, camera transport, packet handling, telemetry and tests. Fixed stalled calls on disconnect, stale commands during polls, blocked explicit Stop after a confirmed Start, event consumption and malformed frame handling. The archive check verifies prerelease metadata, bundled SSH attribution, help and host loading from a temporary extraction.

Earlier single-body tests cover remote recording, duplicate presses, recovery, storage routing, battery, USB power indication at observed levels, the estimated timer and raw visibility. Four hours with two clients and 24 disconnects were simulated. RC hardware acceptance remains open.

The camera command is a toggle. A physical change between the last read and write can reverse intent. Polling may miss a rapid stop and restart. The timer is an estimate. Remaining time does not guarantee writable media. Verify actual clips, card failures and event-length operation before stable use. The operator confirmed a temperature warning on one ILCE-7M4. The raw warning value, separate overheating stage and second body remain unverified. Official submission is on hold.
