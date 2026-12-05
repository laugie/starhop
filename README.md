# Starhop

[![Release](https://img.shields.io/github/v/release/laugie/starhop)](https://github.com/laugie/starhop/releases/latest)
[![CI](https://img.shields.io/github/actions/workflow/status/laugie/starhop/build.yml?branch=main&label=CI)](https://github.com/laugie/starhop/actions/workflows/build.yml)
[![gitleaks](https://img.shields.io/github/actions/workflow/status/laugie/starhop/secret-scan.yml?branch=main&label=gitleaks)](https://github.com/laugie/starhop/actions/workflows/secret-scan.yml)
[![License](https://img.shields.io/github/license/laugie/starhop)](LICENSE-APACHE)

Starhop is a lightweight SSH client for macOS and Windows. The home screen is a 3D map of your devices (or a 2D diagram), Tailscale peers show up from the local Tailscale CLI, and SFTP file transfer lives in the same window as the terminal. It is built with Tauri 2, xterm.js and Rust: the back end runs the system `ssh` in a PTY, so `~/.ssh/config`, keys, ssh-agent and Tailscale SSH work as they do in a normal terminal. The app stores no SSH passwords.

[简体中文](README.zh-CN.md) · [User guide](docs/guide.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md)

![Home screen with planets for each device](docs/images/home-3d.png)

## Features

- **No setup to start.** Tailscale devices appear on the home screen by themselves. Add other servers by pasting an `ssh` command, or import the host aliases in `~/.ssh/config`.
- **A map of your network,** in 3D (planets and orbits, drawn with three.js) or 2D (a diagram). An optional `topology.json` adds regions, device types, jump hosts (ProxyJump) and relay commands such as `tailscale nc %h %p`.
- **Online status** for every device, worked out on your computer: from Tailscale, or by checking the SSH port. Nothing is installed on your servers.
- **Tabs** for up to 8 sessions, with keyboard shortcuts. Drag a session tab to reorder it.
- **File transfer (SFTP)** in the same tab: two panes, drag and drop, progress, retry.
- **Copy and paste** that behaves: a whole selection is copied, multi-line pastes ask first, and `tmux` / `vim` copies (OSC 52) reach your clipboard.
- **A login name per saved server.** The name on the row is sent on every connect, on macOS and Windows. See [Quick start](#quick-start) for Tailscale peers and for `User` in `~/.ssh/config`.
- **Private key import** for a manual server (for example a cloud provider `.pem`). Starhop keeps a copy in its config folder and passes it with `-i` and `IdentitiesOnly=yes`. Removing the server deletes the copy.
- **Themes and fonts:** eight colour themes, 256 colours and true colour, the bundled JetBrains Mono, and UI zoom.
- **English and Simplified Chinese,** following the system language unless you choose one in Settings.
- Optional, off by default: **remote shell beautify** (colours for `ls`, the prompt and zsh on the server) and a **login lock** for the app (an argon2id hash in the system keychain).

![Home screen as a 2D diagram of regions and devices](docs/images/home-2d.png)

## Install

The current release is **[v1.1.3](https://github.com/laugie/starhop/releases/tag/v1.1.3)**. Download it from [GitHub Releases](https://github.com/laugie/starhop/releases/latest):

| System | Installer |
| --- | --- |
| macOS 11 or later, Apple Silicon (M1 and later) | [Starhop_1.1.3_aarch64.dmg](https://github.com/laugie/starhop/releases/download/v1.1.3/Starhop_1.1.3_aarch64.dmg) |
| Windows 10/11, 64-bit | [Starhop_1.1.3_x64-setup.exe](https://github.com/laugie/starhop/releases/download/v1.1.3/Starhop_1.1.3_x64-setup.exe) |

Intel Macs: there is no installer yet, so [build from source](#build-from-source). Linux is not supported yet (see the [roadmap](ROADMAP.md)).

The installers are built by GitHub Actions and are **not code-signed**. Gatekeeper and SmartScreen warn the first time you open them:

- **macOS** says the app "cannot be opened" or "is damaged". Drag Starhop to Applications, then right-click it and choose **Open**. If that does not help, run `xattr -dr com.apple.quarantine /Applications/Starhop.app` in Terminal. The app is not notarised.
- **Windows** SmartScreen says it protected your PC. Choose **More info**, then **Run anyway**.

The app also needs `ssh`: it is built into macOS. On Windows, turn on OpenSSH Client (Settings > System > Optional features).

## Quick start

1. Open Starhop. With Tailscale installed and logged in, the other devices on your tailnet are already on the home screen, in a region named Tailscale. Click one to connect.
2. Add any other server on **Manual servers**: paste `ssh -p 2222 me@192.0.2.10` (or `user@example-host:22`) and click **Fill in**, or use **Import from ~/.ssh/config** and tick the aliases you want.
3. Optional: describe regions, jump hosts and relays in `topology.json`. Copy [topology.example.json](topology.example.json) into the config folder below, edit it, and click **Reload**. The [user guide](docs/guide.md) lists every field.

![Welcome screen on first start](docs/images/welcome.png)

An empty home screen shows that welcome card, including the current Tailscale status (not installed, not running, not logged in, or no other devices).

### Login name

**Tailscale peers** (a device that appears only because Tailscale found it) connect to the MagicDNS name, for example `laptop.example.ts.net`. Starhop sends no login name: `-l` is left off so Tailscale SSH can choose who you are. When a `Host` block in `~/.ssh/config` matches that name, OpenSSH itself applies the `User` from that block. With neither Tailscale SSH nor a matching `User`, OpenSSH's own default is the account that is running the app.

**Saved servers** (ones you add, and aliases you import) follow a different rule, on macOS and on Windows. A name you set on the server's row is saved and sent with `-l` on every connect. You can change it later on that row. When the row has no login name, Starhop uses `User` from `~/.ssh/config` for the host you saved (an imported alias, for example). When that saved server is also a Tailscale device, and the connection dials a different MagicDNS name, Starhop also reads `User` for that name. When none of those is set, connecting stops and asks you to set a login name. The account running the app is not used for a saved server, because that name is different on macOS and on Windows.

Importing from `~/.ssh/config` saves only the alias as the name and the host. `HostName`, `Port`, keys and jump hosts still come from your ssh config, and a `User` in that config is the login name until you set one on the row.

A device in `topology.json` is opened by name only. The page sends the device name (and, when you pick one, a connection name). The back end builds every ssh argument from the file, including `user`.

### Where the files are

| System | Folder |
| --- | --- |
| macOS | `~/Library/Application Support/starhop/` |
| Windows | `%APPDATA%\starhop\` |

`topology.json` is yours; the app reads it and does not write it. `config.json` is settings, written by the app (language, theme, font, zoom, manual servers, and the optional add-ons). Prefer the gear button. Builds up to 1.0.8 kept these files in a `my-terminal` folder; the first start copies that folder to `starhop` when `starhop` does not exist yet.

## Build from source

| | macOS 11 or later | Windows 10/11 |
| --- | --- | --- |
| Build tools | Xcode Command Line Tools: `xcode-select --install` | [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/), workload "Desktop development with C++" |
| Web view | built in (WKWebView) | WebView2 Runtime (built into Windows 11 and current Windows 10) |
| Node.js | 22 | 22 |
| Rust | stable, from [rustup.rs](https://rustup.rs) | stable (MSVC), from [rustup.rs](https://rustup.rs) |
| ssh | built in | OpenSSH Client (Settings > System > Optional features) |

```sh
git clone https://github.com/laugie/starhop.git
cd starhop
npm ci
npm run tauri build
```

The app is then in `src-tauri/target/release/bundle/`:

- macOS: `macos/Starhop.app` (drag it to Applications) and `dmg/Starhop_<version>_<arch>.dmg`
- Windows: `nsis/Starhop_<version>_x64-setup.exe`

The build is not code-signed. An app you build on your own computer opens normally. If you copy it to another computer, macOS Gatekeeper and Windows SmartScreen warn: on macOS, right-click the app and choose **Open**; on Windows, choose **More info**, then **Run anyway**.

To work on the app with hot reload, run `npm run tauri dev`.

Before a pull request:

```sh
npm run test:frontend
npx tsc --noEmit -p tsconfig.json
cargo test --manifest-path src-tauri/Cargo.toml
bash scripts/repo_checks.sh
```

CI runs the front-end tests, `cargo test`, and `npm run tauri build` on macOS and Windows ([`.github/workflows/build.yml`](.github/workflows/build.yml)). On macOS it also runs the relay integration test against a local `sshd`. A separate workflow runs gitleaks ([`.github/workflows/secret-scan.yml`](.github/workflows/secret-scan.yml)).

## Tech stack

| Layer | What it is |
| --- | --- |
| App shell | [Tauri 2](https://tauri.app/). One window, system web view, Rust commands behind a small IPC surface. |
| Front end | TypeScript and [Vite](https://vite.dev/), no UI framework. [xterm.js](https://xtermjs.org/) draws the terminal. [three.js](https://threejs.org/) draws the 3D map, and only when that view is open. |
| Sessions | Rust (`portable-pty`) starts the system `ssh` in a PTY. The page never sends commands, jump hosts or key paths. Topology devices are opened by name; Tailscale peers and manual servers are opened by host, user and port, which the back end checks before it builds argv. |
| Other Rust | `serde` for config, `argon2` and the OS keychain (`keyring`) for the optional login lock, `arboard` for the clipboard. |
| Languages | English and Simplified Chinese. The front end keeps both in `src/locales/`. The back end writes both at the point a message is returned. |

## Project structure

| Path | Contents |
| --- | --- |
| `src/` | Front end. Tests are `*.test.ts` next to the code. |
| `src/locales/` | UI strings, English and Simplified Chinese, one file per area. |
| `src-tauri/src/session/` | PTY, ssh argv, login-name resolution. |
| `src-tauri/src/topology/` | Parse and validate `topology.json`, ProxyJump, relay commands. |
| `src-tauri/src/hosts/` | Tailscale CLI, manual servers, `~/.ssh/config` import, imported keys. |
| `src-tauri/src/sftp/` | SFTP client and transfers. |
| `src-tauri/src/auth/` | Optional login lock. |
| `src-tauri/src/remote_shell/` | Optional remote shell beautify. The script is fixed; nothing from config or the UI is inserted. |
| `src-tauri/tests/` | Rust integration and contract tests. |
| `src-tauri/fixtures/` | Synthetic Tailscale status JSON. |
| `docs/` | User guide, third-party licences, and the screenshots above. |
| `topology.example.json` | Example topology. Placeholder addresses only (`192.0.2.0/24`, `example.com`, `example.ts.net`). |
| `scripts/repo_checks.sh` | Checks that `topology.json` is not committed, that the example uses placeholder addresses, and that the manifests share one version. |
| `.github/workflows/` | `build.yml` (test and installers), `secret-scan.yml` (gitleaks). |

`AGENTS.md` is the longer map for coding agents: config fields, the security boundary (the UI does not supply ssh arguments), and how UI strings are written in both languages.

## Built with Grok

Starhop is developed with Grok Bot and Grok Build cloud coding agents. The installers published on GitHub Releases are built by GitHub Actions CI from the tagged source.

## Privacy and security

No telemetry, no account, no update check. Authentication is your keys, ssh-agent or Tailscale SSH. Besides the connections you open, the only network activity is the online-status check and the local `tailscale status`. [SECURITY.md](SECURITY.md) lists the rest and explains how to report a vulnerability.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first: one topic per pull request, a test with each behaviour change, and placeholder addresses only. If you use an AI coding agent, point it at [AGENTS.md](AGENTS.md).

## 简体中文

Starhop 是面向 macOS 和 Windows 的轻量 SSH 客户端。首页把设备画成 3D 星球（也可以换成 2D 图），本机 Tailscale 已登录时会发现 tailnet 里的其他设备，同一个窗口里用 SFTP 传文件。应用用 Tauri 2、xterm.js 和 Rust 写成，会话调用系统自带的 `ssh`，不保存 SSH 密码。

当前版本是 [v1.1.3](https://github.com/laugie/starhop/releases/tag/v1.1.3)：[macOS dmg](https://github.com/laugie/starhop/releases/download/v1.1.3/Starhop_1.1.3_aarch64.dmg)（Apple 芯片）、[Windows exe](https://github.com/laugie/starhop/releases/download/v1.1.3/Starhop_1.1.3_x64-setup.exe)。安装包没有代码签名，第一次打开时 macOS 门禁和 Windows SmartScreen 会警告，处理方式见上面的 [Install](#install)。

只从 Tailscale 发现的设备，连接时不传登录名，方便 Tailscale SSH 自己选择用户；`~/.ssh/config` 里匹配该主机的 `User` 仍由 OpenSSH 自己应用。手动添加或从 `~/.ssh/config` 导入的服务器会保存各自的登录名，每次连接都带上；这一行没有登录名时，用配置文件里的 `User`；两处都没有时，连接会停下来并请你先填写。

完整中文说明（拓扑、复制粘贴、文件传输、配色、附加功能）在 [README.zh-CN.md](README.zh-CN.md)。

## Licence

Starhop is dual-licensed under [Apache-2.0](LICENSE-APACHE) or [MIT](LICENSE-MIT), at your option. GitHub reports the Apache-2.0 licence. Third-party components and their licences are listed in [docs/THIRD_PARTY_LICENSES.md](docs/THIRD_PARTY_LICENSES.md).

Starhop is not affiliated with Tailscale Inc.
