<p align="center">
  <img src="icon.svg" alt="EloPool Logo" width="21%">
</p>

# EloPool on StartOS

> Everything not listed in this document should behave the same as upstream
> EloPool. If a feature, setting, or behavior is not mentioned here, the
> upstream documentation is accurate and fully applicable — see the
> Documentation section of `instructions.md` for links.

[EloPool](https://github.com/cashstratum/cashstratum) runs CashStratum (formerly skaisser's ckpool), a Bitcoin Cash fork of ckpool: a mining pool your hardware connects to over stratum, building block templates from your own node. This package runs it as **two pools at once** — shared and solo — plus a dashboard, against whichever of the four Bitcoin Cash nodes you choose.

- **Upstream repo:** <https://github.com/cashstratum/cashstratum>
- **Wrapper repo:** <https://github.com/Start9-Community/bch-elopool-startos>

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

One image, built here, running three times.

| Property      | Value                                     |
| ------------- | ----------------------------------------- |
| Image         | Built from this repo's `Dockerfile`       |
| Architectures | x86_64, aarch64                           |
| Command       | The pool in two modes, plus the dashboard |

| Subcontainer | Purpose                                    |
| ------------ | ------------------------------------------ |
| `pool-sub`   | The shared pool — attach here for its logs |
| `solo-sub`   | The solo pool, same image, different mode  |
| `ui-sub`     | The dashboard                              |

**The image is built from source, natively for each architecture.** Cross-building it on one platform would put the wrong binaries in the other architecture's image while the manifest claimed otherwise.

The build clones CashStratum's pinned release tag and fails unless the tag resolves to the pinned commit and carries a valid SSH signature from the pinned key, one of the signing keys on the fork author's GitHub account. It builds with `--enable-sv2` and libsodium so the binary includes Stratum V2 support; the package's generated configurations still expose the Stratum V1 endpoints only.

## Volume and Data Layout

One volume, plus a read-only view of what the selected node publishes for its dependents.

| Volume                   | Mount Point                           | Purpose                                                    |
| ------------------------ | ------------------------------------- | ---------------------------------------------------------- |
| `main`                   | `/data`                               | Both pools' configuration and logs                         |
| The node's `public` (ro) | `/mnt/node-public`, package code only | `rpc/rpc.json`: the node's chain, sync state and RPC login |

| Path         | Written by                 | Holds                                       |
| ------------ | -------------------------- | ------------------------------------------- |
| `pool/`      | `main` and the shared pool | Its config, and its share and block history |
| `solo/`      | `main` and the solo pool   | The same, for solo                          |
| `dashboard/` | The shared pool            | The node figures the dashboard shows        |
| `store.json` | Actions                    | Everything the user configures              |

**The dashboard's subcontainer mounts only `pool/log`, `solo/log` and `dashboard/` (read-only)**, so it never holds the node's RPC login: the shared pool's entrypoint queries the node every 5 seconds and writes the few figures the dashboard shows to `dashboard/node-stats.json`. A copy older than 20 seconds is reported as the node being unavailable.

**The two pools keep entirely separate state**, in sibling directories — separate configurations, separate logs, separate totals.

**Share-log retention is per pool.** The dashboard keeps and counts the newest share-log files, up to 500 of them and 16 MiB in all (the newest file is always kept, and read only up to that size), and removes empty height directories untouched for an hour. The entrypoint refreshes the current and next two height directories every 30 seconds to protect live logging paths from that cleanup.

**Only what the node publishes for its dependents is mounted, and only into the package's own container** — no subcontainer sees any of the node's files. What is read from it is which chain the node is on, whether it reports itself synced, and — for three of the four nodes — the RPC credentials it published there. The chain and credentials are read reactively, so a node that switches chains or changes its RPC login restarts the service onto it.

## File Models

Two models, one of which is written twice.

| File          | Format | Modelled                | Written by         |
| ------------- | ------ | ----------------------- | ------------------ |
| `ckpool.conf` | JSON   | Yes — `FileHelper.json` | `main`, per pool   |
| `store.json`  | JSON   | Yes — `FileHelper.json` | Actions and `main` |

**Both pool configurations are generated in full at every start**, from the stored settings plus the node address resolved at that moment. A hand-edit does not survive.

The store holds the node selection, the payout address, the fee, the pool identifier and starting difficulty, the Flowee credential, and two pieces of bookkeeping — the "wipe on next start" flag and the last-seen chain, both of which `main` writes itself and are therefore deliberately outside its reactive read.

## Dependencies

Four declared, all optional, **exactly one enabled** — whichever node you select.

| Dependency          | Required         | Version         | Health checks required | Why                            |
| ------------------- | ---------------- | --------------- | ---------------------- | ------------------------------ |
| Bitcoin Cash Node   | Only if selected | `>=29.0.0:17`   | `primary`              | Block templates and submission |
| Bitcoin Cash Daemon | Only if selected | `>=0.22.2:8`    | `rpc-plaintext`        | The same                       |
| Flowee the Hub      | Only if selected | `>=2026.5.2:19` | `primary`              | The same                       |
| Knuth               | Only if selected | `>=1.10.0:1`    | `primary`              | The same                       |

**They are gated on being up, not on being synced** — a node's initial sync takes days, and reporting that the chain is behind is more useful than refusing to start for the duration. The Node health check is what reports it.

**Each node is dialed differently:** Bitcoin Cash Node and Knuth remap their RPC port per chain, so which port to resolve depends on the chain the node is on; Knuth serves JSON-RPC only when it is turned on and builds block templates only in its full database mode, so selecting it raises a task on Knuth to set both; Bitcoin Cash Daemon is dialed through its plaintext proxy so no certificate has to be trusted; and **Flowee keeps only a hash of each RPC password**, so this package mints its own credential and asks Flowee to register it.

A task this package raised on a node you have switched away from is hidden while that node is not selected; it returns if you select that node again.

## Network Access and Interfaces

Three interfaces.

| Interface | Id            | Type | Port | Description                        |
| --------- | ------------- | ---- | ---- | ---------------------------------- |
| Shared    | `pool-mining` | p2p  | 3333 | The shared pool's stratum endpoint |
| Solo      | `solo-mining` | p2p  | 4567 | The solo pool's stratum endpoint   |
| Dashboard | `web-ui`      | ui   | 80   | Hashrate, shares, workers, blocks  |

**Which pool a miner is on is decided purely by which port it connects to**, and the difference between them is a single flag in ckpool.

| Pool       | Who a found block pays      | What your fee does                    |
| ---------- | --------------------------- | ------------------------------------- |
| **Shared** | The operator — your address | Nothing. The fee is set to zero here. |
| **Solo**   | The miner that found it     | Takes its configured percentage       |

**Shared mining pays the whole block to your payout address**, and settling with the miners who contributed is then between you and them, off-chain. A pool fee on that endpoint would only take a cut of your own reward, so the package writes it as zero.

**Solo mining pays the finder**, which is what gives a fee something to take a share of. The fee is a percentage, and CashStratum refuses to start when a fee is set without a valid address for it. The package writes the address alongside the fee whenever the fee is non-zero: the developers' on a new install, or your payout address, as chosen in Configure.

**A solo miner's username is its payout address.** A username that is not an address at all mines to your payout address instead; one shaped like an address that fails its checksum or belongs to another chain is refused at login.

Its sibling package, ASICSeer, has no solo mode at all, because its upstream has none.

Both stratum ports are raw TCP and **advertise themselves with a `stratum+tcp://` scheme** rather than an HTTP one, so an address can be copied straight into mining hardware.

**Stratum is unencrypted** — that is the protocol, not a choice here.

**Nothing is authenticated**, on either stratum port or the dashboard. Anyone who can reach a port can mine there, and anyone who can reach the dashboard sees your statistics.

**The dashboard's Delete button hides a worker's row until that worker's next share**; its statistics stay on disk. The request is refused unless it comes from the dashboard page itself (a same-origin `Origin` and the `X-Requested-With: elopool-dashboard` header). The page is served with a Content-Security-Policy that allows only its own script and no inline handlers, and the stats JSON under `/api/` carries no CORS header.

## Installation and First-Run Flow

Install raises **two `critical` tasks**: choose the node, and set the payout address. Neither can be skipped — a pool with no node has no work, and shared mining with no address has nowhere to pay a block.

Selecting **Flowee** raises a third task, on Flowee rather than here, asking it to register the credential this package generated.

Once the node is running, both pools write their configurations, start, and accept miners.

**Neither pool refuses to start over a fixable problem.** A node that is not installed, a missing payout address, an address on the wrong chain, or an unreachable node brings the service up with a single failing health check that says which.

## Actions

Four actions.

### Select Node Backend

Chooses which of the four Bitcoin Cash nodes both pools mine against.

- **What it changes:** the selection, and through it the dependency, the mount, and the RPC address.
- **Cost:** both pools restart onto the new node.
- **Nothing is preselected** until a node has been chosen once; after that the form opens on the current node.
- **Choosing Flowee raises the credential task on Flowee**, from here rather than from the dependency declaration — which re-runs on every init and would keep asking.

### Configure

The payout address, the fee, the pool identifier written into blocks, and the starting difficulty.

- **The address does two jobs**: it is where a shared block pays, and it is where the solo fee goes if you choose to keep it. On a new install the fee is 2% and goes to the developers of CashStratum and of this package.
- **The fee applies to solo only** — see [Network Access and Interfaces](#network-access-and-interfaces).
- **Starting Difficulty** sets `startdiff` and `highdiff`. The solo port uses `highdiff` as its initial difficulty and default vardiff floor.
- **The address is checked against the node's chain by prefix**, locally. The node is not asked, because this fork decodes Cash addresses itself and never needed to.

### Wipe Mining State

Clears both pools' log directories: their totals, per-miner statistics, share logs and ckpool's own log files. Coins already mined are untouched.

- **What it changes:** sets a flag; the clearing happens on the next start, before the pools launch — because ckpool reloads its totals from its own status file at start.

### Connection Info

Shows what to type into mining hardware for each endpoint.

- **Requires the service to be running.**

## Tasks

Up to four, one of which lands on another package.

| Task                | Raised on    | Severity    | Raised when                                        | Cleared when           |
| ------------------- | ------------ | ----------- | -------------------------------------------------- | ---------------------- |
| Select Node Backend | This package | `critical`  | Install                                            | The action runs        |
| Configure           | This package | `critical`  | Install                                            | The action runs        |
| Configure (address) | This package | `important` | A start with no address, or one on the wrong chain | A valid address is set |
| Register credential | `flowee`     | `critical`  | Flowee is selected                                 | Flowee registers it    |

The address task is raised from the start-up path with its own replay key, so it reappears whenever the address goes missing or stops matching the chain. It is `important`, not `critical`: StartOS does not start a service again while a critical task is open, so switching the node back to the address's chain could not bring the pool up.

## Health Checks

Four checks.

| Check         | Displayed as    | Method                                     |
| ------------- | --------------- | ------------------------------------------ |
| `pool`        | "Shared Mining" | The shared pool's log, then its port       |
| `solo`        | "Solo Mining"   | The solo pool's log, then its port         |
| `ui`          | "Web Dashboard" | The dashboard's port                       |
| `node-status` | "Node"          | The node's `rpc.json`, read from the mount |

**Each mining check reads the log before probing its port.** ckpool holds the stratum port open even when it cannot get a block template, so a bare port check would report a healthy pool that mines nothing. The check looks for the two failures that produce exactly that: an address the node rejected, and a node that is not answering. CashStratum's log output strips control characters, so each message occupies one physical log line. The check matches whole physical lines in ckpool's own format (its timestamp, then `Invalid bchaddress: … !` optionally followed by more text, or `CRITICAL: No bitcoinds active!`), splitting only on LF, so miner-supplied text cannot produce a failure line.

When the node reports it is still syncing, that is reported as loading rather than blocking: **a block found on a stale tip would be orphaned**.

## Backups and Restore

The `main` volume is copied wholesale — `sdk.Backups.ofVolumes('main')`. That is both pools' settings, their generated configurations, and their share and block history.

**There are no keys here.** Payouts happen in the coinbase of a found block; this service holds no wallet and custodies nothing.

A restored instance comes back on the same node with the same address and fee, re-resolves the node's address, and continues.

## Limitations and Differences

1. **Two pools, one configuration.** Address, fee, identifier and difficulty are shared; only the mode and the ports differ.
2. **The fee only applies to solo.** On the shared pool it is written as zero, because the block already pays you.
3. **A solo fee needs an address.** CashStratum refuses to start without one, so the package always writes both.
4. **Nothing is authenticated**, on either stratum port or the dashboard.
5. **Stratum is unencrypted** — that is the protocol.
6. **A node is required but not required to be synced.** Blocks found while it is behind would be orphaned, and the Node check says so.
7. **Both configurations are regenerated at every start**; editing them directly does not survive.
8. **Changing chains wipes the statistics** for both pools, because shares counted at one chain's difficulty mean nothing on another.

---

## Quick Reference for AI Consumers

```yaml
package_id: bch-elopool
image: built from ./Dockerfile # ckpool from source, natively per arch
architectures:
  - x86_64
  - aarch64
subcontainers:
  - pool-sub # shared mode
  - solo-sub # ckpool -B (btcsolo)
  - ui-sub # mounts only pool/log, solo/log and dashboard/ (ro)
volumes:
  main: /data # pool/ and solo/ each hold a config and a log dir; dashboard/ holds node-stats.json; store.json at the root
  # the selected node's public volume is read-only at /mnt/node-public in the package container — rpc/rpc.json only
file_models:
  - pool/ckpool.conf # generated in full each start
  - solo/ckpool.conf # same, with poolfee + pooladdress
  - store.json # node selection, payout address, fee, identifier, difficulty, flowee creds
startos_managed_env_vars: [] # everything is ckpool.conf
dependencies: # all three optional; exactly one enabled at a time, from the stored selection
  - bitcoincashd # >=29.0.0:17; healthChecks: [primary]; RPC port varies per chain
  - bchd # >=0.22.2:8; healthChecks: [rpc-plaintext]; dialed via the plaintext proxy
  - flowee # >=2026.5.2:19; healthChecks: [primary]; needs a credential registered via createTask
interfaces:
  pool-mining: { type: p2p, port: 3333 } # shared; block pays bchaddress
  solo-mining: { type: p2p, port: 4567 } # solo; block pays the finder, fee to pooladdress
  web-ui: { type: ui, port: 80 }
actions:
  - select-node
  - configure
  - wipe-mining-state
  - connection-info # only-running
tasks:
  - { action: select-node, severity: critical } # install
  - { action: configure, severity: critical } # install
  - { action: configure, severity: important, replayId: payout-address } # raised from main
  - { on: flowee, action: create-dependent-credential, severity: critical }
health_checks:
  - pool # "Shared Mining"; scrapes the log before probing the port
  - solo # "Solo Mining"; same
  - ui # "Web Dashboard"
  - node-status # "Node"; the node's sync state
```
