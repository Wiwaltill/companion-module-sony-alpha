# Supervised acceptance run

Use disposable clips, a second observer and no production recording. Keep camera controls accessible. Record date, firmware, Companion and module versions, Mac model, AP and outcome per body. Never collect passwords or authentication screens.

- [ ] Import .tgz locally. Verify connection settings, secret field and all four preset groups.
- [ ] Begin without triggering actions with one body. A deliberately wrong fingerprint must fail. Restore the exact fingerprint. Confirm model, firmware, serial and advancing last_update. No recording may start.
- [ ] Enable Show raw variables (_raw). In Movie mode observe recording_raw and recording_status for ten seconds idle, ten recording and ten idle, using the physical button. Require 0/inactive → 1/active → 0/inactive. Repeat three times. Compare battery with screen. Stop testing writes if unknown, stale or inconsistent.
- [ ] Check recording_available. Start once, then again after two seconds. Verify one uninterrupted clip. Stop twice. Verify no second clip. Check rapid duplicate presses and compare every indication to camera.
- [ ] Smart start, wait for red, press once, wait six seconds. Recording must continue. Press twice one second apart. Verify stop and play the file.
- [ ] While recording, arm stop and interrupt Wi-Fi. Expect unknown and loss of confirmation. Reconnect must only observe. Repeat with Companion restart and removal. Check card files afterwards.
- [ ] Test absent card and a spare already-full card. Observe camera rejection or timeout and no invented success. Do not induce overheating or disconnect power during writes.
- [ ] Repeat separately on body two. Run grouped start/stop. Isolate one body and verify continued feedback from the other. Measure relative start times from a filmed clock.
- [ ] Run a rehearsal of event length with power and thermal supervision. Check reconnect count, memory use, status latency and clip integrity.

Report sanitized errors, model, firmware and the three raw values for each camera. Never retry a disputed command until the physical state is clear.
