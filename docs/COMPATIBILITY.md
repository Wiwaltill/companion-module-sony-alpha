# Compatibility

| Scope                                                   | Documented              | Implemented               | Mock / automated           | Physical test                              |
| ------------------------------------------------------- | ----------------------- | ------------------------- | -------------------------- | ------------------------------------------ |
| Companion 5.1.0 Node 26                                 | Host and template       | Yes                       | Host wrapper and package   | UI pending                                 |
| ILCE-7M4 via AP                                         | Sony remote shooting    | Experimental SSH + PTP/IP | Local SSH fixture          | One body passed                            |
| Status and movie control                                | Cross-model evidence    | Gated                     | Synthetic and controller   | Manual status and remote start/stop passed |
| Smart Recording                                         | Module behavior         | Yes                       | Controller timers          | Start, expiry and confirmed stop passed    |
| Repeated Start and Stop                                 | Module behavior         | Yes                       | Controller tests           | Passed at 3 s and in rapid bursts of three |
| Disable and re-enable connection during recording       | Module lifecycle        | Yes                       | Controller tests           | Continuous recording, REC restored         |
| MacBook Wi-Fi off for 15 seconds during recording       | Auto reconnect          | Yes                       | Controller tests           | Continuous recording, REC auto-restored    |
| Two bodies                                              | Independent connections | Yes                       | Two clients                | Unknown                                    |
| Battery                                                 | D218 or 5001            | Conditional               | Decoder                    | Unknown                                    |
| Remaining time                                          | D24A and D258           | Experimental              | Decoder and feedback tests | Pending                                    |
| USB, Ethernet, legacy pairing                           | Outside target          | Unsupported               | None                       | None                                       |
| Other bodies, lens control, storage, timer, temperature | Model dependent         | Unsupported               | None                       | None                                       |

## Variables

All camera-derived fields are experimental on ILCE-7M4 only. Other models are rejected. Use $(sony1:recording_status) for example.

| ID                                                                                             | Type and unit or values                                | On loss                   |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------- |
| connected                                                                                      | boolean                                                | false                     |
| connection_status                                                                              | string, offline / connecting / connected / error       | error or offline          |
| camera_name, ip_address                                                                        | configured text, address may be a hostname             | retained                  |
| camera_model, camera_serial, firmware_version                                                  | device strings                                         | unknown                   |
| last_update                                                                                    | ISO UTC string, empty until a sample                   | last sample               |
| last_error                                                                                     | sanitized string, empty when clear                     | reason until next attempt |
| recording                                                                                      | boolean or string unknown                              | unknown                   |
| recording_status                                                                               | string active / inactive / unknown                     | unknown                   |
| recording_raw                                                                                  | numeric D21D or unknown                                | unknown                   |
| recording_available                                                                            | boolean, experimental control gate only                | false                     |
| recording_pending                                                                              | boolean                                                | false                     |
| battery                                                                                        | 0–100 assumed percent when supplied, otherwise unknown | unknown                   |
| battery_display                                                                                | text with percent sign                                 | unknown                   |
| remaining_slot                                                                                 | manually selected slot 1 or 2                          | retained                  |
| remaining_time, card_slot_1_remaining_time, card_slot_2_remaining_time                         | selected or individual movie capacity, HH:MM:SS        | unknown                   |
| remaining_time_seconds, card_slot_1_remaining_time_seconds, card_slot_2_remaining_time_seconds | numeric seconds, provisional units                     | unknown                   |

Availability cannot guarantee card readiness. Unknown battery never triggers a low threshold. No estimated recording duration.
