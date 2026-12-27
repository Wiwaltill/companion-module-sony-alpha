# Setup

Install the intact .tgz from the local Companion 5.1 Modules page using Import module package. Add a Sony Alpha Cameras connection per body.

Select Movie mode and fit a tested card. Connect Mac and cameras to the same WPA2/WPA3 access point with client isolation off. Reserve separate addresses. Check Wi-Fi → Display Wi-Fi Info. Enable Remote Shoot Function and Access Authentication. Close other controllers. Copy the user, password and SHA256 fingerprint from Network Option → Access Authen. Info into the matching connection. Use a bare IP or hostname. Save and check the reported model.

Avoid triggering actions during the manual checks in [Hardware test](HARDWARE-TEST.md). The defaults poll every second and time out after eight seconds. Reconnect starts at two seconds and backs off up to a minute. Disconnect suspends it until Connect, Reconnect or reconfiguration. Repeat validation after firmware or camera changes.
