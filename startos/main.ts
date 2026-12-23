import { ckpoolConf } from './fileModels/ckpool.conf'
import { storeJson } from './fileModels/store.json'
import { configure } from './actions/configure'
import { i18n } from './i18n'
import { sdk } from './sdk'
import {
  defaultPoolDifficulty,
  DEV_FEE_ADDRESSES,
  MAINTAINER_SHARE_BP,
  Network,
  nodeNetwork,
  nodeRpcBridge,
  nodeRpcJson,
  payoutAddressTaskReplayId,
  poolPort,
  readNodeRpc,
  rootDir,
  soloPort,
  uiPort,
} from './utils'

/**
 * Which chain an address belongs to, by prefix. The node is not asked: Flowee's
 * `validateaddress` is legacy-base58-only and calls every CashAddr invalid.
 * A prefix-less address encodes no chain, so it is not judged here.
 */
const addressChain = (
  address: string,
): 'mainnet' | 'test' | 'regtest' | null => {
  const a = address.trim().toLowerCase()
  if (a.startsWith('bitcoincash:')) return 'mainnet'
  if (a.startsWith('bchtest:')) return 'test'
  if (a.startsWith('bchreg:')) return 'regtest'
  return null
}

/** Testnet3, testnet4, scalenet and chipnet all use `bchtest:` addresses. */
const networkChain = (network: Network) =>
  network === 'mainnet' ? 'mainnet' : network === 'regtest' ? 'regtest' : 'test'

const addressPrefix = {
  mainnet: 'bitcoincash:',
  test: 'bchtest:',
  regtest: 'bchreg:',
}

const LOG_TIME = '\\[\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2}:\\d{2}\\.\\d{3}\\]'

/** Whole lines only: the pool also logs names that miners choose. */
const countPoolLogLines = (log: string, pattern: string) => {
  const line = new RegExp(`^${LOG_TIME} ${pattern}$`)
  return log.split('\n').filter((entry) => line.test(entry)).length
}

const NODE_DOWN =
  '(CRITICAL: No bitcoinds active!|No live current server in .+|Failed to get best block hash from .+)'

/** Prints the end of the logs, then after a marker only the lines of the last 30 seconds. */
const readPoolLog = (logdir: string) =>
  `tail -qn 20 ${logdir}/*.log 2>/dev/null; printf '\\nRECENT\\n'; tail -qn 300 ${logdir}/*.log 2>/dev/null | awk -v since="$(date -d '-30 seconds' '+%Y-%m-%d %H:%M:%S')" 'substr($0, 2, 19) >= since'`

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting EloPool'))

  // Mapped `.const()`, so writing these restarts the pools onto them. The
  // transient flags below are outside it: `main` writes those itself.
  const settings = await storeJson
    .read((s) => ({
      node: s.nodePackageId,
      payoutAddress: s.payoutAddress.trim(),
      poolFee: s.poolFee,
      soloFeeRecipient: s.soloFeeRecipient,
      poolIdentifier: s.poolIdentifier,
      poolDifficulty: s.poolDifficulty,
      floweeRpcUser: s.floweeRpcUser,
      floweeRpcPassword: s.floweeRpcPassword,
    }))
    .const(effects)
  const node = settings?.node ?? 'bitcoincashd'

  const mounts = sdk.Mounts.of().mountVolume({
    volume: sdk.volumes.main,
    subpath: null,
    mountpoint: rootDir,
    readonly: false,
  })

  const poolSub = sdk.SubContainer.of(
    effects,
    { imageId: 'elopool' },
    mounts,
    'pool-sub',
  )
  const soloSub = sdk.SubContainer.of(
    effects,
    { imageId: 'elopool' },
    mounts,
    'solo-sub',
  )
  // The dashboard sees the pools' logs and what the shared pool publishes
  // for it, never the configs or store that hold the node login.
  const uiSub = sdk.SubContainer.of(
    effects,
    { imageId: 'elopool' },
    sdk.Mounts.of()
      .mountVolume({
        volume: sdk.volumes.main,
        subpath: 'pool/log',
        mountpoint: `${rootDir}/pool/log`,
        readonly: false,
      })
      .mountVolume({
        volume: sdk.volumes.main,
        subpath: 'solo/log',
        mountpoint: `${rootDir}/solo/log`,
        readonly: false,
      })
      .mountVolume({
        volume: sdk.volumes.main,
        subpath: 'dashboard',
        mountpoint: `${rootDir}/dashboard`,
        readonly: true,
      }),
    'ui-sub',
  )

  /**
   * Mining is impossible: report it, rather than throw. A thrown `main`
   * crash-loops under auto-restart and leaks a mount set every cycle.
   */
  const blocked = (message: string) =>
    sdk.Daemons.of(effects).addHealthCheck('mining', {
      ready: {
        display: i18n('Mining'),
        // The result only changes when main restarts, so check once.
        gracePeriod: 0,
        trigger: async function* () {
          yield
        },
        fn: async () => ({ result: 'failure', message }) as const,
      },
      requires: [],
    })

  const nodeRpc = await readNodeRpc(effects, node)
  if (!nodeRpc) {
    return blocked(
      i18n(
        'The ${node} node is not installed, or is too old to share its network and RPC login. Install or update it, then start it.',
        { node },
      ),
    )
  }
  const reported = nodeRpc.network
  const network = nodeNetwork(reported)
  if (!network) {
    throw new Error(
      i18n('The selected node reports an unrecognized chain: ${chain}.', {
        chain: reported,
      }),
    )
  }

  const rpcAddress = await nodeRpcBridge(effects, node, network)

  // Flowee keeps only a hash of each password, so it is dialed with the
  // credential this package minted and registered on it.
  const rpcUser =
    node === 'flowee'
      ? (settings?.floweeRpcUser ?? '')
      : (nodeRpc.rpcUser ?? node)
  const rpcPassword =
    node === 'flowee'
      ? (settings?.floweeRpcPassword ?? '')
      : (nodeRpc.rpcPassword ?? '')

  const payoutAddress = settings?.payoutAddress ?? ''
  const payoutChain = addressChain(payoutAddress)

  // The payout task must not block main from rechecking the chain.
  const raisePayoutTask = (reason: string) =>
    sdk.action.createOwnTask(effects, configure, 'important', {
      replayId: payoutAddressTaskReplayId,
      reason,
    })

  if (!payoutAddress) {
    const message = i18n(
      'No payout address is set. Open Configure and set the address a found block should pay to.',
    )
    await raisePayoutTask(message)
    return blocked(message)
  }

  if (payoutChain && payoutChain !== networkChain(network)) {
    const message = i18n(
      'The payout address does not belong to the chain the node is on (${chain}). Open Configure and set an address starting ${prefix}',
      { chain: network, prefix: addressPrefix[networkChain(network)] },
    )
    await raisePayoutTask(message)
    return blocked(message)
  }

  await sdk.action.clearTask(effects, payoutAddressTaskReplayId)

  if (!rpcAddress) {
    return blocked(
      i18n(
        'The ${node} node is not reachable. The pool will start once it is installed and running.',
        { node },
      ),
    )
  }

  // ckpool reloads its totals from `{logdir}/pool/pool.status` on start, so
  // they have to go before the daemons launch. A chain change wipes them too:
  // shares counted against one chain's difficulty mean nothing on another.
  const flags = await storeJson.read().once()
  if (
    flags?.wipePending ||
    (flags?.lastNetwork && flags.lastNetwork !== network)
  ) {
    console.info(
      i18n('Clearing mining statistics (chain is now ${chain})', {
        chain: network,
      }),
    )
    await poolSub.exec([
      'sh',
      '-c',
      `rm -rf ${rootDir}/pool/log/* ${rootDir}/solo/log/*`,
    ])
  }
  await storeJson.merge(effects, { wipePending: false, lastNetwork: network })

  const identifier = settings?.poolIdentifier ?? 'EloPool'
  const startingDifficulty = settings?.poolDifficulty ?? defaultPoolDifficulty
  const common = {
    // Nothing reports new blocks to the pool, so it has to ask the node itself.
    btcd: [
      { url: rpcAddress, auth: rpcUser, pass: rpcPassword, notify: false },
    ],
    bchaddress: payoutAddress,
    blockpoll: 500,
    update_interval: 30,
    mindiff: 1,
    startdiff: startingDifficulty,
    // Ports above 4000 use highdiff as their initial difficulty and floor.
    highdiff: startingDifficulty,
    // 0 is upstream's default: no cap, vardiff follows the hardware.
    maxdiff: 0,
  }

  await ckpoolConf('pool').write(effects, {
    ...common,
    btcsig: `/${identifier}/`,
    serverurl: [`[::]:${poolPort}`],
    logdir: `${rootDir}/pool/log`,
    // Shared mining pays the whole block to `bchaddress`, so a fee here would
    // only take a cut of the operator's own reward.
    poolfee: 0,
  })

  const soloFee = settings?.poolFee ?? 1

  await ckpoolConf('solo').write(effects, {
    ...common,
    btcsig: `/${identifier}-solo/`,
    serverurl: [`[::]:${soloPort}`],
    logdir: `${rootDir}/solo/log`,
    // Solo pays the finder, so a fee has something to take a share of. It is a
    // percentage, and CashStratum refuses to start when it has no address.
    poolfee: soloFee,
    ...(soloFee > 0 &&
      (settings?.soloFeeRecipient === 'developers'
        ? {
            pooladdress: DEV_FEE_ADDRESSES.author[networkChain(network)],
            pooladdress2: DEV_FEE_ADDRESSES.maintainer[networkChain(network)],
            poolfee2_bp: MAINTAINER_SHARE_BP,
          }
        : { pooladdress: payoutAddress })),
  })

  /**
   * ckpool holds the stratum port open while unable to get a block template,
   * so a bare port check would report a pool that mines nothing.
   */
  const miningReady =
    (sub: typeof poolSub, mode: 'pool' | 'solo', port: number) => async () => {
      const log = await sub
        .exec(['sh', '-c', readPoolLog(`${rootDir}/${mode}/log`)])
        .then((r) => r.stdout?.toString() ?? '')
        .catch(() => '')
      const [last = '', recent = ''] = log.split('\nRECENT\n')

      if (countPoolLogLines(last, 'Invalid bchaddress: .+ !.*') > 0) {
        return {
          result: 'failure',
          message: i18n(
            'The node rejected the payout address. Open Configure and set one valid on ${chain}.',
            { chain: network },
          ),
        } as const
      }
      // A single refused request is no outage; a stopped node logs several lines a second.
      if (countPoolLogLines(recent, NODE_DOWN) >= 3) {
        return {
          result: 'failure',
          message: i18n(
            'The node is not answering, so there is no work to mine.',
          ),
        } as const
      }

      return sdk.healthCheck.checkPortListening(effects, port, {
        successMessage: i18n('Accepting miners on ${chain}', {
          chain: network,
        }),
        errorMessage: i18n('Starting...'),
      })
    }

  return sdk.Daemons.of(effects)
    .addDaemon('pool', {
      subcontainer: poolSub,
      exec: {
        command: ['pool-entrypoint.sh', 'pool', `${rootDir}/pool/ckpool.conf`],
        sigtermTimeout: 30_000,
      },
      ready: {
        display: i18n('Shared Mining'),
        fn: miningReady(poolSub, 'pool', poolPort),
      },
      requires: [],
    })
    .addDaemon('solo', {
      subcontainer: soloSub,
      exec: {
        command: ['pool-entrypoint.sh', 'solo', `${rootDir}/solo/ckpool.conf`],
        sigtermTimeout: 30_000,
      },
      ready: {
        display: i18n('Solo Mining'),
        fn: miningReady(soloSub, 'solo', soloPort),
      },
      requires: [],
    })
    .addDaemon('ui', {
      subcontainer: uiSub,
      exec: {
        command: ['ui-entrypoint.sh'],
        env: { POOL_PORT: String(poolPort), SOLO_PORT: String(soloPort) },
        sigtermTimeout: 10_000,
      },
      ready: {
        display: i18n('Web Dashboard'),
        fn: () =>
          sdk.healthCheck.checkPortListening(effects, uiPort, {
            successMessage: i18n('The dashboard is ready'),
            errorMessage: i18n('The dashboard is not ready'),
          }),
      },
      requires: [],
    })
    .addHealthCheck('node-status', {
      ready: {
        display: i18n('Node'),
        fn: async () => {
          // The node's `rpc.json` stays on its volume while the node is stopped.
          const status = await sdk
            .getStatus(effects, { packageId: node })
            .once()
          const current = await nodeRpcJson.read().once()
          if (!current || !status?.started) {
            return {
              result: 'failure',
              message: i18n(
                'The node is not answering, so there is no work to mine.',
              ),
            } as const
          }

          // A block found on a stale tip would be orphaned. Reported, not
          // enforced: the dashboard and miners stay usable.
          if (current.fullySynced === false) {
            return {
              result: 'loading',
              message: i18n(
                'The node is still syncing. Blocks found before it catches up would be rejected by the network.',
              ),
            } as const
          }

          return {
            result: 'success',
            message: i18n('Mining on ${chain}', { chain: network }),
          } as const
        },
      },
      requires: [],
    })
})
