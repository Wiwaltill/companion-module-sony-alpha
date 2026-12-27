# Troubleshooting

| Observation                     | Response                                                                                                                                      |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Import disabled                 | Open Companion locally on the host. Select the .tgz inside the artifact ZIP.                                                                  |
| Bad config                      | Supply all four connection inputs. Include the SHA256 prefix.                                                                                 |
| Fingerprint mismatch            | Check DHCP assignment and the physical device. Re-enter its verified key only.                                                                |
| Authentication failed           | Check Access Authentication and user/password on the body. Correct them before reconnecting.                                                  |
| SSH timeout or channel rejected | Check power, AP isolation, local network permissions, firmware and Remote Shoot Function. Quit competing clients.                             |
| Camera busy                     | Wait for card operations to finish and close playback or menus.                                                                               |
| Unexpected data or PTP response | Save the numeric code and firmware. Disconnect and leave control disabled pending protocol review.                                            |
| Locked or unknown               | Inspect recording_raw during manual operation. Missing capability flags also block writes.                                                    |
| Recording unconfirmed           | Check physical tally first. Verify Movie mode, compatible writable card, space, temperature, power and camera warnings. Do not retry blindly. |

Missing, slow and full media can look identical remotely. The module cannot identify the precise cause. Stop testing when the camera shows a thermal warning. Debug logging records state changes only. Redact network details and serials when sharing diagnostics.
