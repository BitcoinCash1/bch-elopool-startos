import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

/** Whether users may downgrade to an earlier release. */
const ALLOW_DOWNGRADE = false

export const current = VersionInfo.of({
  version: '1.11.0:4',
  releaseNotes: {
    en_US: `- Fix: a health check could get stuck, and stopping the service could take longer than it should.
- Fix: when the payout address and the node are on different chains, switching the node back now brings the pool up again. Before, it stayed stopped until you ran Configure.
- Fix: miners now get new work right after a new block. Before, they could keep working on the old block for up to 5 seconds.
- Fix: the health checks no longer show a stopped node as fine, and they recover soon after the node is back.
- Fix: the dashboard never counted found blocks. Round Progress and Luck are now right too.
- The pool's log of the previous run is kept.
- The package shows the logo of the CashStratum project.`,
    es_ES: `- Corrección: una comprobación de estado podía quedarse bloqueada y detener el servicio podía tardar más de lo debido.
- Corrección: si la dirección de pago y el nodo están en cadenas distintas, volver al nodo correcto ahora pone el pool en marcha de nuevo. Antes seguía detenido hasta ejecutar Configurar.
- Corrección: los mineros reciben ahora trabajo nuevo justo después de un bloque nuevo. Antes podían seguir trabajando en el bloque anterior hasta 5 segundos.
- Corrección: las comprobaciones de estado ya no muestran como correcto un nodo detenido, y se recuperan poco después de que el nodo vuelva.
- Corrección: el panel nunca contaba los bloques encontrados. El progreso de la ronda y la suerte también son correctos ahora.
- Se conserva el registro del pool de la ejecución anterior.
- El paquete muestra el logotipo del proyecto CashStratum.`,
    de_DE: `- Korrektur: Eine Zustandsprüfung konnte hängen bleiben, und das Stoppen des Dienstes konnte länger dauern als nötig.
- Korrektur: Wenn Auszahlungsadresse und Node auf verschiedenen Chains liegen, läuft der Pool nach dem Zurückwechseln des Nodes jetzt wieder an. Bisher blieb er gestoppt, bis Sie Konfigurieren ausführten.
- Korrektur: Miner erhalten jetzt direkt nach einem neuen Block neue Arbeit. Bisher konnten sie bis zu 5 Sekunden am alten Block weiterarbeiten.
- Korrektur: Die Zustandsprüfungen zeigen einen gestoppten Node nicht mehr als in Ordnung an und erholen sich kurz nach seiner Rückkehr.
- Korrektur: Das Dashboard zählte gefundene Blöcke nie. Rundenfortschritt und Glück stimmen jetzt ebenfalls.
- Das Pool-Log des vorherigen Laufs bleibt erhalten.
- Das Paket zeigt das Logo des Projekts CashStratum.`,
    pl_PL: `- Poprawka: kontrola stanu mogła się zawiesić, a zatrzymanie usługi mogło trwać dłużej, niż powinno.
- Poprawka: gdy adres wypłat i węzeł są na różnych łańcuchach, powrót do właściwego węzła teraz ponownie uruchamia pulę. Wcześniej pozostawała zatrzymana do czasu użycia akcji Konfiguruj.
- Poprawka: koparki dostają teraz nową pracę zaraz po nowym bloku. Wcześniej mogły pracować nad starym blokiem jeszcze przez 5 sekund.
- Poprawka: kontrole stanu nie pokazują już zatrzymanego węzła jako sprawnego i wracają do normy wkrótce po jego powrocie.
- Poprawka: panel nigdy nie liczył znalezionych bloków. Postęp rundy i szczęście są teraz również poprawne.
- Dziennik kopalni z poprzedniego uruchomienia jest zachowywany.
- Pakiet pokazuje logo projektu CashStratum.`,
    fr_FR: `- Correction : une vérification d’état pouvait rester bloquée et l’arrêt du service pouvait prendre plus de temps que nécessaire.
- Correction : si l’adresse de paiement et le nœud sont sur des chaînes différentes, revenir au bon nœud relance maintenant le pool. Avant, il restait arrêté jusqu’à ce que vous exécutiez Configurer.
- Correction : les mineurs reçoivent désormais du nouveau travail juste après un nouveau bloc. Avant, ils pouvaient continuer sur l’ancien bloc jusqu’à 5 secondes.
- Correction : les vérifications d’état n’indiquent plus qu’un nœud arrêté fonctionne, et elles se rétablissent peu après son retour.
- Correction : le tableau de bord ne comptait jamais les blocs trouvés. La progression du round et la chance sont désormais justes elles aussi.
- Le journal du pool de l’exécution précédente est conservé.
- Le paquet affiche le logo du projet CashStratum.`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: ALLOW_DOWNGRADE ? async () => {} : IMPOSSIBLE,
  },
})
