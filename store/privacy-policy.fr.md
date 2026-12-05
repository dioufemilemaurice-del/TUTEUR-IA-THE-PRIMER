# Politique de confidentialité de LEON (brouillon)

## Qui sommes-nous

LEON est une application d’apprentissage de la lecture et des maths pour les enfants de 4 à 7 ans, éditée par [Raison sociale de l’éditeur]. Contact : [e-mail de contact vie privée].

Cette notice est un brouillon en cours de revue juridique. En attendant, n’entrez pas les données réelles d’un enfant.

## Ce qui reste sur l’appareil

Le prénom ou surnom de l’enfant, sa tranche d’âge et sa langue ; l’apparence du professeur créée par l’enfant ; les réponses, l’estimation des compétences et l’historique des leçons ; le monde de jeu de l’enfant (ce qu’il a planté, construit et écrit sur les panneaux, les amis aidés, les projets) et les thèmes choisis comme centres d’intérêt par l’enfant ou un parent.

Tout cela est stocké uniquement sur cet appareil. LEON n’a pas de compte et nous ne recevons pas ces données.

Sur iPhone, iPad et Android, ces données sont chiffrées (AES-256-GCM) avec une clé gardée dans le coffre sécurisé du téléphone (Trousseau ou Keystore). Elles ne font pas partie des sauvegardes du téléphone. Dans la version web, elles sont chiffrées de la même façon, avec une clé que le navigateur garde pour ce site et qui ne peut être ni lue ni copiée avec les données ; dans les rares cadres de navigateur sans coffre de clés, elles restent non chiffrées dans le stockage du navigateur.

## La voix

Parler est facultatif et n’est possible qu’après qu’un parent a activé le traitement de la voix.

Sur iPhone, iPad et Android, LEON utilise la reconnaissance vocale intégrée à l’appareil : l’audio n’est ni enregistré, ni conservé, ni envoyé. Si l’appareil n’en dispose pas, LEON propose de répondre en touchant l’écran.

Dans un navigateur web, le service vocal du navigateur peut traiter l’audio.

Enregistrements gardés sur l’appareil (désactivés tant qu’un parent n’active pas « Garder les lectures enregistrées », ou quand l’enfant enregistre une histoire pour un dessin) : le fichier audio reste uniquement sur cet appareil, pour qu’un parent l’écoute dans l’espace parent. Il n’est jamais envoyé, synchronisé entre appareils ni inclus dans l’export des données. Chaque lecture enregistrée est effacée après 30 jours (40 au plus sont gardées), et toutes sont effacées avec les données de l’enfant.

Quand l’enfant lit une page à voix haute, LEON compte les mots reconnus par minute (« fluidité de lecture ») et garde ce nombre sur l’appareil pour l’espace parent. C’est une indication, jamais une note, et cela ne change pas la progression de l’enfant.

La voix de LEON est un enregistrement fourni dans l’application, ou le moteur de synthèse vocale de l’appareil. Rien n’est envoyé pour la produire, sauf en mode connecté (ci-dessous).

## Livres de la bibliothèque ouverte

L’étagère « On lit ensemble » contient des albums sous licence libre (African Storybook, Pratham Books StoryWeaver, Global Digital Library, Global Storybooks, Book Dash) dont le texte est fourni dans l’application. Les crédits figurent à la dernière page de chaque livre.

Les illustrations sont téléchargées depuis les serveurs publics de ces bibliothèques (certains sur GitHub) à l’ouverture d’un livre. Comme toute requête web, cela montre l’adresse IP de l’appareil à ces serveurs ; aucun nom ni donnée sur l’enfant n’est envoyé. Un parent peut désactiver les illustrations dans l’espace parent.

Sur téléphone, les illustrations des 30 derniers livres ouverts sont gardées dans l’espace de LEON pour être relues sans connexion. Effacer toutes les données LEON les supprime aussi.

## Mode connecté (désactivé par défaut)

Un parent peut activer le mode connecté dans l’espace parent. LEON envoie alors la compétence en cours, la tranche d’âge et le contexte pédagogique de l’exercice à la passerelle LEON, qui demande à un service d’IA de choisir parmi les explications prévues par LEON et d’écrire une courte phrase.

Le prénom de l’enfant n’est jamais envoyé, et l’audio seulement pour l’évaluation en ligne (ci-dessous). Le texte libre est filtré et les informations personnelles retirées avant l’envoi. La passerelle n’enregistre pas le contenu des requêtes. Fournisseur d’IA : [nom du fournisseur et ses conditions pour les mineurs].

Nouvelles histoires : quand l’enfant demande une nouvelle histoire, LEON envoie seulement l’unité de lecture et un thème (par exemple « la mer »). L’histoire est vérifiée par LEON sur la passerelle puis sur l’appareil, et elle est signalée comme écrite avec l’IA.

Voix naturelle des livres : en mode connecté, le texte de la page lue à voix haute est envoyé à la passerelle LEON, qui demande l’audio à un service de synthèse vocale ([nom du fournisseur de voix]). Seul le texte du livre est envoyé, jamais ce que l’enfant a dit ou écrit.

Évaluation en ligne de la lecture à voix haute (désactivée tant qu’un parent ne l’active pas séparément) : quelques secondes de l’enfant lisant un mot ou une page connus sont envoyées à la passerelle LEON avec le texte attendu, puis transmises à un service d’évaluation de la prononciation ([nom du fournisseur]) qui renvoie un score par mot. La passerelle ne conserve ni n’enregistre l’audio, et les conditions du fournisseur doivent exclure son usage pour l’entraînement. Un score faible ou incertain ne compte jamais contre l’enfant.

## Synchronisation familiale et classes (facultatif)

Un parent peut créer une famille pour utiliser LEON sur plusieurs appareils. La progression est chiffrée sur l’appareil avec un secret familial que le serveur ne reçoit jamais ; le serveur ne garde que des données illisibles et un numéro de version.

Si un parent rejoint la classe d’un enseignant, seuls un pseudonyme choisi par le parent et quatre nombres (leçons terminées, compétences maîtrisées, domaine en cours, langue) sont partagés, et seulement quand le parent touche « Partager ». Les prénoms, réponses et enregistrements ne sont jamais partagés. L’enseignant peut proposer des livres ou des leçons LEON à la classe ; l’application ne reçoit que des références du catalogue, jamais de message ni d’information sur d’autres enfants. Supprimer la famille la retire de toutes les classes.

## Abonnement (LEON Plus, facultatif)

Apprendre est gratuit. Un adulte peut souscrire LEON Plus depuis l’espace parent, derrière la barrière parentale. Le paiement est entièrement géré par Apple (App Store) ou Google (Google Play), selon leurs propres politiques ; LEON ne voit jamais les données de carte.

L’application garde sur l’appareil le plan actif et sa date de fin, pour ouvrir les fonctions Plus. Si la famille utilise la passerelle de l’éditeur (mode connecté), la preuve d’achat du store lui est envoyée pour confirmer l’abonnement auprès d’Apple ou de Google. Elle ne contient aucune donnée d’enfant et n’est pas conservée. Sinon, aucune donnée d’achat n’est envoyée à l’éditeur.

Résiliez ou modifiez l’abonnement à tout moment dans les réglages de votre compte App Store ou Google Play.

## Ce que nous ne faisons jamais

Pas de publicité, pas de pistage, pas de SDK d’analyse, pas de vente ni de partage de données, pas de discussion avec d’autres personnes, pas de lien vers l’extérieur sans barrière parentale, et aucun achat proposé aux enfants (l’abonnement n’est montré qu’à un adulte, derrière la barrière parentale).

## Contrôles parentaux

Derrière la barrière parentale, un parent peut voir les progrès, exporter les données d’un enfant, supprimer les données d’un enfant ou effacer tout ce que LEON a enregistré sur l’appareil.

Si un écran rencontre un problème, LEON note sur l’appareil l’heure, l’écran et la première ligne de l’erreur technique, visibles dans l’espace parent. Rien n’est envoyé, et c’est effacé avec le reste.

LEON compte quelques chiffres d’utilisation sur cet appareil seulement (début, fin ou arrêt d’une activité, le jour, le type d’activité) pour montrer le rythme d’apprentissage au parent. Ils ne contiennent ni nom, ni réponse, ni son, ni texte, ne sont jamais envoyés et peuvent être effacés depuis l’espace parent.

Un rappel quotidien n’existe que si un parent l’active. Il est programmé sur le téléphone lui-même (pas de serveur de notifications, pas d’identifiant d’appareil) et ne contient aucune donnée sur l’enfant.

Les données restent jusqu’à ce que vous les supprimiez ou désinstalliez l’application.

## Vie privée des enfants

LEON est conçu pour les enfants et leurs parents. Un parent installe l’application et donne son consentement. Nous visons la conformité au COPPA (États-Unis) et au RGPD (Union européenne, y compris les recommandations de la CNIL sur les mineurs).

Questions ou demandes : [e-mail de contact vie privée].

## Modifications

Version 2026-12-draft-5. Toute nouvelle notice sera présentée dans l’espace parent avant de s’appliquer.
