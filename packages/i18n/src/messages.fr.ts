/*
 * Tone rules from the charte graphique, section "Contenu et ton":
 * say what the user does, never what the system does.
 * Good: "Trouver du gaz", "Vendeur disponible", "Confirmer la demande", "Réessayer".
 * Never raw HTTP codes, never "Erreur 500", never "Timeout d'offre".
 */

export const fr = {
  'app.tagline': 'Le gaz près de chez vous.',
  'app.productMessage': 'Trouvez. Comparez. Commandez.',

  'common.retry': 'Réessayer',
  'common.cancel': 'Annuler',
  'common.save': 'Enregistrer',
  'common.close': 'Fermer',
  'common.loading': 'Chargement…',
  'common.search': 'Rechercher',
  'common.confirm': 'Confirmer',
  'common.back': 'Retour',
  'common.next': 'Suivant',
  'common.empty': 'Rien à afficher pour le moment.',
  'common.language': 'Langue',

  'error.generic': 'Une erreur est survenue. Réessayez.',
  'error.network': 'Connexion indisponible. Vérifiez votre réseau puis réessayez.',
  'error.rateLimited': 'Trop de recherches. Attendez un instant puis réessayez.',
  'error.unauthorized': 'Votre session a expiré. Reconnectez-vous.',
  'error.forbidden': 'Accès refusé.',
  'error.notFound': 'Cet élément n’existe pas ou n’est plus disponible.',
  'error.validation': 'Vérifiez les champs signalés.',

  'login.title': 'Connexion administrateur',
  'login.email': 'Adresse e-mail',
  'login.password': 'Mot de passe',
  'login.submit': 'Se connecter',
  'login.wrongCredentials': 'Identifiants incorrects.',

  'find.title': 'Trouver du gaz',
  'find.subtitle': 'Vendeurs disponibles près de vous',
  'find.useMyLocation': 'Utiliser ma position',
  'find.enterQuarter': 'Saisir un quartier',
  'find.map': 'Carte',
  'find.list': 'Liste',
  'find.open': 'Ouvert',
  'find.kmAway': '{distance} km',
  'find.station': 'Station',
  'find.withEmptyBottle': 'J’ai une bouteille vide à échanger',
  'find.pickup': 'Je viens récupérer',
  'find.delivery': 'Livraison',
  'find.quoteTotal': 'Total',
  'find.quoteUnitPrice': 'Bouteille',
  'find.quoteDeliveryFee': 'Livraison',
} as const;

export type MessageKey = keyof typeof fr;
