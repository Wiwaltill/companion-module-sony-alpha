# Sony Alpha for Bitfocus Companion

**0.1.0-rc.1 · Supervised release candidate · Earlier builds tested on one ILCE-7M4. See [review and open tests](docs/PROJECT-STATUS.md#010-rc1).** Control internal movie recording on one ILCE-7M4 per connection over a shared access point. No desktop bridge, media download or live view. This is a hardware evaluation build. Keep physical controls within reach.

## First use

1. Download the **sony-alpha** artifact from a successful [build](https://github.com/Wiwaltill/companion-module-sony-alpha/actions). Extract the artifact ZIP once. Keep the .tgz intact.
2. In Companion 5.1 on the same Mac, open Modules → Import module package. Select the .tgz. Add Sony → Alpha Cameras and choose the imported version.
3. [Set up SSH](docs/SETUP.md) · [Deutsche Anleitung](docs/SETUP-DE.md). Review existing triggers before upgrading. The old movie control switch no longer blocks actions. Validate both manual transitions using the [hardware checklist](docs/HARDWARE-TEST.md).
4. Use the smart preset for a single camera or explicit Start and Stop for [group operation](docs/ATEM-INTEGRATION.md).

The module reads device identity and recording properties, polls, reconnects and exports 18 presets. The smart and timer presets show a local elapsed estimate marked ~. Only the test suite uses a simulator. There is no confirmed atomic start/stop on this body. A manual change between status read and button press could reverse the desired action. Avoid concurrent operators. Unknown readings block control. The operator confirmed a temperature warning on one ILCE-7M4. No confirmed card diagnostics, timecode, temperature in degrees, exposure control or frame synchronization.

[Status](docs/PROJECT-STATUS.md) · [Compatibility and variables](docs/COMPATIBILITY.md) · [Troubleshooting](docs/TROUBLESHOOTING.md) · [Research](docs/RESEARCH.md) · [Architecture](docs/ARCHITECTURE.md) · [Development](docs/TESTING.md) · [Roadmap](docs/ROADMAP.md) · [MIT](LICENSE)
