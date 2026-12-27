# Compatibility

| Scope                                             | Documented              | Implemented               | Mock / automated           | Physical test                              |
| ------------------------------------------------- | ----------------------- | ------------------------- | -------------------------- | ------------------------------------------ |
| Companion 5.1.0 Node 26                           | Host and template       | Yes                       | Host wrapper and package   | UI pending                                 |
| ILCE-7M4 via AP                                   | Sony remote shooting    | Experimental SSH + PTP/IP | Local SSH fixture          | One body passed                            |
| Status and movie control                          | Cross-model evidence    | Gated                     | Synthetic and controller   | Manual status and remote start/stop passed |
| Smart Recording                                   | Module behavior         | Yes                       | Controller timers          | Start, expiry and confirmed stop passed    |
| Recording timer                                   | Local estimate          | Yes                       | Timer and module tests     | Start, counting and reset on stop passed   |
| Optional raw variables                            | Connection settings     | Yes                       | Module tests               | Show and hide confirmed in Companion       |
| Repeated Start and Stop                           | Module behavior         | Yes                       | Controller tests           | Passed at 3 s and in rapid bursts of three |
| Disable and re-enable connection during recording | Module lifecycle        | Yes                       | Controller tests           | Continuous recording, REC restored         |
| MacBook Wi-Fi off for 15 seconds during recording | Auto reconnect          | Yes                       | Controller tests           | Continuous recording, REC auto-restored    |
| Movie destination                                 | D160                    | Implemented               | Decoder and feedback tests | Slot and remaining time followed selection |
| Simultaneous movie destination                    | D160                    | Implemented               | Controller tests           | Both slots and shorter time confirmed      |
| Thermal warnings                                  | Cross-model mappings    | Experimental              | Synthetic and controller   | Warning confirmed on one ILCE-7M4          |
| External power indication                         | ILCE-7M4 fallback       | Experimental              | Decoder and feedback tests | USB-C connect and disconnect passed        |
| Two bodies                                        | Independent connections | Yes                       | Two clients                | Unknown                                    |
| Battery                                           | D218 or 5001            | Conditional               | Decoder                    | Display matched at 91%                     |
| Remaining time                                    | D24A and D258           | Experimental              | Decoder and feedback tests | Both slots matched. Live updates confirmed |
| USB, Ethernet, legacy pairing                     | Outside target          | Unsupported               | None                       | None                                       |
| Other bodies, lens control, storage               | Model dependent         | Unsupported               | None                       | None                                       |

## Variables

Variables ending in `_raw` are hidden by default. Enable **Show raw variables (\_raw)** per connection to expose them. Existing references require this option after upgrading.

All camera-derived fields are experimental on ILCE-7M4 only. Other models are rejected. Use $(sony1:recording_status) for example.

| ID                                                                                             | Type and unit or values                          | On loss                      |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------ | ---------------------------- |
| connected                                                                                      | boolean                                          | false                        |
| connection_status                                                                              | string, offline / connecting / connected / error | error or offline             |
| camera_name, ip_address                                                                        | configured text, address may be a hostname       | retained                     |
| camera_model, camera_serial, firmware_version                                                  | device strings                                   | unknown                      |
| last_update                                                                                    | ISO UTC string, empty until a sample             | last sample                  |
| last_error                                                                                     | sanitized string, empty when clear               | reason until next attempt    |
| recording                                                                                      | boolean or string unknown                        | unknown                      |
| recording_status                                                                               | string active / inactive / unknown               | unknown                      |
| recording_time                                                                                 | ~HH:MM:SS estimate, 00:00:00 idle or unknown     | unknown                      |
| recording_time_seconds                                                                         | estimated seconds, 0 idle or unknown             | unknown                      |
| recording_time_source                                                                          | estimated, idle or unknown                       | unknown                      |
| recording_raw                                                                                  | numeric D21D or unknown                          | unknown                      |
| recording_available                                                                            | boolean, experimental control gate only          | false                        |
| recording_pending                                                                              | boolean                                          | false                        |
| battery                                                                                        | 0–100 percent when supplied, otherwise unknown   | unknown                      |
| battery_display                                                                                | text with percent sign                           | unknown                      |
| remaining_slot                                                                                 | 1, 2, both or unknown                            | fixed retained, auto unknown |
| active_card_slot                                                                               | reported movie destination 1, 2, both or unknown | unknown                      |
| power_source                                                                                   | battery, dc, poe, external or unknown            | unknown                      |
| external_power, temperature_warning, overheating                                               | boolean or unknown, warning includes overheating | unknown                      |
| temperature_status                                                                             | normal, warning, overheating or unknown          | unknown                      |
| movie_slot_raw, power_source_raw, battery_level_raw, temperature_raw                           | numeric D160, D03A, D20E, D251 or unknown        | unknown                      |
| remaining_time, card_slot_1_remaining_time, card_slot_2_remaining_time                         | selected or individual movie capacity, HH:MM:SS  | unknown                      |
| remaining_time_seconds, card_slot_1_remaining_time_seconds, card_slot_2_remaining_time_seconds | numeric seconds                                  | unknown                      |

Availability cannot guarantee card readiness. Unknown battery never triggers a low threshold. Recording time is a local estimate, not the clip metadata.
