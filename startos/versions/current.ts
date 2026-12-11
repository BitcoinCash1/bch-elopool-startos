import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

/** Whether users may downgrade to an earlier release. */
const ALLOW_DOWNGRADE = false

export const current = VersionInfo.of({
  version: '1.10.1:0',
  releaseNotes: {
    en_US: 'Updates EloPool (ckpool) to upstream 1.10.1.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: ALLOW_DOWNGRADE ? async () => {} : IMPOSSIBLE,
  },
})
