import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '1.11.0:0',
  releaseNotes: {
    en_US: `- Moved from archived skaisser/ckpool to CashStratum v1.11.0 (cashstratum/cashstratum), built on Debian Bookworm with upstream tests enabled.
- Starting Difficulty now also applies to the solo port (sets highdiff to match startdiff).
- Connection Info no longer lists the internal bridge address (startos.internal) that external miners cannot reach on StartOS 0.4.3.
- Fix: a health check could get stuck, and stopping the service could take longer than it should.
- Fix: when the payout address and the node are on different chains, switching the node back now brings the pool up again. Before, it stayed stopped until you ran Configure.`,
    es_ES: `- Migrado del repositorio archivado skaisser/ckpool a CashStratum v1.11.0 (cashstratum/cashstratum), compilado en Debian Bookworm con las pruebas oficiales activadas.
- La dificultad inicial ahora también se aplica al puerto solo (establece highdiff igual que startdiff).
- Información de conexión ya no muestra la dirección interna del puente (startos.internal) que los mineros externos no pueden alcanzar en StartOS 0.4.3.
- Corrección: una comprobación de estado podía quedarse bloqueada y detener el servicio podía tardar más de lo debido.
- Corrección: si la dirección de pago y el nodo están en cadenas distintas, volver al nodo correcto ahora pone el pool en marcha de nuevo. Antes seguía detenido hasta ejecutar Configurar.`,
    de_DE: `- Vom archivierten skaisser/ckpool auf CashStratum v1.11.0 (cashstratum/cashstratum) umgestellt, unter Debian Bookworm mit aktivierten Upstream-Tests gebaut.
- Die Startschwierigkeit gilt jetzt auch für den Solo-Port (setzt highdiff gleich startdiff).
- Verbindungsinformationen zeigt die interne Bridge-Adresse (startos.internal), die externe Miner unter StartOS 0.4.3 nicht erreichen können, nicht mehr an.
- Korrektur: Eine Zustandsprüfung konnte hängen bleiben, und das Stoppen des Dienstes konnte länger dauern als nötig.
- Korrektur: Wenn Auszahlungsadresse und Node auf verschiedenen Chains liegen, läuft der Pool nach dem Zurückwechseln des Nodes jetzt wieder an. Bisher blieb er gestoppt, bis Sie Konfigurieren ausführten.`,
    pl_PL: `- Przeniesiono z zarchiwizowanego skaisser/ckpool do CashStratum v1.11.0 (cashstratum/cashstratum), zbudowanego na Debian Bookworm z włączonymi testami upstream.
- Początkowa trudność obowiązuje teraz także na porcie solo (ustawia highdiff równy startdiff).
- Informacje o połączeniu nie wyświetlają już wewnętrznego adresu mostka (startos.internal), do którego zewnętrzne koparki nie mają dostępu w StartOS 0.4.3.
- Poprawka: kontrola stanu mogła się zawiesić, a zatrzymanie usługi mogło trwać dłużej, niż powinno.
- Poprawka: gdy adres wypłat i węzeł są na różnych łańcuchach, powrót do właściwego węzła teraz ponownie uruchamia pulę. Wcześniej pozostawała zatrzymana do czasu użycia akcji Konfiguruj.`,
    fr_FR: `- Migré du dépôt archivé skaisser/ckpool vers CashStratum v1.11.0 (cashstratum/cashstratum), compilé sous Debian Bookworm avec les tests amont activés.
- La difficulté de départ s’applique désormais aussi au port solo (highdiff aligné sur startdiff).
- Infos de connexion n’affiche plus l’adresse de pont interne (startos.internal) inaccessible aux mineurs externes sous StartOS 0.4.3.
- Correction : une vérification d’état pouvait rester bloquée et l’arrêt du service pouvait prendre plus de temps que nécessaire.
- Correction : si l’adresse de paiement et le nœud sont sur des chaînes différentes, revenir au bon nœud relance maintenant le pool. Avant, il restait arrêté jusqu’à ce que vous exécutiez Configurer.`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
