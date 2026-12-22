import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

/** Whether users may downgrade to an earlier release. */
const ALLOW_DOWNGRADE = false

export const current = VersionInfo.of({
  version: '1.11.0:2',
  releaseNotes: {
    en_US: `- Updates the pool software to CashStratum v1.11.0. The two earlier 1.11.0 packages did not build, so this is the first one you can install.
- Starting Difficulty is also the default minimum on the solo port, and its description now says so.
- The health check reports a payout address the node rejects. Before, it did not recognise the message of the new pool software.
- Connection Info leaves out the internal address startos.internal, which miners cannot reach. When no other address is enabled, it points to the mining interfaces.`,
    es_ES: `- Actualiza el software del pool a CashStratum v1.11.0. Los dos paquetes 1.11.0 anteriores no se pudieron compilar, así que este es el primero que puedes instalar.
- La dificultad inicial es también el mínimo predeterminado en el puerto de minería en solitario, y su descripción ahora lo indica.
- La comprobación de estado avisa cuando el nodo rechaza la dirección de pago. Antes no reconocía el mensaje del nuevo software.
- Información de conexión omite la dirección interna startos.internal, inaccesible para los mineros. Si no hay otra dirección activada, remite a las interfaces de minería.`,
    de_DE: `- Aktualisiert die Pool-Software auf CashStratum v1.11.0. Die beiden früheren 1.11.0-Pakete ließen sich nicht bauen, daher ist dies das erste installierbare.
- Die Start-Schwierigkeit ist am Solo-Port auch die standardmäßige Mindestschwierigkeit, und ihre Beschreibung sagt das jetzt.
- Die Statusprüfung meldet eine vom Knoten abgelehnte Auszahlungsadresse. Bisher erkannte sie die Meldung der neuen Pool-Software nicht.
- Verbindungsinformationen lässt die interne Adresse startos.internal weg, die Miner nicht erreichen können. Ist keine andere Adresse aktiviert, verweist die Aktion auf die Mining-Schnittstellen.`,
    pl_PL: `- Aktualizuje oprogramowanie puli do CashStratum v1.11.0. Dwóch wcześniejszych pakietów 1.11.0 nie udało się zbudować, więc ten jest pierwszym, który można zainstalować.
- Trudność początkowa jest też domyślnym minimum na porcie solo, a jej opis teraz o tym informuje.
- Kontrola stanu zgłasza adres wypłaty odrzucony przez węzeł. Wcześniej nie rozpoznawała komunikatu nowego oprogramowania.
- Informacje o połączeniu pomijają wewnętrzny adres startos.internal, niedostępny dla koparek. Gdy żaden inny adres nie jest włączony, odsyłają do interfejsów kopania.`,
    fr_FR: `- Met à jour le logiciel du pool vers CashStratum v1.11.0. Les deux paquets 1.11.0 précédents n’ont pas pu être compilés, celui-ci est donc le premier installable.
- La difficulté de départ est aussi le minimum par défaut sur le port solo, et sa description l’indique désormais.
- Le contrôle de santé signale une adresse de paiement refusée par le nœud. Auparavant, il ne reconnaissait pas le message du nouveau logiciel.
- Infos de connexion omet l’adresse interne startos.internal, inaccessible aux mineurs. Si aucune autre adresse n’est activée, elle renvoie aux interfaces de minage.`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: ALLOW_DOWNGRADE ? async () => {} : IMPOSSIBLE,
  },
})
