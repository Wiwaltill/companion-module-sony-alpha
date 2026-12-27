# Sony Alpha · experimental ILCE-7M4

Use one connection per camera. Join a common Wi-Fi access point and enable Remote Shoot Function and Access Authentication. Close other camera control clients. Enter the camera address, user, password and exact SHA256 fingerprint shown under Network Option → Access Authen. Info. Never send these details in a support request.

Recording actions become available automatically on supported cameras with known recording status. Review existing triggers before upgrading. Put the camera in Movie mode with a writable card. Enable **Show raw variables (\_raw)** in connection settings for diagnostics. Compare recording_raw with the screen before, during and after a manual test clip. Expect 0 → 1 → 0. If any value differs or disappears, avoid remote commands until verified.

Smart shows START REC when idle and enabled. While recording, press twice on the same button within five seconds to stop. Orange indicates a request in progress or a confirmation prompt. Dedicated Stop acts immediately. Never use Toggle to synchronize cameras. Check the camera screen if a command times out. Reconnect reads status without repeating commands. Disconnect suspends retries.

Ready means a known status and enabled control path. Card capacity, temperature and recording permission are unverified. A red recording indication depends on the experimental D21D interpretation. On errors verify the IP, fingerprint, credentials, firmware and exclusive access. Start and stop tested on one ILCE-7M4. Validate each body individually.

## Battery and remaining movie time

Select a fixed card (default slot 1) or Auto to follow the reported movie destination. Simultaneous mode uses the shorter of two known times. Missing destination in Auto gives unknown. Drag battery and remaining from Camera Status. Edit the feedback thresholds on each button (defaults below 20% and 10 minutes). Unknown values suppress warnings. Compare the experimental readings with the camera before relying on them. Zero does not identify a full or missing card.

## Camera Status presets

- slot shows the reported movie destination, even when idle. Check the physical tally separately.
- power shows the reported supply. A USB setting alone cannot confirm external power.
- thermal shows normal, yellow warning or red overheating when the camera exposes a recognized state. Always follow camera warnings. Unknown means monitoring is unavailable.

These three mappings are experimental. A lost connection clears all three.

On ILCE-7M4 a provisional battery indicator mapping can suggest USB-C presence when the source field is absent. Verify on the camera. It cannot confirm charging or power delivery.

## Recording timer

Drag a fresh smart preset or the read-only timer preset. A leading ~ marks local elapsed time since the first active report after idle. The timer updates once per second without extra camera traffic. It can lag by polling and network latency. A stop and restart between polls can go unnoticed. After connecting to an ongoing recording the duration stays unknown. The REC indication still follows the camera. Confirmed idle resets the timer to zero.
