# Sony Alpha contributor guide

Read docs/PROJECT-STATUS.md and docs/RESEARCH.md first. Update status after each phase. Maintain English docs and commits, German operator instructions and conversation. Target Companion 5.1.0, macOS Apple Silicon, two ILCE-7M4 bodies on one AP, independent instances without a bridge.

Use Node 26, Yarn 4 and the commands in docs/TESTING.md. Strict TS under src, tests under tests, manifest and in-app guide under companion. Keep host definitions in main, session policy in controller and transport in camera/protocol. Use the template lint and formatting rules. Keep secrets in Companion secret fields and out of logs, fixtures and commits.

Cite wire evidence. Never guess protocol values, accept licenses for the owner, bypass authentication or enable other bodies without capability evidence. No command on lifecycle events, unknown status, stale state or reconnect. Refresh before writes, confirm by reading back and never replay a toggle. Test independent cameras and failure paths. Distinguish mocks from physical results. Keep stable releases gated and obtain permission for official publication. No force pushes.
