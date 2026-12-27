# Design and safety boundaries

Each Companion instance owns a Controller and creates a fresh Camera per attempt. main.ts maps config, secrets, variables, feedbacks and preset control IDs. controller.ts serializes polls and movie operations. camera.ts owns SSH and the two forwarding channels. protocol.ts frames little-endian PTP/IP transactions and bounds reads to 1 MiB. No global session state, bridge, helper or streaming.

SSH requires the exact camera host key fingerprint before keyboard-interactive authentication. The password uses a Companion secret field. Only local error categories and numeric PTP response codes reach logs. The Yarn patch omits ssh2's optional native CPU feature probe so the standard JS fallback bundles cleanly. Dependency scripts are disabled.

The event channel is opened and drained. Full property polling covers physical controls without depending on unverified change events. The default sample interval is 1 s after each response. A timeout invalidates the session. Retry doubles to 60 s except identity, unsupported model and login failures. Disconnect cancels timers and invalidates outstanding callbacks by client identity.

Only ILCE-7M4 device info, protocol 300, advertised 9207 and D2C8 and known binary D21D permit writes. Refresh before every command. Discard changed-state requests and concurrent presses. A press/release pair is one toggle. Only a subsequent target reading ends pending successfully. Never retry a disputed command. A physical state change in the last network round trip remains a race. A broken connection can interrupt the pair. Inspect the camera before further control.

Smart holds a single confirmation per instance keyed by control ID. Another button replaces the prompt and cannot confirm the first. Ignore 350 ms bounce and enforce five seconds even if timer callbacks are delayed. Confirmed commands suppress Smart and Toggle for 750 ms. Explicit Start and Stop still require a fresh read and an idle controller. Monotonic deadlines bound transport operations. Closing a session cancels pending waits even if the driver stalls. No commands are queued across sessions.
