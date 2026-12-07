import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

/** Whether users may downgrade to an earlier release. */
const ALLOW_DOWNGRADE = false

export const current = VersionInfo.of({
  version: '1.9.0:0',
  releaseNotes: {
    en_US:
      "The pool software moves to CashStratum v1.9.0, the maintained continuation of skaisser's ckpool. The name, logo and your settings stay the same. New installs default to a 2% solo fee that supports the developers: 80% to the CashStratum author and 20% to the maintainer of this package. Existing installs keep paying the fee to their own payout address. Change either in Configure; a fee of 0 turns it off. Knuth works as a node again, once Knuth is updated to 1.10.0:1. Requires a node package that publishes its RPC login on its public volume.",
    es_ES:
      'El software del pool pasa a CashStratum v1.9.0, la continuación mantenida del ckpool de skaisser. El nombre, el logo y su configuración no cambian. Las instalaciones nuevas usan por defecto una comisión de solo del 2% que apoya a los desarrolladores: 80% para el autor de CashStratum y 20% para el mantenedor de este paquete. Las instalaciones existentes siguen pagando la comisión a su propia dirección de cobro. Cambie ambas cosas en Configurar; una comisión de 0 la desactiva. Knuth vuelve a funcionar como nodo una vez actualizado a 1.10.0:1.',
    de_DE:
      'Die Pool-Software wechselt zu CashStratum v1.9.0, der gepflegten Fortführung von skaissers ckpool. Name, Logo und Ihre Einstellungen bleiben gleich. Neue Installationen nutzen standardmäßig eine Solo-Gebühr von 2 %, die die Entwickler unterstützt: 80 % an den Autor von CashStratum, 20 % an den Betreuer dieses Pakets. Bestehende Installationen zahlen die Gebühr weiter an ihre eigene Auszahlungsadresse. Beides lässt sich unter Konfigurieren ändern; eine Gebühr von 0 schaltet sie ab. Knuth funktioniert wieder als Knoten, sobald Knuth auf 1.10.0:1 aktualisiert ist.',
    pl_PL:
      'Oprogramowanie kopalni przechodzi na CashStratum v1.9.0, utrzymywaną kontynuację ckpool autorstwa skaisser. Nazwa, logo i Twoje ustawienia pozostają bez zmian. Nowe instalacje domyślnie mają prowizję solo 2% wspierającą twórców: 80% dla autora CashStratum i 20% dla opiekuna tego pakietu. Istniejące instalacje nadal wypłacają prowizję na własny adres wypłat. Oba ustawienia zmienisz w Konfiguruj; prowizja 0 ją wyłącza. Knuth znów działa jako węzeł po aktualizacji do 1.10.0:1.',
    fr_FR:
      'Le logiciel du pool passe à CashStratum v1.9.0, la suite maintenue du ckpool de skaisser. Le nom, le logo et vos réglages ne changent pas. Les nouvelles installations utilisent par défaut des frais de solo de 2 % qui soutiennent les développeurs : 80 % pour l’auteur de CashStratum et 20 % pour le mainteneur de ce paquet. Les installations existantes continuent de verser les frais à leur propre adresse de paiement. Modifiez l’un ou l’autre dans Configurer ; des frais de 0 les désactivent. Knuth fonctionne de nouveau comme nœud une fois mis à jour en 1.10.0:1.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: ALLOW_DOWNGRADE ? async () => {} : IMPOSSIBLE,
  },
})
