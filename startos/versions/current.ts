import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

/** Whether users may downgrade to an earlier release. */
const ALLOW_DOWNGRADE = false

export const current = VersionInfo.of({
  version: '1.11.0:3',
  releaseNotes: {
    en_US: `- Fix: a health check could get stuck, and stopping the service could take longer than it should.
- Fix: when the payout address and the node are on different chains, switching the node back now brings the pool up again. Before, it stayed stopped until you ran Configure.`,
    es_ES: `- Corrección: una comprobación de estado podía quedarse bloqueada y detener el servicio podía tardar más de lo debido.
- Corrección: si la dirección de pago y el nodo están en cadenas distintas, volver al nodo correcto ahora pone el pool en marcha de nuevo. Antes seguía detenido hasta ejecutar Configurar.`,
    de_DE: `- Korrektur: Eine Zustandsprüfung konnte hängen bleiben, und das Stoppen des Dienstes konnte länger dauern als nötig.
- Korrektur: Wenn Auszahlungsadresse und Node auf verschiedenen Chains liegen, läuft der Pool nach dem Zurückwechseln des Nodes jetzt wieder an. Bisher blieb er gestoppt, bis Sie Konfigurieren ausführten.`,
    pl_PL: `- Poprawka: kontrola stanu mogła się zawiesić, a zatrzymanie usługi mogło trwać dłużej, niż powinno.
- Poprawka: gdy adres wypłat i węzeł są na różnych łańcuchach, powrót do właściwego węzła teraz ponownie uruchamia pulę. Wcześniej pozostawała zatrzymana do czasu użycia akcji Konfiguruj.`,
    fr_FR: `- Correction : une vérification d’état pouvait rester bloquée et l’arrêt du service pouvait prendre plus de temps que nécessaire.
- Correction : si l’adresse de paiement et le nœud sont sur des chaînes différentes, revenir au bon nœud relance maintenant le pool. Avant, il restait arrêté jusqu’à ce que vous exécutiez Configurer.`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: ALLOW_DOWNGRADE ? async () => {} : IMPOSSIBLE,
  },
})
