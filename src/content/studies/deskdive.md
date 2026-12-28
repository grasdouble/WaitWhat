---
sourceId: deskdive
title: DeskDive
description: "Evaluating DeskDive as a local desktop control system for AI agents: architecture, security, models, compatibility and operational limits."
created: 2026-12-20T11:26:09Z
updated: 2026-12-20T11:37:21Z
primaryTheme: ai-tooling
secondaryThemes:
  - Developer tooling
  - Desktop automation
hashtags:
  - "#AIAgents"
  - "#DesktopAutomation"
  - "#DeveloperTools"
sourceFingerprint: 751ea7c6e684c518d31a599fe3c29a8695275a830778f00d6b1ff9e7466fdcc9
---

**Question:** Is DeskDive a reliable foundation for giving an AI agent supervised access to the desktop, across several operating systems? **Decision to inform:** choose between evaluating it as a desktop tool for coding agents, using it in autonomous mode, or not entrusting it with interactive control. This study covers the repository and the announced version `v0.4.1`, consulted on December 20, 2026; the results and compatibility limits described by the project are not an independent validation.

## At a glance

DeskDive is a Rust application that captures the screen, injects mouse/keyboard input and exposes these capabilities through a terminal interface, a CLI, MCP and local ACP uplinks. Its `v0.4` architecture places a local daemon between the clients and the desktop backends. Five-role routing separates planning (`Brain`), decision (`Decide`), positioning (`Motor`), verification (`Verify`) and speech (`Speech`). The project claims support for Linux X11/Wayland, macOS and Windows, with a binary of about 10 to 14 MiB depending on the platform [README][readme] [Architecture][architecture].

The differentiator is not only model compatibility: the software claims exclusive local control, immediate takeover by the user, an emergency stop, and a destructive-action confirmation that cannot be approved through MCP or by a model response. These are important architectural guarantees, but they do not remove the risks of an agent that sees and manipulates a real session. Native permissions, compositor limits and the scope of the tests remain decisive [Security][security] [Benchmarks][benchmarks].

**Provisional assessment:** a candidate for an isolated technical trial by a developer who wants to test desktop control with different model providers. Do not introduce it directly into a sensitive work session: coverage is not uniform, remote models receive screenshots or audio if configured that way, and a perception error can still lead to an incorrect action. A trial in `dry_run`, then with systematic local confirmation, is the smallest prudent path.

## Architecture and control flow

The resident daemon holds the exclusive claim on the desktop (`DesktopClaim`) and receives requests from the interfaces over local IPC. The control layer applies the takeover, pause and confirmation rules. The router builds a plan for the configured roles, then the native backends handle capture and input. In the diagram below, the four layers and responsibilities are documented in the architecture guide; the decision sequence clarifies the conceptual path, not a measured request trace [Architecture][architecture].

```mermaid
flowchart LR
    Client["CLI / TUI / MCP / ACP"] --> IPC["Local IPC"]
    IPC --> Daemon["Single daemon and DesktopClaim"]
    Daemon --> Gate["Control: authority, pause, Confirm"]
    Gate --> Router["RoutePlan : Speech / Brain / Decide / Motor / Verify"]
    Router --> Provider["Local or remote provider"]
    Gate --> Backend["Native backend: capture and input"]
    Backend --> Desktop["User's desktop"]
    Desktop --> Backend
    Backend --> Gate
    Gate --> Client
```

*Documented flow: the user-facing surfaces use the daemon and the shared security logic, then the platform-specific backends.*

This separation makes sense for a cross-platform application: the interfaces are not supposed to reimplement security decisions, and backend capabilities are explicit. The cost is a broad maintenance surface: IPC, daemon, HTTP/WebSocket providers, overlays, host integrations and four families of backends. The fact that the layers are separate does not in itself prove the absence of bypasses or functional equivalence across all platforms [Architecture][architecture].

## Control and security

DeskDive documents the following mechanisms:

- Physical input (movement beyond the threshold or a key press) pauses the session and releases held synthetic inputs; pressing `Escape` twice or the `Stop` button ends the session.
- Actions deemed risky go through a review state and require a local click on the `Confirm` card. An MCP client or a model response cannot approve the confirmation. If the platform cannot verify the physical origin of the input, the confirmation fails closed or returns `Unavailable`.
- `confirm_all` asks for confirmation of every action; `dry_run` reports actions without touching the desktop; `standard` allows routine actions and keeps the confirmation gate for risky actions.
- API keys must come from the environment or from local storage with restricted permissions, not from the TOML file. The project states that it redacts them from diagnostics and logs. Model connections and configured endpoints remain a trust boundary [Configuration][configuration] [Security][security].

These safeguards reduce the risks of uncontrolled execution and remote confirmation, but do not guarantee the correctness of the risk classification, the visual perception or the requested click. User control through the physical device and local confirmation are therefore essential controls, not proof that every dangerous action will always be detected. For a first trial, isolate a dedicated desktop session, use non-sensitive data, enable `confirm_all`, and validate both the stop and the physical takeover before any scenario with consequences.

## Models, data and integration

`deskdive.toml` v1 separates the providers from the five roles. `Brain` is required for autonomous execution with `deskdive run`; the `Decide`, `Motor` and `Verify` roles have built-in options that are deterministic or require no GPU. The project also allows external and local providers, but some generic types now require an explicit model identifier. Secrets are stored outside TOML [Configuration][configuration].

Coding-agent integration goes through six announced MCP tools, including `desktop_observe`, `desktop_act` and `session_stop`. Local ACP uplinks exist for several agents. This duality is useful for comparing a session controlled by the application with an existing agent host, but it means that the permissions and configuration specific to each host must be examined instead of treating "MCP" as a complete security boundary [README][readme] [Architecture][architecture].

The data flow table in the README distinguishes between modes: some diagnostic checks are local, local models can stay on localhost or the LAN, while remote providers receive the screenshots and text needed for the turn; real-time models may receive audio and periodic images. This therefore depends on the routing and the enabled providers. Check the configured destinations and the provider's retention policies before using a confidential account or screen [README][readme] [Configuration][configuration].

## Announced compatibility and performance

The repository announces builds for Linux, macOS and Windows. Its benchmark documentation presents real measurements tied to the environments and versions tested, and explicitly indicates the paths that have not been validated. Examples published for `v0.4.1`: 1080p X11 capture at a median of `5.74 ms` over 20 samples; KWin Wayland capture at `21.24 ms` over six; macOS M4 with takeover latency of `5.57–10.63 ms` depending on the scenario. These measurements have distinct protocols and machines: they are not comparable as an overall ranking, and the repository's figures are not reproduced here [Benchmarks][benchmarks].

The documented limits notably include: local confirmation unavailable on some Wayland paths without proof of hardware origin, no `wlr-layer-shell` HUD under GNOME, Hyprland not verified in the cited test environment, simultaneous mixed-DPI multi-monitor verification still pending on Windows, and physical USB HID measurements missing on macOS/Windows. Screen Recording and Accessibility permissions are required on macOS. The Windows binaries are not yet Authenticode-signed according to the README consulted; verify the published checksums and consider the provenance risk before execution [README][readme] [Benchmarks][benchmarks] [macOS][macos] [Wayland][wayland] [Security][security].

## DeskDive or OpenAI Skydive?

Both products allow a model to see and manipulate graphical applications, but they do not play the same role. DeskDive is an installable, extensible, model-provider-agnostic tool; OpenAI Skydive is an experience integrated into the ChatGPT desktop client, powered by OpenAI models and distributed according to ChatGPT plans. The choice depends more on the need for control, platform and integration than on a speed comparison: the sources consulted provide no common benchmark [README][readme] [Skydive Help][skydive-help].

| Dimension | DeskDive (`v0.4.1` announced) | OpenAI Skydive (documentation consulted on December 20, 2026) |
| --- | --- | --- |
| Product and integration | Locally installed Rust application; CLI, TUI, daemon, MCP and ACP uplinks. Can connect to existing coding agents. | Feature integrated into the ChatGPT desktop application; chat/voice interface, custom instructions and live visual control. Not documented as an MCP server or multi-host tool. |
| Platforms | Linux (X11 and Wayland), macOS and Windows; capabilities vary by compositor and configuration. | macOS 26+ and Windows through the ChatGPT application; no Linux mentioned in the usage documentation. |
| Models | Five-role routing and configurable providers, including local and third-party ones; built-in options for some roles. | Integrated OpenAI experience, associated with GPT-6.1 Terra in the safety appendix; the help page does not document a choice of third-party providers for Skydive [Skydive Safety][skydive-safety]. |
| Safeguards and takeover | `dry_run`, `confirm_all`, local `Confirm` gate for risky actions, physical takeover documented as an immediate pause and release of held inputs; reliable confirmations are unavailable on some Wayland paths. | `Stop` ends a task; on Mac, double `Esc` in less than one second. The documentation specifies that a mouse movement or keystroke can pause Skydive, but that some actions may continue and that Skydive may regain control of the pointer after the movement stops. |
| Data | Can remain local with local models; with a remote provider, screenshots, text or audio are sent to the configured endpoint. | OpenAI states that it does not retain video or audio data from the Skydive application and does not train its models on this data. If the application opens a ChatGPT or Codex chat, that chat is subject to the product's ordinary data settings. |
| Cost and license | Code under `MIT OR Apache-2.0`; local execution possible without API cost, or the cost of the chosen provider/key. | Feature tied to eligible ChatGPT plans and quotas; usage is shared with ChatGPT Work and Codex in the plans described, with credits possible beyond the quota. No open software license announced in the product documentation. |
| State of the evidence | The repository publishes per-platform measurements, but they are not independent measurements. | The help page describes operation and availability; no comparable latency measurement is published there. |

The security comparison must remain nuanced: DeskDive's explicit confirmation mechanisms are more detailed in its docs, but this documentation does not in itself establish verified superiority. The concrete point of attention is the takeover behavior described for Skydive: according to its user guide, physical input does not always guarantee that all ongoing actions stop. Test `Stop` and the takeover behavior on a non-sensitive task before relying on them. Conversely, DeskDive requires more configuration and exposes differences in support between operating systems and compositors [Security][security] [Benchmarks][benchmarks] [Skydive Help][skydive-help].

**Practical choice:** favor Skydive for the most direct trial if the user is already in ChatGPT, accepts OpenAI models and quotas, and works on macOS/Windows. Favor DeskDive if Linux is required, if routing to different providers or local models is important, or if MCP/ACP and scriptable commands are needed. For both, avoid sensitive screens until the stop, takeover and data handling have been validated. Skydive plans, regions and quotas change; check the current help page rather than freezing a pricing grid in this study.

## Suitable uses and trade-offs

| Use | Benefit | Limit or condition |
| --- | --- | --- |
| Experiment with desktop control using a coding agent | MCP/ACP integrations, CLI/TUI and native backend; choice of providers | Test first on an isolated desktop, without sensitive data |
| Automate a repetitive graphical workflow | Unified capture and input; separable roles | Depends on the stability of the interface and the model's vision/action quality |
| Use a local model | Ability to keep traffic away from the cloud provider, depending on routing | Running locally guarantees neither the safety of the model nor that of the system; resources and quality vary |
| Control machines across several operating systems | Common API over native drivers | Capabilities and validations diverge by OS, compositor, DPI and hardware |
| Operate without intervention | Stop, takeover and local cards are useful controls | Not suited to unsupervised autonomy in a sensitive session on the sole basis of the declared guarantees |

## Recommended trial

1. Install a binary from the official releases and verify `SHA256SUMS`; document the OS, version, compositor and permissions granted.
2. Run `deskdive doctor --json` and `deskdive self-check`, then inspect `deskdive config show --json` without displaying secrets.
3. Start in `dry_run`; then test `confirm_all` in a dedicated session with a task that has no consequences. Verify the refusal of an action awaiting confirmation, the expiration timeout, `Stop`, double `Escape` and immediate takeover on physical movement/key press.
4. Compare a local provider and a remote provider, if both are being considered. Confirm which data leaves the machine and do not include real documents or credentials.
5. Repeat only on the target environments and note any unsupported cases of capture, focus, multi-monitor, DPI, overlay and input provenance.

Adopt it for a given scenario only if the complete workflow is reliable on the target OS/compositor pair, if the user can regain control predictably, and if the model's data policy is acceptable. Revise the assessment if reproducible trials show gate bypasses, failed pause/stop transitions, or broader platform coverage than documented.

## Sources

Project sources consulted on December 20, 2026. The technical documentation consulted is that of `main` at the time of consultation; the README announced `v0.4.1`.

- [DeskDive — README and features](https://github.com/lymvista/DeskDive)
- [Architecture and Extension Guide](https://github.com/lymvista/DeskDive/blob/main/docs/architecture.md)
- [Configuration Guide](https://github.com/lymvista/DeskDive/blob/main/docs/configuration.md)
- [Benchmarks and Verified Platform Boundaries](https://github.com/lymvista/DeskDive/blob/main/docs/benchmarks.md)
- [Security Policy](https://github.com/lymvista/DeskDive/blob/main/SECURITY.md)
- [macOS platform notes](https://github.com/lymvista/DeskDive/blob/main/docs/macos.md)
- [Wayland and X11 notes](https://github.com/lymvista/DeskDive/blob/main/docs/wayland.md)
- [Using Skydive on Mac and Windows — OpenAI Help Center](https://help.openai.com/en/articles/20001745-using-skydive-on-mac-and-windows)
- [Skydive — OpenAI Deployment Safety Hub](https://deploymentsafety.openai.com/gpt-6-1-terra/skydive)

[readme]: https://github.com/lymvista/DeskDive
[architecture]: https://github.com/lymvista/DeskDive/blob/main/docs/architecture.md
[configuration]: https://github.com/lymvista/DeskDive/blob/main/docs/configuration.md
[benchmarks]: https://github.com/lymvista/DeskDive/blob/main/docs/benchmarks.md
[security]: https://github.com/lymvista/DeskDive/blob/main/SECURITY.md
[macos]: https://github.com/lymvista/DeskDive/blob/main/docs/macos.md
[wayland]: https://github.com/lymvista/DeskDive/blob/main/docs/wayland.md
[skydive-help]: https://help.openai.com/en/articles/20001745-using-skydive-on-mac-and-windows
[skydive-safety]: https://deploymentsafety.openai.com/gpt-6-1-terra/skydive
