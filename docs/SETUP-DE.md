# Sony α7 IV am Mac einrichten

## Kamera und Netzwerk

Zuerst nur eine Kamera testen. Firmwareversion und Companion-Version aufschreiben. Die Bezeichnungen folgen der [deutschen Sony-Hilfe](https://helpguide.sony.net/ilc/2110/v1/de/print.html). Ältere Firmware kann „PC-Fernbedienung“ anzeigen. Fehlen die Angaben zur Zugriffsauthentifizierung oder der Fingerabdruck, hier anhalten. Der Build unterstützt den älteren Kopplungsweg nicht.

1. Videomodus wählen, geeignete Speicherkarte mit freiem Platz einlegen, Stromversorgung prüfen. Eine kurze lokale Testaufnahme machen und abspielen.
2. Mac und beide Kameras mit demselben WPA2- oder WPA3-Zugangspunkt verbinden. Kein Gastnetz mit Geräteisolierung verwenden. An jeder Kamera **MENU → Netzwerk → Wi-Fi → Zugriffspkt.-Einstlg.** öffnen, WLAN auswählen und WLAN-Passwort eingeben. **Wi-Fi-Verbindung → Ein** setzen.
3. Unter **Netzwerk → Wi-Fi → Wi-Fi-Infos anzeigen** die IP-Adresse notieren. Im Router möglichst je Kamera eine DHCP-Reservierung einrichten. IP und Kameranamen eindeutig zuordnen.
4. **Netzwerk → Netzwerkoption → ZugrAuthent.Einstlg. → Zugriffsauthentif. → Ein**. Unter **Netzwerkoption → ZugriffAuthent.-Infos** Benutzername, Passwort und Fingerabdruck am Gerät ablesen. Das Kamerapasswort ist vom WLAN-Passwort unabhängig. Diese Daten privat halten.
5. **Netzwerk → Verb./FB-Aufn. → Fernb.-Aufn.-Funkt. → Fernbed.-Aufn. → Ein**. Imaging Edge Remote und andere Fernsteuerungen schließen. Wi-Fi Direct wird nicht benötigt.

## Modul installieren

1. Companion auf dem Mac starten, lokale Weboberfläche öffnen und die bestehende Konfiguration sichern. Bei einem GitHub-Artefakt nur die äußere ZIP entpacken. Falls Safari die .tgz entpackt, automatisches Öffnen deaktivieren und erneut herunterladen.
2. Unter **Modules → Import module package** die Datei **sony-alpha-0.1.0-rc.1.tgz** auswählen. Für einen lokalen Build liegt sie direkt im Projektordner. Node.js und ein separates Hilfsprogramm sind für den Import nicht erforderlich.
3. Unter **Connections → Add connection** nach Sony Alpha suchen, **Sony / Alpha Cameras** und die importierte Version auswählen. Instanzlabel **sony1** vergeben. Camera name benennt die Kamera für die Anzeige.
4. Adresse ohne Protokollpräfix, Benutzername, Kamerapasswort und Fingerabdruck mit oder ohne SHA256: eintragen. Automatische Wiederverbindung aktiviert lassen. Aufnahmeaktionen sind bei unterstützter Kamera und bekanntem Status automatisch verfügbar. Vor dem Update bestehende Auslöser prüfen, da die bisherige Sperre entfällt. Speichern.
5. Bei fehlender Verbindung den Zugriff von Companion auf das lokale Netzwerk in macOS prüfen. Bei abweichendem Fingerabdruck Adresse und Gerät erneut vergleichen. Niemals einen fremden Schlüssel übernehmen. Bei Fehlern Firmware und genaue Fehlermeldung ohne Zugangsdaten notieren.

## Anzeigen prüfen und Tasten anlegen

1. In den Variablen von sony1 Modell und Firmware kontrollieren. Für Diagnosewerte **Show raw variables (\_raw)** in den Verbindungseinstellungen aktivieren und speichern. Die fünf Rohwerte sind ab dev.8 standardmäßig ausgeblendet. Bei bestehenden Tasten oder Ausdrücken mit Rohwerten die Option eingeschaltet lassen. Die Anzeige $(sony1:recording_raw) bei Ruhe, manueller Aufnahme und nach dem Stoppen prüfen. Erwartet wird **0 → 1 → 0**. Bei Abweichung, „unknown“ oder späteren widersprüchlichen Anzeigen keine Aufnahmeaktionen auslösen.
2. **Presets → Sony Alpha → Combined Controls → smart** auf eine freie Taste ziehen. Einmal starten, die Bestätigung am Kameradisplay abwarten. Zum Stoppen zweimal auf derselben Taste im Abstand von etwa einer Sekunde drücken. Nach fünf Sekunden verfällt die Rückfrage.
3. Zweite Verbindung als **sony2** mit eigenen Zugangsdaten anlegen. Den vollständigen Einzeltest wiederholen. Keine Verbindungen mit identischer Kamera parallel betreiben.
4. Auf einer freien Taste unter den Aktionen beim Drücken zweimal **Start Recording** wählen, je einmal für sony1 und sony2. Ohne Verzögerung parallel ausführen. Für eine separate Stopptaste beide **Stop Recording** hinter einer gemeinsamen Bestätigung anordnen. Diese Einzelaktionen stoppen sofort. Details in [ATEM-Integration](ATEM-INTEGRATION.md).
5. Vor einem Einsatz beide Dateien auf den Speicherkarten kontrollieren. Die Auslösung über WLAN ist nicht bildgenau. Keine gleichzeitige manuelle Bedienung während eines Befehls. Bei Timeout zuerst am Display nachsehen.

[Checkliste für den Praxistest](HARDWARE-TEST.md)

## Akku und Restzeit ab dev.3

Das neue Paket bei gestoppter Aufnahme importieren und bei der bestehenden Verbindung die Version 0.1.0-rc.1 wählen. Unter **Card for remaining time and warning** den tatsächlich genutzten Slot wählen. Standard ist Slot 1. Die Option Auto folgt dem gemeldeten Videoziel. Bei paralleler Aufnahme gilt die kürzere der beiden bekannten Restzeiten. Fehlt das Ziel, bleibt die automatische Anzeige auf unknown.

Unter **Presets → Sony Alpha → Camera Status** die Tasten **battery** und **remaining** auf freie Plätze ziehen. Die gelben Warnungen greifen unter 20 Prozent und unter 10 Minuten. Die Grenzen lassen sich in den Feedbacks ändern. Bei unbekannten Werten erscheint keine Warnung.

Akkustand und Restzeit mit der Kamera vor und nach einem zweiminütigen Testclip vergleichen. Die Zuordnung von Sekunden zur α7 IV ist noch zu prüfen. Null kann auch bei fehlender Karte erscheinen.

## Test der Statusanzeigen ab dev.4

Bei gestoppter Aufnahme unter **Camera Status** die Presets **slot**, **power** und **thermal** hinzufügen. Die neuen Anzeigen sind vorläufig. Bleibt ein Wert unbekannt, die vier Diagnosevariablen mit der Endung _raw für Karte, Stromquelle, Akkustufe und Temperatur prüfen.

1. Videoziel an der Kamera ablesen. Falls zwei Karten verfügbar sind, im Leerlauf zwischen Slot 1 und 2 wechseln und anschließend die ursprüngliche Einstellung wiederherstellen. Mit active_card_slot vergleichen. Die Zielauswahl belegt keinen tatsächlichen Schreibvorgang.
2. Mit eingesetztem Akku zunächst im Akkubetrieb und dann mit geeigneter externer Stromversorgung vergleichen. power_source und external_power prüfen. Eine aktivierte USB-Option allein liefert keinen Nachweis.
3. Im normalen Betrieb temperature_status prüfen. unknown bedeutet fehlende Überwachung. Keine Überhitzung provozieren. Warnungen auf dem Kameradisplay haben Vorrang.

## Aufnahmetimer ab dev.6

1. Bei gestoppter Aufnahme das Paket importieren und die neue Version in der bestehenden Verbindung auswählen.
2. Unter **Combined Controls** das Preset **smart** neu auf eine freie Taste ziehen. Bereits platzierte Tasten behalten ihr Layout. Für eine reine Anzeige unter **Recording Controls** das Preset **timer** verwenden.
3. Im Standby erscheint auf der Timer-Taste 00:00:00. Nach einem bestätigten Start erscheint beispielsweise ~00:01:23. Das Zeichen ~ kennzeichnet eine lokale Schätzung ab der ersten aktiven Statusmeldung. Der Timer misst die laufende Sitzung, keine exakte Dateidauer.
4. Eine Minute aufnehmen und mit dem Kameradisplay vergleichen. Bei manueller Bedienung kann die Anzeige durch das Abfrageintervall verzögert sein. Nach bestätigtem Stopp muss sie auf null springen. Auch direkt an der Kamera testen.
5. Bei Verbindungsverlust wird die Dauer verworfen. Bei Wiederverbindung in eine laufende Aufnahme erscheint REC mit unknown bis zum nächsten beobachteten Stopp und Neustart.

## Prüfung von RC 1

Companion-Konfiguration sichern und das bisherige Paket für die Rückkehr auf dev.8 aufbewahren. Automatische Auslöser während des Tests deaktivieren.

1. Nach bestätigtem Start sofort die separate Stopptaste drücken. Einen einzelnen Clip auf der Karte prüfen.
2. Smart-Taste und Doppelbefehle testen. Nach Ablauf der fünf Sekunden muss die Stopptaste im Smart-Preset erneut bestätigt werden.
3. WLAN während einer Testaufnahme kurz trennen. Nach Wiederverbindung REC und die durchgehende Datei prüfen. Die Kamera bei Bedarf direkt bedienen.
4. Eine Probe in geplanter Veranstaltungslänge durchführen. Firmware, Companion-Version und Abweichungen ohne Zugangsdaten protokollieren.
