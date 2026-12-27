# Feasibility review · 2026-12-27

## Host

[Development guide](https://companion.free/for-developers/module-development/home/),
[setup](https://companion.free/for-developers/module-development/module-setup/),
[TS template](https://github.com/bitfocus/companion-module-template-ts/tree/2fafd2998a7ad4619a79e62ac990649c296ad4f3)
and [base](https://github.com/bitfocus/companion-module-base) point to the schema-based module API.
Use MIT source, base 2.1.3, Node 26 and official tools. Companion
[5.1.0](https://github.com/bitfocus/companion/blob/v5.1.0/companion/package.json)
uses host 1.2.1 and Node 26. The [local import UI](https://github.com/bitfocus/companion/blob/v5.1.0/webui/src/Modules/ImportCustomModule.tsx)
accepts a .tgz module. Installed Mac app is 5.1.5. Verify real loading on both.
Requests [1942](https://github.com/bitfocus/companion-module-requests/issues/1942)
and [1936](https://github.com/bitfocus/companion-module-requests/issues/1936)
concern PTP 3 and SDK controls including professional cameras. No verified drop-in Alpha IV authenticated Wi-Fi Companion implementation identified.

## Sony

[Remote Shoot Function](https://helpguide.sony.net/ilc/2110/v1/en/contents/TP1000656591.html)
documents USB and infrastructure Wi-Fi computer control with access authentication and SSH.
[IPsec](https://helpguide.sony.net/ilc/2110/v1/en/contents/TP1000656625.html)
is unavailable from firmware 5.01. Legacy pairing and direct Wi-Fi are outside this build.
[Remote Command](https://support.d-imaging.sony.co.jp/app/cameraremotecommand/en/)
extends PTP. Both it and the proprietary [SDK](https://support.d-imaging.sony.co.jp/app/sdk/en/)
list ILCE-7M4. Neither public overview establishes model-specific wired Ethernet, movie controls, parallel sessions or status semantics over WLAN.
SDK macOS support alone does not establish an arm64 redistributable Companion build. No terms accepted.
If interoperability fails, supply (where permitted) the Camera Remote Command protocol reference, supported commands/properties table for ILCE-7M4 and network authentication guide. For a native fallback we need the macOS Camera Remote SDK archive, API reference, platform matrix and redistribution terms. Check signing, arm64 slices and process teardown before adoption.

## Experimental wire profile

[alpha2go protocol](https://github.com/Knallli/alpha2go/blob/02883425c9445c653b2950210187cdd1547320c2/docs/protocol.md)
and [packet implementation](https://github.com/Knallli/alpha2go/tree/02883425c9445c653b2950210187cdd1547320c2/ptpip)
document a6700 firmware 2.00, SSH 22 pinned SHA256, keyboard-interactive, two localhost:15740 channels, PTP/IP, Sony SDIO 0x12c, 9209 full properties and 9207 D2C8 press/release. Apache-2.0 Go, unsuitable as a direct TS dependency.
[alpha-fairy](https://github.com/frank26080115/alpha-fairy/tree/fd1f2989f952a77d01cdb23b788058c39f091c89/arduino_workspace/libraries/PtpIpCamera)
(MIT embedded C++, A7M4 explicitly untested) checks D21D nonzero.
[libgphoto2](https://github.com/gphoto/libgphoto2/tree/master/camlibs/ptp2)
(LGPL native C) identifies D21D and D2C8 in ptp.h. Its config.c sends individual button values. No proven idempotent start or stop found.
Use only binary 0/1 readings, reject other values, require manual validation before enabling the toggle pair. Verify transitions, control lists, battery 5001 units, SSH behavior and two independent cameras on hardware. No vendor code included.
Use [ssh2](https://github.com/mscdex/ssh2) (MIT, JS with separate TS declarations and optional accelerators) for authenticated transport only. Review dependency updates and test on each runtime. Never downgrade to plaintext.

[Companion 5.1.0 integration fixtures](https://github.com/bitfocus/companion/blob/v5.1.0/companion/test/integration/modules/fixture-versions.json)
include base 2.1.3 on Node 26. The [German manual](https://helpguide.sony.net/ilc/2110/v1/de/print.html) describes pairing for access authentication off. This module exclusively uses access authentication on.

## Battery and movie capacity · 2026-12-27

[libgphoto2 ptp.h](https://github.com/gphoto/libgphoto2/blob/master/camlibs/ptp2/ptp.h) maps D218 to battery and D24A/D258 to shooting time. D249/D257 count stills. [A6300 observations](https://github.com/Indukto/sony-liveview-usb) describe signed battery percentages. The public alpha2go a6700 fixture decodes D218 as 57 and D24A as zero, with no D258. The [SDK reference mirror](https://www.scribd.com/document/846150304/Camera-Remote-SDK-API-Reference-v1-12-00) describes MediaSLOT1/2 RemainingTime in seconds. Applying SDK units to raw PTP is provisional pending ILCE-7M4 display comparison. Suppress 0xFFFFFFFF conservatively. Zero alone cannot distinguish absent and full cards.

## Movie destination, power and thermal signals · 2026-12-27

The MIT-licensed [property mapping](https://github.com/mikefsq/ptp/blob/0fe3c68516f8c0fe89c963437bbc385d68620b25/sony/props_gen.go) and [SDK enum catalog](https://github.com/mikefsq/ptp/blob/0fe3c68516f8c0fe89c963437bbc385d68620b25/sony/values_gen.go) provide cross-model evidence. The following raw mappings require verification on ILCE-7M4 over Wi-Fi.

- D160 Movie_RecordingMedia with CrRecordingMediaMovie selects slot 1, 2 or simultaneous (257). D15F applies to stills. Destination does not prove a file is being written or that relay transitions are reported.
- D03A PowerSource reports DC, battery or PoE. D20E BatteryLevel has explicit SDK supply indicators 65536–65541. Smaller battery bar counts alone cannot rule out external power. Some bodies expose only an 8-bit D20E, which cannot carry these SDK values. D150 is a preference. No charging or connected-cable inference.
- D251 DeviceOverheatingState uses SDK stages 0, 1, 2. The public alpha2go a6700 sample contains D251=0 and D20E=6, with no D160 or D03A. No Celsius reading or firmware-specific trip point inferred.

An operator comparison on one ILCE-7M4 showed D20E 15 with USB-C connected and 7 disconnected at the same indicated charge. Use only these two observations when D03A is absent. This is a connection indicator, not proof of charging, delivered power or a general bit encoding.

## Elapsed recording time

The [Sony TC/UB guide](https://helpguide.sony.net/ilc/2110/v1/en/contents/TP1000649030.html) documents preset and free-running timecode. Neither establishes the current clip's duration. No verified ILCE-7M4 live elapsed movie duration was found in the [PTP property catalog](https://github.com/mikefsq/ptp/blob/0fe3c68516f8c0fe89c963437bbc385d68620b25/sony/props_gen.go) or [libgphoto2 definitions](https://github.com/gphoto/libgphoto2/blob/master/camlibs/ptp2/ptp.h). Card capacity and interval movie duration serve different purposes. Use local monotonic elapsed time only after an observed recording transition.
