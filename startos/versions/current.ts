import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '1.11.0:0',
  releaseNotes: {
    en_US: `- Moved from archived skaisser/ckpool to CashStratum v1.11.0 (cashstratum/cashstratum), built on Debian Bookworm with upstream tests enabled and with Stratum V2 support (--enable-sv2).
- Starting Difficulty now also applies to the solo port (sets highdiff to match startdiff).
- Connection Info no longer lists the internal bridge address (startos.internal) that external miners cannot reach on StartOS 0.4.3.`,
    es_ES: `- Migrado del repositorio archivado skaisser/ckpool a CashStratum v1.11.0 (cashstratum/cashstratum), compilado en Debian Bookworm con las pruebas oficiales activadas y con soporte de Stratum V2 (--enable-sv2).
- La dificultad inicial ahora también se aplica al puerto solo (establece highdiff igual que startdiff).
- Información de conexión ya no muestra la dirección interna del puente (startos.internal) que los mineros externos no pueden alcanzar en StartOS 0.4.3.`,
    de_DE: `- Vom archivierten skaisser/ckpool auf CashStratum v1.11.0 (cashstratum/cashstratum) umgestellt, unter Debian Bookworm mit aktivierten Upstream-Tests und mit aktivierter Stratum-V2-Unterstützung (--enable-sv2) gebaut.
- Die Startschwierigkeit gilt jetzt auch für den Solo-Port (setzt highdiff gleich startdiff).
- Verbindungsinformationen zeigt die interne Bridge-Adresse (startos.internal), die externe Miner unter StartOS 0.4.3 nicht erreichen können, nicht mehr an.`,
    pl_PL: `- Przeniesiono z zarchiwizowanego skaisser/ckpool do CashStratum v1.11.0 (cashstratum/cashstratum), zbudowanego na Debian Bookworm z włączonymi testami upstream i obsługą Stratum V2 (--enable-sv2).
- Początkowa trudność obowiązuje teraz także na porcie solo (ustawia highdiff równy startdiff).
- Informacje o połączeniu nie wyświetlają już wewnętrznego adresu mostka (startos.internal), do którego zewnętrzne koparki nie mają dostępu w StartOS 0.4.3.`,
    fr_FR: `- Migré du dépôt archivé skaisser/ckpool vers CashStratum v1.11.0 (cashstratum/cashstratum), compilé sous Debian Bookworm avec les tests amont activés et la prise en charge de Stratum V2 (--enable-sv2).
- La difficulté de départ s’applique désormais aussi au port solo (highdiff aligné sur startdiff).
- Infos de connexion n’affiche plus l’adresse de pont interne (startos.internal) inaccessible aux mineurs externes sous StartOS 0.4.3.`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
