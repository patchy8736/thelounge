<h1 align="center">
	<img
		width="300"
		alt="The Lounge"
		src="https://github.com/thelounge/thelounge/blob/master/client/public/img/logo-vertical-transparent-bg.svg?sanitize=true">
</h1>

<h3 align="center">
	Moderner, selbst gehosteter Web-IRC-Client — mit FiSH-Verschlüsselung, DH1080-Key-Exchange, FTP-Invites und mehr
</h3>

<p align="center">
	<strong>
		<a href="https://thelounge.chat/">Upstream-Website</a>
		•
		<a href="https://thelounge.chat/docs">Upstream-Docs</a>
		•
		<a href="https://github.com/patchy8736/thelounge/pkgs/container/thelounge">Docker</a>
	</strong>
</p>

<p align="center">
	<a href="https://github.com/patchy8736/thelounge/actions"><img
		alt="Build Status"
		src="https://github.com/patchy8736/thelounge/workflows/Build/badge.svg"></a>
</p>

<p align="center">
	<img src="https://raw.githubusercontent.com/thelounge/thelounge.github.io/master/img/thelounge-screenshot.png" width="550">
</p>

<p align="center">
	<strong>🇬🇧 <a href="README.md">English</a></strong>
</p>

---

## Über diesen Fork

Dies ist ein Fork von [The Lounge](https://github.com/thelounge/thelounge) (`@lordbex/thelounge`), der dem modernen, selbst gehosteten Web-Client eine Reihe klassischer IRC-Power-User-Funktionen hinzufügt:

- 🔐 **FiSH-Verschlüsselung (Blowfish)** für Channels und private Querys — ECB **und** CBC-Modus, kompatibel mit mIRC, HexChat, WeeChat und anderen FiSH-Clients.
- 🤝 **DH1080-Key-Exchange** — handelt automatisch einen gemeinsamen Blowfish-Schlüssel mit einem anderen User direkt in der PN aus, ohne dass Schlüssel manuell ausgetauscht werden müssen.
- 📁 **FTP-Invites** — sendet FTP-`SITE INVITE`-Befehle direkt aus IRC an deinen FTP-Server, optional automatisch beim Verbinden.
- 🌍 **Zeichensatz pro Nick** — dekodiert Nachrichten einzelner User mit einem bestimmten Zeichensatz (utf8, latin1, cp1252, …).
- 🌈 **Rainbow-Text** und zusätzliche Komfort-Befehle (`/rainbow`/`/rgb`, `/mute`, `/unmute`).
- 🎯 **Request-Pattern und Request-Command-Buttons** — ein Regex pro Netzwerk matcht Request-Zeilen und fügt Ein-Klick-Buttons `reqfilled`/`reqdel`/`reqwipe` hinzu.
- 🔇 **Channel-Mute und User-Mute pro Channel** — einen ganzen Channel/eine Query/das Netzwerk oder nur die Erwähnungen eines Users in einem Channel stummschalten, per Befehl oder Kontextmenü.
- ↔️ **Ziehbare Sidebar- und Userlist-Splitter** — Panels ohne Custom CSS in der Breite anpassen; Breiten werden pro Browser gespeichert, Doppelklick setzt auf den Theme-Standard zurück.
- ⚙️ **Optionaler Tab „Network settings“** — zeigt einen Eintrag „Network settings“ am Ende der Channel-Liste jedes Netzwerks.
- 📋 **Copy on select** — kopiert Mausauswahlen in Nachrichten und im angezeigten Channel-Topic automatisch.
- 🗄️ **Custom retention policy** — Cleanup-Regeln pro Channel/Query, die die globale Storage Policy überschreiben.

Alles, was The Lounge bereits bietet, bleibt erhalten. FiSH/DH1080 (`fish`), FTP-Invites (`ftpInvite`), Zeichensatz pro Nick (`encoding`) und die globale SQLite-`storagePolicy` werden in der Server-`config.js` konfiguriert; Request-Pattern, Mutes, Splitter, der Tab „Network settings“, Copy on select und Custom retention policies werden pro Netzwerk oder pro Client konfiguriert und sind keine Schalter in der Server-Konfiguration.

> ⚠️ **Sicherheitshinweis:** FiSH/Blowfish und DH1080 sind alte IRC-Verfahren. Insbesondere DH1080 **authentifiziert das Gegenüber nicht** und ist daher anfällig für Man-in-the-Middle-Angriffe. Betrachte diese Funktionen als Verschleierung / einfachen Schutz gegen passive Mitleser, **nicht** als starke Ende-zu-Ende-Verschlüsselung.

## Funktionsüberblick (Upstream)

- **Moderne Features für IRC.** Push-Benachrichtigungen, Link-Vorschauen, Markierungen für neue Nachrichten und mehr bringen IRC ins 21. Jahrhundert.
- **Immer verbunden.** Bleibt mit den IRC-Servern verbunden, auch wenn du offline bist.
- **Plattformübergreifend.** Egal welches Betriebssystem — es läuft überall, wo Node.js läuft.
- **Responsive Oberfläche.** Funktioniert flüssig auf Desktop, Smartphone und Tablet.
- **Synchronisiertes Erlebnis.** Mach genau dort weiter, wo du aufgehört hast — auf jedem Gerät.

Mehr zur Basis-Konfiguration, Nutzung und den Features von The Lounge findest du auf der [Upstream-Website](https://thelounge.chat).

The Lounge ist der offizielle, von der Community gepflegte Fork von [Shout](https://github.com/erming/shout) von [Mattias Erming](https://github.com/erming).

## 🔐 FiSH-Verschlüsselung (Blowfish)

FiSH verschlüsselt den _Nachrichtentext_ von Channel- und Query-Nachrichten mit Blowfish, kodiert im klassischen FiSH-Base64-Alphabet, sodass es mit traditionellen IRC-Clients zusammenarbeitet.

### Modi

| Modus   | Hinweise                                                                                  |
| ------- | ----------------------------------------------------------------------------------------- |
| **ECB** | Standard. Maximale Kompatibilität mit alten Clients. Schwächer (kein IV).                 |
| **CBC** | Empfohlen. Nutzt pro Nachricht einen zufälligen IV. Beide Seiten müssen ihn unterstützen. |

### Befehl `/blow`

```text
/blow                      Aktuellen Schlüsselstatus für diesen Channel/diese Query anzeigen
/blow <key>                Schlüssel setzen (Standard: ECB-Modus)
/blow <key> ecb            Schlüssel setzen und ECB-Modus erzwingen
/blow <key> cbc            Schlüssel setzen und CBC-Modus erzwingen
/blow off                  Schlüssel für diesen Channel/diese Query löschen
/blow clear                Alias für /blow off
```

Der Schlüssel wird pro Ziel (Channel-Name oder Nick) gespeichert und übersteht Neustarts. Ausgehende Nachrichten werden automatisch verschlüsselt, eingehende verschlüsselte Nachrichten bei vorhandenem Schlüssel transparent entschlüsselt.

### Schlüssel in der Oberfläche konfigurieren

Öffne **Netzwerk-Einstellungen → FiSH (Blowfish)**. Dort kannst du festlegen:

- **Globaler Schlüssel + Modus** — ein Standardschlüssel für das gesamte Netzwerk.
- **Schlüssel pro Channel / pro User** — eine Tabelle mit `#channel`- oder `nick`-Einträgen → Schlüssel → Modus.
- **Ausschlüsse** — eine optionale Liste von Channels oder Nicks, die von der globalen Schlüsselverschlüsselung ausgenommen sind, einer pro Zeile; Wildcards `*` und `?` werden unterstützt.

### Funktion aktivieren

In der Server-`config.js`:

```js
fish: {
    enabled: true,
    allowKeyExchange: true,
},
```

Ist `fish.enabled` auf `false` gesetzt, wird der FiSH-Bereich in der Oberfläche ausgeblendet, der Befehl `/blow` abgelehnt und sämtliche Ver-/Entschlüsselungsschritte übersprungen.

## 🤝 DH1080-Key-Exchange (in der privaten Nachricht)

Statt einen Blowfish-Schlüssel außerhalb von IRC auszutauschen, kannst du ihn mit dem **DH1080**-Diffie-Hellman-Verfahren automatisch mit einem anderen User aushandeln. Es ist dasselbe Standardverfahren wie in WeeChats `fish.py`, mIRC-FiSH usw. und funktioniert daher clientübergreifend.

### Befehl `/keyexchange`

```text
/keyexchange <nick>            Key-Exchange mit <nick> starten (ECB-Modus)
/keyexchange ecb <nick>        Exchange starten, ECB-Modus anfragen
/keyexchange cbc <nick>        Exchange starten, CBC-Modus anfragen
/ke <nick>                     Kurz-Alias für /keyexchange
```

### Ablauf

1. Du führst `/ke <nick>` aus (optional mit Modus). Der Client erzeugt ein DH-Schlüsselpaar und sendet eine `DH1080_INIT`-Notice an den anderen User.
2. Dessen Client antwortet mit `DH1080_FINISH` inklusive seines öffentlichen Schlüssels.
3. Beide Seiten leiten dasselbe gemeinsame Geheimnis ab, das zum Blowfish-Schlüssel deiner privaten Query mit diesem Nick wird — automatisch, ohne Kopieren und Einfügen.
4. Die rohen `DH1080_INIT`-/`DH1080_FINISH`-Notices werden im Chat ausgeblendet; du siehst nur eine Bestätigung.
5. Kommt innerhalb von **2 Minuten** keine Antwort, läuft der ausstehende Exchange ab und wird verworfen.

Der ausgehandelte Modus (ECB/CBC) wird auf beiden Seiten berücksichtigt — eine CBC-Anfrage hängt eine ` CBC`-Markierung an, die kompatible Clients verstehen.

### Voraussetzungen

- `fish.enabled: true` **und** `fish.allowKeyExchange: true` in der `config.js`.
- Eine aktive Verbindung zum IRC-Netzwerk.

> ⚠️ DH1080 prüft keine Identität. Wer deine Notices abfangen und umschreiben kann, kann sich in den Exchange einklinken. Setze es entsprechend bewusst ein.

## 📁 FTP-Invites

Sende FTP-`SITE INVITE`-Befehle direkt aus IRC an einen FTP-Server — praktisch für private File-Sharing-Channels, deren Zugang über eine FTP-Whitelist geregelt wird.

### Befehle

```text
/ftp status                Zeigt, ob FTP-Invites aktiv sind, und den konfigurierten Host
/ftp test                  Sendet einen Test-Invite für deinen eigenen aktuellen Nick
/ftpinvite                 Sendet einen FTP-Invite für deinen eigenen Nick
/ftpinvite <username>      Sendet einen FTP-Invite für einen bestimmten Benutzernamen
```

### Pro Netzwerk konfigurieren

Öffne **Netzwerk-Einstellungen → FTP Invite**, aktiviere es und setze:

- **FTP-Host**, **FTP-Port** (Standard 21)
- **FTP-Benutzername**, **FTP-Passwort**
- Schalter **FTP über explizites TLS (FTPS) verwenden**

Wenn aktiviert, kann der Client beim Verbinden auch automatisch einen Invite senden (vor dem Betreten der Channels).

### Funktion aktivieren

```js
ftpInvite: {
    enabled: true,
},
```

Ist es deaktiviert, wird der FTP-Bereich in der Oberfläche ausgeblendet und die Befehle `/ftp` / `/ftpinvite` werden abgelehnt.

## 🌍 Zeichensatz pro Nick

Manche User senden Nachrichten in einem anderen Zeichensatz als UTF-8. Du kannst die Dekodierung pro Nick überschreiben. Jeder von `iconv-lite` unterstützte Zeichensatz ist gültig.

### Befehle

```text
/encoding                      Listet alle konfigurierten Zeichensätze pro Nick auf
/encoding <nick>               Zeigt den aktuellen Zeichensatz für <nick>
/encoding <nick> <encoding>    Setzt einen Zeichensatz (z. B. utf8, latin1, cp1252, iso-8859-2, cp437)
/encoding <nick> auto          Setzt <nick> auf automatische Erkennung zurück
```

### Funktion aktivieren

```js
encoding: {
    enabled: true,
},
```

## 🌈 Rainbow-Text

```text
/rainbow <text>            Sendet <text> als bunten Regenbogen-IRC-Text
/rgb <text>                Alias für /rainbow
```

Der Schalter **Rainbow hotkey** in **Settings → General → Input** steuert die Tastenkombination `Ctrl+R`; `/rainbow` und `/rgb` funktionieren unabhängig davon.

## 🎯 Request-Pattern und Request-Command-Buttons

Die Request-Command-Buttons werden durch ein **Request-Pattern** pro Netzwerk gesteuert: ein optionaler regulärer Ausdruck, dessen erste Capture-Gruppe der Release-Name ist. Konfiguriere es im Bearbeiten-Formular des Netzwerks (**Network settings → Request pattern**); das Feld wird nur beim Bearbeiten eines bestehenden Netzwerks angezeigt. Ohne Pattern gibt es keine Request-Buttons für dieses Netzwerk — das alte fest codierte Format wurde entfernt, daher müssen auch Nutzer der ursprünglichen Seite ein Pattern setzen.

Wenn eine Nachrichtenzeile in einem Channel dem Pattern entspricht (nach Entfernen von IRC-Formatierungscodes), zeigt The Lounge drei Inline-Buttons an dieser Zeile:

- `reqfilled` — sendet `!reqfilled <Release-Name>`
- `reqdel` — sendet `!reqdel <Release-Name>`
- `reqwipe` — sendet `!reqwipe <Release-Name>`

Jeder Button fragt vor dem Senden nach einer Bestätigung. Buttons erscheinen nur in Channels (nicht in Querys oder der Netzwerk-Lobby) und matchen auch bereits geladenen Scrollback. Das Bearbeiten-Formular lehnt Patterns ab, die sich nicht kompilieren lassen; ein bereits gespeichertes ungültiges Pattern wird ignoriert und deaktiviert die Funktion still, statt das Rendern von Nachrichten zu brechen.

Beispiel-Patterns (erste Capture-Gruppe = Release-Name):

```text
^\[\s*\d+\.?\]\s+(.+?)\s+von\s+
^(?:\[REQUEST\]\s*::\s*)?\[\s*\d+\.?\]\s+(.+?)\s+von\s+
^\[\s*\d+\.?\]\s+(.+?)\s+by\s+
```

## 🔇 Channel-Mute und User-Mute

The Lounge unterscheidet zwei Arten von Mute:

- **Channel-Mute** unterdrückt Feedback für einen ganzen Channel, eine Query oder ein Netzwerk: Highlight-Darstellung, Erwähnungen und Benachrichtigungen werden unterdrückt, und die optionale Einstellung **Hide unread badges on muted channels** (Settings → Appearance) blendet zusätzlich den Unread-Zähler aus. Klicke mit der rechten Maustaste auf Channel, Query oder Netzwerk und wähle **Mute channel** / **Mute conversation** / **Mute network**, oder nutze `/mute` für das aktuelle Ziel und `/mute #chan ...` für offene Channels/Querys. Das Stummschalten der Netzwerk-Lobby schaltet das gesamte Netzwerk stumm; rückgängig mit `/unmute`.
- **User-Mute** gilt pro Channel und unterdrückt nur die Erwähnungen eines Users dort. Seine Nachrichten, Joins, Parts und Nick-Wechsel bleiben sichtbar, aber Erwähnungen erzeugen keine Highlight-Darstellung, keinen Benachrichtigungston, keine Desktop-Benachrichtigung und keinen Mentions-Eintrag. Private Querys von diesem User bleiben unberührt. Klicke mit der rechten Maustaste auf einen Nick in der Userliste oder einer Nachrichtenzeile und wähle **Mute** oder **Unmute**, oder nutze `/mute <nick>` und `/unmute <nick>`; `/mute list users` listet die stummgeschalteten User des aktuellen Channels auf. Nicks werden ohne Groß-/Kleinschreibung verglichen und du kannst dich nicht selbst stummschalten.

Channel-Mutes und User-Mutes sind unabhängig voneinander, serverseitig gespeichert und überstehen Neustarts. `/mute` und `/unmute` funktionieren auch im getrennten Zustand.

## ↔️ Größenänderbare Sidebar und Userlist

Auf dem Desktop hat jedes Panel einen ziehbaren Splitter an seiner inneren Kante: die rechte Kante der Sidebar und die linke Kante der Userlist. Ziehe mit der primären Maustaste, um die Breite live anzupassen. Die Breite beträgt mindestens 100px und höchstens die halbe Viewport-Breite; eine gezogene Breite überschreibt per Custom stylesheet gesetzte Panel-Breiten.

Die Breite jedes Panels wird pro Browser gespeichert (gerätelokal, nie serverseitig synchronisiert). Doppelklick auf einen Splitter setzt das Panel auf die Standardbreite des Themes zurück. Mobil bleiben die festen Slide-out-Panels ohne Splitter.

## ⚙️ Tab „Network settings“

Aktiviere **Network settings tab** in **Settings → Appearance → Layout**, damit am Ende der Channel-Liste jedes ausgeklappten Netzwerks ein Eintrag **Network settings** erscheint. Er öffnet das Konfigurationsformular dieses Netzwerks. Die Einstellung ist standardmäßig aus und clientseitig, keine Option in der Server-Konfiguration.

## 📋 Copy on select

Aktiviere **Copy on select** in **Settings → General → Input** (standardmäßig aus), um Mausauswahlen in der Chat-Nachrichtenliste und im angezeigten Channel-Topic automatisch zu kopieren. Kopiert wird mit derselben Formatierung wie beim manuellen Kopieren, inklusive Auswahlen über mehrere Nachrichten; Doppel- und Dreifachklick-Auswahlen zählen als Mausauswahlen.

Tastaturauswahlen, Textfelder (inklusive Chat-Eingabe und Topic-Editor), Sidebar, Userlist, Einstellungen und Rechtsklick-Interaktionen lösen kein Kopieren aus. Bei reinem HTTP wird der alte Copy-Fallback verwendet; blockiert der Browser den Clipboard-Zugriff, schlägt das Kopieren still fehl und die Auswahl bleibt erhalten. Die Einstellung wird wie andere reguläre Einstellungen zwischen Sitzungen synchronisiert und ist clientseitig, keine Option in der Server-Konfiguration.

## 🗄️ Custom retention policy

Eine **Custom retention policy** erlaubt Cleanup-Regeln für einen Channel oder eine Query, ohne die Server-Konfiguration zu bearbeiten; sie funktioniert auch für Ziele, die gerade nicht geöffnet sind. Sie ist nur verfügbar, wenn SQLite-Message-Storage für den angemeldeten User aktiv ist (und der Public-Modus aus ist); andernfalls wird der Menüeintrag ausgeblendet.

Klicke mit der rechten Maustaste auf einen Channel oder eine Query (oder nutze das Kontextmenü im Chat-Header) und wähle **Custom retention policy**. Das Popup bietet:

- **Enable cleanup** — wenn aus, ist dieses Ziel von jeglichem Cleanup ausgenommen.
- **Maximum age (days)** — eine positive ganze Zahl von Tagen.
- **Messages to delete** — **Status messages only** (away, back, join, part, mode, ctcp usw.) oder **Everything** (inklusive Nachrichten von Usern).

Das Popup ist mit der bestehenden Custom Policy vorbelegt, oder mit der globalen **Storage policy** aus `config.js`, wenn kein Override existiert. **Save** speichert immer einen expliziten Override, auch wenn die Werte der aktuellen globalen Policy entsprechen, und fixiert das Ziel gegen spätere Konfigurationsänderungen; **Cancel** verwirft Änderungen; **Use global policy** entfernt den Override und wird nur angezeigt, wenn einer existiert. Speichern kann bestehende Nachrichten dieses Ziels beim nächsten Cleanup-Lauf löschen — verkürzte Aufbewahrung wirkt also nicht sofort.

Vorrang und Persistenz:

- Eine Custom Policy ersetzt die globale Storage policy vollständig für ihr exaktes Netzwerk und ihren Channel-/Query-Namen (Groß-/Kleinschreibung egal). Eine deaktivierte Custom Policy befreit das Ziel vom Cleanup; eine aktivierte läuft auch dann, wenn globales Cleanup aus ist.
- Die globale Policy gilt für alle Ziele ohne Override. Ziele mit Override ignorieren spätere Änderungen der globalen Konfiguration, bis der Override entfernt wird.
- Policies werden in der User-Konfiguration gespeichert und überstehen Reloads, Neustarts, das Verlassen eines Channels, das Schließen einer Query und **Clear history** (Clear history löscht nur Nachrichten). Änderungen erreichen andere verbundene Sitzungen live.
- Policy-Speichern weckt den Cleaner asynchron für den nächsten Durchlauf; es löscht nicht synchron innerhalb der Speicher-Anfrage.

Globales Konfigurationsbeispiel:

```js
storagePolicy: {
    enabled: true,
    maxAgeDays: 7,
    deletionPolicy: "statusOnly", // oder "everything"
},
```

Der CLI-Cleanup-Befehl `thelounge storage clean [user]` (oder `node index storage clean [user]` beim Start aus dem Quellcode) berücksichtigt Custom Policies ebenfalls: er führt aktivierte Custom Policies auch dann aus, wenn die globale Policy deaktiviert ist, und meldet nur dann, dass die Storage Policy deaktiviert sei, wenn weder globale noch Custom Policy aktiviert ist. Das Vacuum-Verhalten bleibt unverändert.

## Befehls-Schnellübersicht

| Befehl         | Aliase | Zweck                                                                                             |
| -------------- | ------ | ------------------------------------------------------------------------------------------------- |
| `/blow`        | —      | FiSH-Blowfish-Schlüssel setzen / löschen / anzeigen                                               |
| `/keyexchange` | `/ke`  | DH1080-Key-Exchange mit einem User                                                                |
| `/ftp`         | —      | FTP-Status anzeigen / Test-Invite senden                                                          |
| `/ftpinvite`   | —      | FTP-`SITE INVITE` senden                                                                          |
| `/encoding`    | —      | Zeichensatz pro Nick setzen                                                                       |
| `/rainbow`     | `/rgb` | Regenbogen-Text senden                                                                            |
| `/mute`        | —      | Aktuellen oder aufgeführte Channels stummschalten; `<nick>` für User-Mute oder `/mute list users` |
| `/unmute`      | —      | Aktuellen/aufgeführte Channels oder `<nick>` freischalten                                         |
| `!reqfilled`   | —      | Request-Button sendet `!reqfilled <Release-Name>` (nach Bestätigung)                              |
| `!reqdel`      | —      | Request-Button sendet `!reqdel <Release-Name>` (nach Bestätigung)                                 |
| `!reqwipe`     | —      | Request-Button sendet `!reqwipe <Release-Name>` (nach Bestätigung)                                |

Zusätzlich bleiben alle Standard-Befehle von The Lounge verfügbar, darunter `/away`, `/ban`, `/connect`, `/ctcp`, `/disconnect`, `/ignore`, `/ignorelist`, `/invite`, `/join`, `/kick`, `/kill`, `/list`, `/mode`, `/msg`, `/nick`, `/notice`, `/part`, `/quit`, `/raw`, `/rejoin`, `/topic`, `/whois` sowie die clientseitigen `/collapse`, `/expand` und `/search`.

## Installation und Nutzung

The Lounge benötigt [Node.js](https://nodejs.org/) 24 LTS oder neuer.
Der [Yarn-Paketmanager](https://yarnpkg.com/) v4.11.0+ wird ebenfalls empfohlen.
Bei der Installation mit npm ist `--unsafe-perm` für eine korrekte Installation erforderlich.

### Stabile Releases ausführen

Alle verfügbaren Installationsmethoden findest du in der [Installations- und Upgrade-Dokumentation auf der Upstream-Website](https://thelounge.chat/docs/install-and-upgrade). Ein Docker-Image für diesen Fork gibt es unter [patchy8736/thelounge auf der GitHub Container Registry](https://github.com/patchy8736/thelounge/pkgs/container/thelounge).

### Aus dem Quellcode ausführen

Die folgenden Befehle installieren und starten die Entwicklungsversion dieses Forks:

```sh
git clone https://github.com/patchy8736/thelounge.git
cd thelounge
yarn install
NODE_ENV=production yarn build
yarn start
```

Bei dieser Installationsart wird kein `thelounge`-Executable erstellt. Verwende `node index <command>`, um Befehle auszuführen.

Bearbeite nach dem ersten Start deine `config.js` (im konfigurierten `THELOUNGE_HOME`), um die Feature-Flags und die globale Storage Policy zu konfigurieren:

```js
fish:       { enabled: true, allowKeyExchange: true },
ftpInvite:  { enabled: true },
encoding:   { enabled: true },
storagePolicy: {
    enabled: true,
    maxAgeDays: 7,
    deletionPolicy: "statusOnly", // oder "everything"
},
```

`fish`, `ftpInvite` und `encoding` sind in diesem Fork standardmäßig aktiviert; setze `enabled: false`, um ihre UI auszublenden und ihre Befehle abzulehnen. `storagePolicy` gilt nur, wenn SQLite-Message-Storage aktiv ist; Overrides pro Channel/Query werden in der UI gesetzt. Request-Pattern und Mutes werden nicht in `config.js` konfiguriert.

⚠️ Auch wenn es der aktuellste Code ist — er ist nicht produktionsreif! Nutzung auf eigenes Risiko. Es wird außerdem davon abgeraten, ihn als root auszuführen.

## Entwicklungs-Setup

Folge einfach der obigen Anleitung, um The Lounge aus dem Quellcode in deinem eigenen Fork auszuführen.

Bevor du eine Änderung einreichst, stelle sicher, dass du:

- die [Contributing-Hinweise](https://github.com/patchy8736/thelounge/blob/master/.github/CONTRIBUTING.md#contributing) liest
- `yarn test` ausführst, um Linter und Testsuite laufen zu lassen
  - `yarn format:prettier` ausführst, falls das Linting fehlschlägt
- `yarn build:client` ausführst, wenn du etwas in `client/js` oder `client/components` änderst oder hinzufügst
  - Die gebauten Dateien werden von webpack nach `public/` geschrieben
- `yarn build:server` ausführst, wenn du etwas in `server/` änderst
  - Die gebauten Dateien werden von tsc nach `dist/` geschrieben
- `yarn dev` kann verwendet werden, um The Lounge mit Hot Module Reloading zu starten

Damit du keine Dateien committest, die das Linting nicht bestehen, kannst du einen Pre-Commit-Git-Hook installieren.
Führe dazu `yarn githooks-install` aus.

## Credits & Lizenz

Dieser Fork baut auf [The Lounge](https://github.com/thelounge/thelounge) auf und übernimmt dessen Lizenz (siehe [`LICENSE`](LICENSE)). Die DH1080-Implementierung ist aus WeeChats `fish.py` von Bjorn Edstrom portiert. Die vollständige Liste der Beitragenden zum Upstream-Projekt findest du in [`CREDITS.md`](CREDITS.md).

---
