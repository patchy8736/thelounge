<h1 align="center">
	<img
		width="300"
		alt="The Lounge"
		src="https://github.com/thelounge/thelounge/blob/master/client/public/img/logo-vertical-transparent-bg.svg?sanitize=true">
</h1>

<h3 align="center">
	Modern, self-hosted web IRC client — with FiSH encryption, DH1080 key exchange, FTP invites and more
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
	<strong>🇩🇪 <a href="./README_de.md">Deutsch</a></strong>
</p>

---

## About this fork

This is a fork of [The Lounge](https://github.com/thelounge/thelounge) (`@lordbex/thelounge`) that adds a set of "old-school" IRC power-user features on top of the modern, self-hosted web client:

- 🔐 **FiSH (Blowfish) encryption** for channels and private queries — ECB **and** CBC modes, compatible with mIRC, HexChat, WeeChat and other FiSH clients.
- 🤝 **DH1080 key exchange** — automatically negotiate a shared Blowfish key with another user directly inside a private message, no manual key sharing required.
- 📁 **FTP invites** — send FTP `SITE INVITE` commands to your own FTP server straight from IRC, with optional auto-invite on connect.
- 🌍 **Per-nick character encoding** — decode messages from individual users with a specific charset (utf8, latin1, cp1252, …).
- 🌈 **Rainbow text** and extra convenience commands (`/rainbow`/`/rgb`, `/mute`, `/unmute`).
- 🎯 **Request pattern and request command buttons** — a per-network regex matches request lines and adds one-click `reqfilled`/`reqdel`/`reqwipe` buttons.
- 🔇 **Channel mute and per-channel user mute** — silence a whole channel/conversation/network, or only one user's mentions in a channel, via commands or the context menu.
- ↔️ **Draggable sidebar and userlist splitters** — resize panels without custom CSS; widths are saved per browser and double-click resets to the theme default.
- ⚙️ **Optional Network settings tab** — show a Network settings entry at the bottom of each network's channel list.
- 📋 **Copy on select** — automatically copy mouse selections in messages and the displayed channel topic.
- 🗄️ **Custom retention policy** — per-channel/query cleanup rules that override the global Storage policy.

Everything The Lounge already offers stays intact. FiSH/DH1080 (`fish`), FTP invites (`ftpInvite`), per-nick encoding (`encoding`), and the global SQLite `storagePolicy` are configured in the server `config.js`; request patterns, mutes, splitters, the Network settings tab, Copy on select, and custom retention policies are configured per network or per client and are not server-config toggles.

> ⚠️ **Security note:** FiSH/Blowfish and DH1080 are legacy IRC schemes. DH1080 in particular has **no authentication of the other party**, so it is vulnerable to man-in-the-middle attacks. Treat these features as obfuscation / casual privacy against passive observers, **not** as strong end-to-end encryption.

## Feature overview (upstream)

- **Modern features brought to IRC.** Push notifications, link previews, new message markers, and more bring IRC to the 21st century.
- **Always connected.** Remains connected to IRC servers while you are offline.
- **Cross platform.** It doesn't matter what OS you use, it just works wherever Node.js runs.
- **Responsive interface.** The client works smoothly on every desktop, smartphone and tablet.
- **Synchronized experience.** Always resume where you left off no matter what device.

To learn more about the base configuration, usage and features of The Lounge, take a look at [the upstream website](https://thelounge.chat).

The Lounge is the official and community-managed fork of [Shout](https://github.com/erming/shout), by [Mattias Erming](https://github.com/erming).

## 🔐 FiSH (Blowfish) encryption

FiSH encrypts the _message text_ of channel and query messages using Blowfish, encoded in the classic FiSH base64 alphabet so it interoperates with traditional IRC clients.

### Modes

| Mode    | Notes                                                                  |
| ------- | ---------------------------------------------------------------------- |
| **ECB** | Default. Maximum compatibility with old clients. Weaker (no IV).       |
| **CBC** | Recommended. Uses a random IV per message. Both sides must support it. |

### `/blow` command

```text
/blow                      Show the current key status for this channel/query
/blow <key>                Set an encryption key (defaults to ECB mode)
/blow <key> ecb            Set a key and force ECB mode
/blow <key> cbc            Set a key and force CBC mode
/blow off                  Clear the key for this channel/query
/blow clear                Alias for /blow off
```

The key is stored per target (channel name or nick) and persists across restarts. Outgoing messages are encrypted automatically and incoming encrypted messages are decrypted transparently when a key is present.

### Configuring keys in the UI

Open **Network settings → FiSH (Blowfish)**. There you can set:

- **Global key + mode** — a default key applied to the whole network.
- **Per-channel / per-user keys** — a table of `#channel` or `nick` → key → mode entries.
- **Exclusions** — an optional list of channels or nicks excluded from global-key encryption, one per line; `*` and `?` wildcards are supported.

### Enabling the feature

In your server `config.js`:

```js
fish: {
    enabled: true,
    allowKeyExchange: true,
},
```

When `fish.enabled` is `false`, the FiSH UI section is hidden, the `/blow` command is rejected, and all encrypt/decrypt steps are skipped.

## 🤝 DH1080 key exchange (in a private message)

Instead of sharing a Blowfish key out-of-band, you can negotiate one automatically with another user using the **DH1080** Diffie-Hellman key exchange. This is the standard scheme implemented by WeeChat's `fish.py`, mIRC FiSH, etc., so it works cross-client.

### `/keyexchange` command

```text
/keyexchange <nick>            Start a key exchange with <nick> (ECB mode)
/keyexchange ecb <nick>        Start an exchange, request ECB mode
/keyexchange cbc <nick>        Start an exchange, request CBC mode
/ke <nick>                     Short alias for /keyexchange
```

### How it works

1. You run `/ke <nick>` (or with a mode). The client generates a DH keypair and sends a `DH1080_INIT` notice to the other user.
2. Their client replies with `DH1080_FINISH` containing their public key.
3. Both sides derive the same shared secret, which becomes the Blowfish key for your private query with that nick — automatically, no copy-pasting.
4. The raw `DH1080_INIT` / `DH1080_FINISH` notices are hidden from the chat; you only see a confirmation message.
5. If no response arrives within **2 minutes**, the pending exchange times out and is discarded.

The negotiated mode (ECB/CBC) is honoured on both ends — requesting CBC appends a ` CBC` marker that compatible clients understand.

### Requirements

- `fish.enabled: true` **and** `fish.allowKeyExchange: true` in `config.js`.
- An active connection to the IRC network.

> ⚠️ DH1080 has no identity verification. An attacker who can intercept and rewrite your notices can sit in the middle of the exchange. Use it accordingly.

## 📁 FTP invites

Send FTP `SITE INVITE` commands to an FTP server directly from IRC — handy for private file-sharing channels that gate access through an FTP whitelist.

### Commands

```text
/ftp status                Show whether FTP invites are enabled and the configured host
/ftp test                  Send a test invite for your own current nick
/ftpinvite                 Send an FTP invite for your own nick
/ftpinvite <username>      Send an FTP invite for a specific username
```

### Configuring per network

Open **Network settings → FTP Invite** and enable it, then set:

- **FTP Host**, **FTP Port** (default 21)
- **FTP Username**, **FTP Password**
- **Use FTP over explicit TLS (FTPS)** toggle

When enabled, the client can also auto-send an invite on connect (before joining channels).

### Enabling the feature

```js
ftpInvite: {
    enabled: true,
},
```

When disabled, the FTP UI section is hidden and the `/ftp` / `/ftpinvite` commands are rejected.

## 🌍 Per-nick character encoding

Some users send messages in a non-UTF-8 charset. You can override decoding on a per-nick basis. Any encoding supported by `iconv-lite` is valid.

### Commands

```text
/encoding                      List all configured per-nick encodings
/encoding <nick>               Show the current encoding for <nick>
/encoding <nick> <encoding>    Set an encoding (e.g. utf8, latin1, cp1252, iso-8859-2, cp437)
/encoding <nick> auto          Reset <nick> back to auto-detection
```

### Enabling the feature

```js
encoding: {
    enabled: true,
},
```

## 🌈 Rainbow text

```text
/rainbow <text>            Send <text> as colourful rainbow-coloured IRC text
/rgb <text>                Alias for /rainbow
```

The **Rainbow hotkey** toggle in **Settings → General → Input** controls the `Ctrl+R` shortcut; `/rainbow` and `/rgb` work either way.

## 🎯 Request pattern and request command buttons

Request command buttons are driven by a per-network **Request pattern**: an optional regular expression whose first capture group is the release name. Configure it in the edit-network form (**Network settings → Request pattern**); the field is only shown when editing an existing network. No pattern means no request buttons for that network — the old hardcoded format is gone, so even users of the original site must set a pattern.

When a channel message line matches the pattern (after IRC formatting codes are stripped), The Lounge shows three inline buttons on that line:

- `reqfilled` — sends `!reqfilled <release name>`
- `reqdel` — sends `!reqdel <release name>`
- `reqwipe` — sends `!reqwipe <release name>`

Each button asks for confirmation before sending. Buttons appear only in channels (not queries or the network lobby) and also match scrollback already loaded. The edit form rejects patterns that do not compile; an invalid pattern already stored is ignored and silently disables the feature rather than breaking message rendering.

Example patterns (first capture group = release name):

```text
^\[\s*\d+\.?\]\s+(.+?)\s+von\s+
^(?:\[REQUEST\]\s*::\s*)?\[\s*\d+\.?\]\s+(.+?)\s+von\s+
^\[\s*\d+\.?\]\s+(.+?)\s+by\s+
```

## 🔇 Channel mute and user mute

The Lounge distinguishes two kinds of mute:

- **Channel mute** silences feedback for a whole channel, query, or network: highlight styling, mentions, and notifications are suppressed, and the optional **Hide unread badges on muted channels** setting (Settings → Appearance) also hides its unread counter. Right-click a channel, conversation, or network and choose **Mute channel** / **Mute conversation** / **Mute network**, or use `/mute` for the current target and `/mute #chan ...` for open channels/queries. Muting a network lobby mutes the entire network; revert with `/unmute`.
- **User mute** is per channel and silences only one user's mentions there. Their messages, joins, parts, and nick changes stay visible, but their mentions produce no highlight styling, notification sound, desktop notification, or Mentions entry. Private queries from that user are untouched. Right-click a nick in the user list or a message line and choose **Mute** or **Unmute**, or use `/mute <nick>` and `/unmute <nick>`; `/mute list users` lists the current channel's muted users. Nicks are matched case-insensitively and you cannot mute yourself.

Channel mutes and user mutes are independent, stored server-side, and persist across restarts. `/mute` and `/unmute` work even while disconnected.

## ↔️ Resizable sidebar and userlist

On desktop, each panel has a draggable splitter on its inner edge: the sidebar's right edge and the userlist's left edge. Drag with the primary mouse button to resize live. Widths are limited to at least 100px and at most half the viewport, and a dragged width overrides panel widths set through the Custom stylesheet.

Each panel's width is saved per browser (device-local, never server-synced). Double-click a splitter to reset that panel to the theme's default width. Mobile keeps the fixed-width slide-out panels with no splitters.

## ⚙️ Network settings tab

Enable **Network settings tab** in **Settings → Appearance → Layout** to show a **Network settings** entry at the bottom of each expanded network's channel list. It opens that network's configuration form. The setting is off by default and is client-side, not a server-config option.

## 📋 Copy on select

Enable **Copy on select** in **Settings → General → Input** (off by default) to automatically copy mouse selections in the chat message list and on the displayed channel topic. Copies use the same formatting as manual copy, including multi-message selections, and double-click/triple-click selections count as mouse selections.

Keyboard selections, text fields (including the chat input and topic editor), the sidebar, the userlist, settings, and right-click interaction do not trigger copying. On plain HTTP the legacy copy fallback is used; if the browser blocks clipboard access the copy fails silently and leaves the selection intact. The preference syncs across sessions like other regular settings and is client-side, not a server-config option.

## 🗄️ Custom retention policy

A **Custom retention policy** lets you set cleanup rules for one channel or query without editing server config, and works even for targets that are not currently open. It is available only when SQLite message storage is active for the logged-in user (and public mode is off); the menu entry is hidden otherwise.

Right-click a channel or conversation (or use its chat-header context menu) and choose **Custom retention policy**. The popup offers:

- **Enable cleanup** — when off, this target is exempt from all cleanup.
- **Maximum age (days)** — a positive whole number of days.
- **Messages to delete** — **Status messages only** (away, back, join, part, mode, ctcp, etc.) or **Everything** (including messages from users).

The popup prefills from the existing custom policy, or from the global **Storage policy** in `config.js` when no override exists. **Save** stores an explicit override even if its values match the current global policy, pinning the target against later config changes; **Cancel** discards edits; **Use global policy** removes the override and is shown only when one exists. Saving may delete existing messages for that target during the next cleanup pass, so shortening retention is not instant.

Precedence and persistence:

- A custom policy fully replaces the global Storage policy for its exact network and case-insensitive channel/query name. A disabled custom policy exempts the target; an enabled custom policy runs even if global cleanup is disabled.
- The global policy applies to every target without an override. Overridden targets ignore later global config changes until the override is removed.
- Policies persist in the user config across reloads, restarts, leaving a channel, closing a query, and **Clear history** (clear history deletes messages only). Changes reach other attached sessions live.
- Policy saves wake the cleaner asynchronously on its next pass; they do not delete synchronously inside the save request.

Global config example:

```js
storagePolicy: {
    enabled: true,
    maxAgeDays: 7,
    deletionPolicy: "statusOnly", // or "everything"
},
```

The CLI cleanup command `thelounge storage clean [user]` (or `node index storage clean [user]` when running from source) honors custom policies too: it runs enabled custom policies even when the global policy is disabled, and only reports that the storage policy is disabled when no global or custom policy is enabled. Vacuum behavior is unchanged.

## Command quick reference

| Command        | Aliases | Purpose                                                                                                  |
| -------------- | ------- | -------------------------------------------------------------------------------------------------------- |
| `/blow`        | —       | Set / clear / show a FiSH Blowfish key                                                                   |
| `/keyexchange` | `/ke`   | DH1080 key exchange with a user                                                                          |
| `/ftp`         | —       | Show FTP status / send a test invite                                                                     |
| `/ftpinvite`   | —       | Send an FTP `SITE INVITE`                                                                                |
| `/encoding`    | —       | Set a per-nick character encoding                                                                        |
| `/rainbow`     | `/rgb`  | Send rainbow-coloured text                                                                               |
| `/mute`        | —       | Mute current channel or listed channels; mute `<nick>` (user mute) or list users with `/mute list users` |
| `/unmute`      | —       | Unmute current channel, listed channels, or `<nick>`                                                     |
| `!reqfilled`   | —       | Request button sends `!reqfilled <release name>` (after confirmation)                                    |
| `!reqdel`      | —       | Request button sends `!reqdel <release name>` (after confirmation)                                       |
| `!reqwipe`     | —       | Request button sends `!reqwipe <release name>` (after confirmation)                                      |

In addition, all standard The Lounge commands remain available, including `/away`, `/ban`, `/connect`, `/ctcp`, `/disconnect`, `/ignore`, `/ignorelist`, `/invite`, `/join`, `/kick`, `/kill`, `/list`, `/mode`, `/msg`, `/nick`, `/notice`, `/part`, `/quit`, `/raw`, `/rejoin`, `/topic`, `/whois`, plus the client-side `/collapse`, `/expand` and `/search`.

## Installation and usage

The Lounge requires [Node.js](https://nodejs.org/) 24 LTS or newer.
The [Yarn package manager](https://yarnpkg.com/) v4.11.0+ is also recommended.
If you want to install with npm, `--unsafe-perm` is required for a correct install.

### Running stable releases

Please refer to the [install and upgrade documentation on the upstream website](https://thelounge.chat/docs/install-and-upgrade) for all available installation methods. A Docker image for this fork is available at [patchy8736/thelounge on the GitHub Container Registry](https://github.com/patchy8736/thelounge/pkgs/container/thelounge).

### Running from source

The following commands install and run the development version of this fork:

```sh
git clone https://github.com/patchy8736/thelounge.git
cd thelounge
yarn install
NODE_ENV=production yarn build
yarn start
```

When installed like this, the `thelounge` executable is not created. Use `node index <command>` to run commands.

After the first start, edit your `config.js` (in the configured `THELOUNGE_HOME`) to configure the feature flags and global Storage policy:

```js
fish:       { enabled: true, allowKeyExchange: true },
ftpInvite:  { enabled: true },
encoding:   { enabled: true },
storagePolicy: {
    enabled: true,
    maxAgeDays: 7,
    deletionPolicy: "statusOnly", // or "everything"
},
```

`fish`, `ftpInvite`, and `encoding` are enabled by default in this fork; set `enabled: false` to hide their UI and reject their commands. `storagePolicy` only applies when SQLite message storage is active; per-channel/query overrides are set from the UI. Request patterns and mutes are not configured in `config.js`.

⚠️ While it is the most recent codebase, this is not production-ready! Run at your own risk. It is also not recommended to run this as root.

## Development setup

Simply follow the instructions to run The Lounge from source above, on your own fork.

Before submitting any change, make sure to:

- Read the [Contributing instructions](https://github.com/patchy8736/thelounge/blob/master/.github/CONTRIBUTING.md#contributing)
- Run `yarn test` to execute linters and the test suite
  - Run `yarn format:prettier` if linting fails
- Run `yarn build:client` if you change or add anything in `client/js` or `client/components`
  - The built files will be output to `public/` by webpack
- Run `yarn build:server` if you change anything in `server/`
  - The built files will be output to `dist/` by tsc
- `yarn dev` can be used to start The Lounge with hot module reloading

To ensure that you don't commit files that fail the linting, you can install a pre-commit git hook.
Execute `yarn githooks-install` to do so.

## Credits & license

This fork builds on [The Lounge](https://github.com/thelounge/thelounge) and inherits its license (see [`LICENSE`](LICENSE)). The DH1080 implementation is ported from WeeChat's `fish.py` by Bjorn Edstrom. See [`CREDITS.md`](CREDITS.md) for the full list of contributors to the upstream project.
