<!--
  Visuals are generated: edit assets/tokens.json, then run `npm run build:assets`.
  The releases block and the cards in profile/ are refreshed daily by .github/workflows/profile.yml.
-->

<a href="https://umutk.me">
  <picture>
    <source media="(max-width: 1011px) and (prefers-color-scheme: dark)" srcset="./assets/hero-compact-dark.svg">
    <source media="(max-width: 1011px)" srcset="./assets/hero-compact-light.svg">
    <source media="(prefers-color-scheme: dark)" srcset="./assets/hero-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./assets/hero-light.svg">
    <img alt="~/umutk $ whoami: Umut Kızıloğlu, full-stack developer at ThinkCut in Bursa, Türkiye. Building the web in production." src="./assets/hero-light.svg" width="100%">
  </picture>
</a>

<a href="https://umutk.me">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/status-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./assets/status-light.svg">
    <img alt="Available: open to remote or hybrid work" src="./assets/status-light.svg" height="30">
  </picture>
</a>

[`umutk.me`](https://umutk.me) &nbsp;·&nbsp; [`linkedin`](https://www.linkedin.com/in/umutkdev/) &nbsp;·&nbsp; [`discord`](https://discord.com/users/312962543591096322)

<br>

### <samp>01 · profile</samp>

I build full-stack web apps for HR and product teams, currently at **ThinkCut** in Bursa. Day to day that means
reusable UI systems, clean API contracts, and performance squeezed out of SSR, caching and query plans, mostly
with TypeScript, React, NestJS, PostgreSQL and Redis.

Outside the day job I ship small products end to end: native macOS apps in Swift, network tooling in Go, and
MCP servers in Python that put real data in front of LLMs.

> I lean toward boring, well-instrumented code: the kind that wakes up healthy on Monday morning.

<br>

### <samp>02 · artifacts</samp>

**[Lanes](https://github.com/UmutKDev/Lanes)** &nbsp;<samp>swift · macos</samp><br>
A menu-bar app for running several Claude accounts side by side, each with its own window, its own Claude Code
sessions and rule-based `claude://` link routing. Ships as a signed DMG with Sparkle updates, a Homebrew cask
and a Safari extension.<br>
<sub>Unofficial. Not affiliated with Anthropic.</sub>

**[Slipstream](https://github.com/UmutKDev/Slipstream)** &nbsp;<samp>go · macos · ios</samp><br>
Gets around ISP SNI filtering and DNS poisoning without a VPN, using TLS record splitting, TCP segmentation and
DNS over HTTPS. Per-ISP profiles and auto-probing pick the strategy; the iPhone build runs the same Go engine
in a Packet Tunnel via gomobile.

**[myanimelist-mcp](https://github.com/UmutKDev/myanimelist-mcp)** &nbsp;<samp>python · mcp · pypi</samp><br>
An MCP server that turns your MyAnimeList lists, stats, rankings and seasons into 20 tools, plus an MCP Apps
UI that renders interactive views right inside the chat. Try it with `uvx myanimelist-mcp`.

**[enabiz-mcp](https://github.com/UmutKDev/enabiz-mcp)** &nbsp;<samp>python · mcp · pypi · ghcr</samp><br>
A local MCP server for your own E-Nabız record, Türkiye's national personal health record: 47 tools across
20 data areas. Health data stays read-only, SMS two-factor sign-in keeps a human in the loop, and appointment
booking needs an explicit two-step confirmation.

**[Storage](https://github.com/UmutKDev/zen-storage-frontend)** &nbsp;<samp>next.js · nestjs · s3</samp><br>
Self-built cloud storage with passkey and TOTP sign-in, S3-compatible object storage, real-time updates
over WebSockets and an in-browser code editor. Next.js 16 on the front, NestJS 11 on the
[API](https://github.com/UmutKDev/zen-storage-backend).

<sub>Most of the day job lives behind NDAs and prod auth walls.</sub>

<br>

### <samp>03 · payload</samp>

```yaml
lang:  [typescript, swift, go, python]
web:   [react, next.js, tailwind, radix]
api:   [node.js, nestjs, rest, swagger]
data:  [postgresql, redis, mongodb]
apple: [swift 6, swiftui, appkit]
net:   [go, tls, doh, gomobile]
ai:    [python, fastmcp, mcp apps]
ship:  [docker, aws, vercel, actions]
test:  [vitest, playwright, pytest]
```

<br>

### <samp>04 · releases</samp>

<!-- releases:start -->
<samp>2026-12-27</samp> &nbsp; **[Lanes](https://github.com/UmutKDev/Lanes)** &nbsp; [`v1.4.0-121`](https://github.com/UmutKDev/Lanes/releases/tag/v1.4.0-121) <sub>github</sub><!-- r:Lanes --><br>
<samp>2026-11-03</samp> &nbsp; **[Slipstream](https://github.com/UmutKDev/Slipstream)** &nbsp; [`v0.2.0`](https://github.com/UmutKDev/Slipstream/releases/tag/v0.2.0) <sub>github</sub><!-- r:Slipstream --><br>
<samp>2026-07-18</samp> &nbsp; **[myanimelist-mcp](https://github.com/UmutKDev/myanimelist-mcp)** &nbsp; [`v0.5.1`](https://pypi.org/project/myanimelist-mcp/0.5.1/) <sub>pypi</sub><!-- r:myanimelist-mcp --><br>
<samp>2026-07-15</samp> &nbsp; **[enabiz-mcp](https://github.com/UmutKDev/enabiz-mcp)** &nbsp; [`v0.3.0`](https://pypi.org/project/enabiz-mcp/0.3.0/) <sub>pypi</sub><!-- r:enabiz-mcp -->
<!-- releases:end -->

<details>
<summary><samp>numbers</samp></summary>
<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./profile/stats-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./profile/stats-light.svg">
  <img alt="Public GitHub activity: commits, pull requests, merged pull requests and contributions" src="./profile/stats-light.svg" width="410" align="top">
</picture>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./profile/top-langs-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./profile/top-langs-light.svg">
  <img alt="Most used languages across public repositories" src="./profile/top-langs-light.svg" width="410" align="top">
</picture>

<sub>Public repositories only. Regenerated daily by GitHub Actions.</sub>
</details>

<br>

### <samp>05 · open channel</samp>

Available for remote or hybrid work. The quickest way to reach me is [LinkedIn](https://www.linkedin.com/in/umutkdev/)
or [Discord](https://discord.com/users/312962543591096322); everything else lives on [umutk.me](https://umutk.me).

<p align="right"><samp>~/umutk $ exit</samp></p>
