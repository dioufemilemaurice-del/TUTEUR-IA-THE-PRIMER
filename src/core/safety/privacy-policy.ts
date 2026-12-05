/**
 * LEON privacy policy — single source for the in-app screen (src/app/privacy.tsx)
 * and the store files (store/privacy-policy.*.md, kept in sync by a test).
 *
 * DRAFT: must be reviewed by counsel (COPPA, GDPR/CNIL) before any real child
 * uses LEON. Fields in [brackets] are filled in by the publisher before
 * submission; they are deliberately not invented here.
 */
import type { Locale } from '../types';

export const PRIVACY_POLICY_VERSION = '2026-12-draft-5';

export interface PolicySection {
  title: string;
  body: string[];
}

const EN: PolicySection[] = [
  {
    title: 'Who we are',
    body: [
      'LEON is a reading and math teacher app for children aged 4 to 7, published by [Publisher legal name]. Contact: [privacy contact email].',
      'This notice is a draft under legal review. Until the review is complete, please do not enter real children’s data.',
    ],
  },
  {
    title: 'What stays on the device',
    body: [
      'The child’s first name or nickname, age band and language; the teacher look the child designed; answers, skill estimates and lesson history; the child’s play world (what they planted, built and wrote on signs, friends helped, projects) and the themes the child or a parent chose as interests. Letter tracing and the games are not recorded.',
      'All of this is stored only on this device. LEON has no account system and we do not receive it.',
      'On iPhone, iPad and Android these records are encrypted (AES-256-GCM) with a key kept in the phone’s secure store (Keychain or Keystore). They are not included in phone backups. In the web version they are encrypted the same way, with a key the browser keeps for this site and that cannot be read out or copied with the data; in the rare browser frames that offer no such key store, they stay unencrypted in the browser’s storage.',
    ],
  },
  {
    title: 'Voice',
    body: [
      'Speaking is optional and only happens after a parent turns on voice processing. It is used to read words in lessons and to read story pages aloud; the story check only shows which words were heard and never changes the child’s progress.',
      'A parent can instead choose “a grown-up listens to read-aloud”: the grown-up taps whether the word was read, and no microphone is used.',
      'On iPhone, iPad and Android, LEON uses the device’s on-device speech recognition: audio is not recorded, stored or sent anywhere. If the device has no on-device recognition, LEON offers tap answers instead.',
      'In a web browser, the browser’s own speech service may process audio.',
      'Recordings kept on this device (off unless a parent turns on “Keep read-aloud recordings”, or the child records a story for a drawing): the audio file stays on this device only, so a parent can listen to it in the parent space. It is never uploaded, synced between devices or included in the data export. Each reading recording is deleted after 30 days (at most 40 are kept), and all of them are deleted with the child’s data.',
      'When the child reads a page aloud, LEON counts the words recognised per minute (“reading fluency”) and keeps that number on the device for the parent space. It is an indication, never a mark, and does not change the child’s progress.',
      'LEON’s voice is pre-recorded audio shipped inside the app, or the device’s built-in speech engine. Nothing is sent to produce it, except in connected mode (below).',
    ],
  },
  {
    title: 'Open library books',
    body: [
      'The “We read together” shelf holds openly licensed picture books (African Storybook, Pratham Books StoryWeaver, Global Digital Library, Global Storybooks, Book Dash) whose text ships inside the app. Their credits are shown on each book’s last page.',
      'Book pictures are downloaded from those libraries’ public servers (some of them on GitHub) when a book is opened. Like any web request, this shows the device’s IP address to those servers; no name or data about the child is sent. A parent can turn book pictures off in the parent space.',
      'On phones, the pictures of the last 30 books opened are kept in LEON’s own storage so they can be read again offline. Erasing all LEON data removes them too.',
    ],
  },
  {
    title: 'Connected mode (off by default)',
    body: [
      'A parent can turn on connected mode in the parent space. LEON then sends the current skill, the age band and the teaching context of the exercise to the LEON gateway, which asks an AI service to choose among LEON’s built-in explanations and to write one short line.',
      'The child’s name is never sent, and audio is sent only for cloud scoring (below). Free text is filtered and personal details are removed before sending. The gateway does not log request contents. AI service provider: [provider name and its terms for minors].',
      'New stories: when the child asks for a new story, LEON sends only the reading unit and a theme (for example “the sea”). The story is checked by LEON on the gateway and again on the device, and is labelled as written with AI.',
      'Natural voice for books: in connected mode, the text of a book page being read aloud is sent to the LEON gateway, which asks a text-to-speech service ([voice provider name]) for the audio. Only the book’s own text is sent, never anything the child said or typed.',
      'Cloud scoring of reading aloud (off unless a parent turns it on separately): a few seconds of the child reading a known word or page are sent to the LEON gateway, together with the expected text, and forwarded to a pronunciation-assessment service ([speech provider name]) that returns a score per word. The gateway does not store or log the audio, and the provider’s terms must exclude using it for training. A low or unclear score never counts against the child.',
    ],
  },
  {
    title: 'Family sync and classes (optional)',
    body: [
      'A parent can create a family to use LEON on several devices. Progress is encrypted on the device with a family secret the server never receives; the server stores only unreadable data and a version number.',
      'If a parent joins a teacher’s class, only an alias chosen by the parent and four counts (lessons finished, skills mastered, current focus, language) are shared, and only when the parent taps “Share counts”. Names, answers and audio are never shared. The teacher can suggest LEON books or lessons to the class; the app only receives catalogue references, never a message or anything about other children. Deleting the family removes it from every class.',
    ],
  },
  {
    title: 'Subscription (LEON Plus, optional)',
    body: [
      'Learning is free. A grown-up may subscribe to LEON Plus from the parent space, behind the parental gate. Payment is handled entirely by Apple (App Store) or Google (Google Play) under their own privacy policies; LEON never sees card details.',
      'The app keeps on the device which plan is active and until when, so it can open the Plus features. When the family uses the publisher’s gateway (connected mode), the store’s proof of purchase is sent to it once, so it can confirm the subscription with Apple or Google. It contains no child data and is not kept. Otherwise no purchase data is sent to the publisher.',
      'Cancel or change the subscription in your App Store or Google Play account settings at any time.',
    ],
  },
  {
    title: 'What we never do',
    body: [
      'No advertising, no tracking, no analytics SDKs, no selling or sharing of data, no chat with other people, no links out of the app without a parental gate, and no purchases offered to children (subscriptions are only shown to a grown-up behind the parental gate).',
    ],
  },
  {
    title: 'Parent controls',
    body: [
      'Behind the parental gate, a parent can see progress, export a child’s data, delete one child’s data or erase everything LEON stored on the device.',
      'If something goes wrong on a screen, LEON notes the time, the screen and the first line of the technical error on this device, so a parent can see it in the parent space. It is never sent and is erased with everything else.',
      'LEON counts a few usage numbers on this device only (when an activity starts, ends or stops early, which day, which kind of activity) so a parent can see the learning rhythm. They contain no name, answer, audio or text, are never sent, and can be deleted from the parent space.',
      'A daily reminder exists only if a parent turns it on. It is scheduled on the phone itself (no push server, no device token) and contains no child data.',
      'Data stays until you delete it or uninstall the app.',
    ],
  },
  {
    title: 'Children’s privacy',
    body: [
      'LEON is designed for children and their parents. A parent sets up the app and gives consent. We intend to comply with COPPA (United States) and the GDPR (European Union, including the CNIL recommendations for minors).',
      'Questions or requests: [privacy contact email].',
    ],
  },
  {
    title: 'Changes',
    body: [`Version ${PRIVACY_POLICY_VERSION}. We will show a new notice in the parent space before any change takes effect.`],
  },
];

const FR: PolicySection[] = [
  {
    title: 'Qui sommes-nous',
    body: [
      'LEON est une application d’apprentissage de la lecture et des maths pour les enfants de 4 à 7 ans, éditée par [Raison sociale de l’éditeur]. Contact : [e-mail de contact vie privée].',
      'Cette notice est un brouillon en cours de revue juridique. En attendant, n’entrez pas les données réelles d’un enfant.',
    ],
  },
  {
    title: 'Ce qui reste sur l’appareil',
    body: [
      'Le prénom ou surnom de l’enfant, sa tranche d’âge et sa langue ; l’apparence du professeur créée par l’enfant ; les réponses, l’estimation des compétences et l’historique des leçons ; le monde de jeu de l’enfant (ce qu’il a planté, construit et écrit sur les panneaux, les amis aidés, les projets) et les thèmes choisis comme centres d’intérêt par l’enfant ou un parent.',
      'Tout cela est stocké uniquement sur cet appareil. LEON n’a pas de compte et nous ne recevons pas ces données.',
      'Sur iPhone, iPad et Android, ces données sont chiffrées (AES-256-GCM) avec une clé gardée dans le coffre sécurisé du téléphone (Trousseau ou Keystore). Elles ne font pas partie des sauvegardes du téléphone. Dans la version web, elles sont chiffrées de la même façon, avec une clé que le navigateur garde pour ce site et qui ne peut être ni lue ni copiée avec les données ; dans les rares cadres de navigateur sans coffre de clés, elles restent non chiffrées dans le stockage du navigateur.',
    ],
  },
  {
    title: 'La voix',
    body: [
      'Parler est facultatif et n’est possible qu’après qu’un parent a activé le traitement de la voix.',
      'Sur iPhone, iPad et Android, LEON utilise la reconnaissance vocale intégrée à l’appareil : l’audio n’est ni enregistré, ni conservé, ni envoyé. Si l’appareil n’en dispose pas, LEON propose de répondre en touchant l’écran.',
      'Dans un navigateur web, le service vocal du navigateur peut traiter l’audio.',
      'Enregistrements gardés sur l’appareil (désactivés tant qu’un parent n’active pas « Garder les lectures enregistrées », ou quand l’enfant enregistre une histoire pour un dessin) : le fichier audio reste uniquement sur cet appareil, pour qu’un parent l’écoute dans l’espace parent. Il n’est jamais envoyé, synchronisé entre appareils ni inclus dans l’export des données. Chaque lecture enregistrée est effacée après 30 jours (40 au plus sont gardées), et toutes sont effacées avec les données de l’enfant.',
      'Quand l’enfant lit une page à voix haute, LEON compte les mots reconnus par minute (« fluidité de lecture ») et garde ce nombre sur l’appareil pour l’espace parent. C’est une indication, jamais une note, et cela ne change pas la progression de l’enfant.',
      'La voix de LEON est un enregistrement fourni dans l’application, ou le moteur de synthèse vocale de l’appareil. Rien n’est envoyé pour la produire, sauf en mode connecté (ci-dessous).',
    ],
  },
  {
    title: 'Livres de la bibliothèque ouverte',
    body: [
      'L’étagère « On lit ensemble » contient des albums sous licence libre (African Storybook, Pratham Books StoryWeaver, Global Digital Library, Global Storybooks, Book Dash) dont le texte est fourni dans l’application. Les crédits figurent à la dernière page de chaque livre.',
      'Les illustrations sont téléchargées depuis les serveurs publics de ces bibliothèques (certains sur GitHub) à l’ouverture d’un livre. Comme toute requête web, cela montre l’adresse IP de l’appareil à ces serveurs ; aucun nom ni donnée sur l’enfant n’est envoyé. Un parent peut désactiver les illustrations dans l’espace parent.',
      'Sur téléphone, les illustrations des 30 derniers livres ouverts sont gardées dans l’espace de LEON pour être relues sans connexion. Effacer toutes les données LEON les supprime aussi.',
    ],
  },
  {
    title: 'Mode connecté (désactivé par défaut)',
    body: [
      'Un parent peut activer le mode connecté dans l’espace parent. LEON envoie alors la compétence en cours, la tranche d’âge et le contexte pédagogique de l’exercice à la passerelle LEON, qui demande à un service d’IA de choisir parmi les explications prévues par LEON et d’écrire une courte phrase.',
      'Le prénom de l’enfant n’est jamais envoyé, et l’audio seulement pour l’évaluation en ligne (ci-dessous). Le texte libre est filtré et les informations personnelles retirées avant l’envoi. La passerelle n’enregistre pas le contenu des requêtes. Fournisseur d’IA : [nom du fournisseur et ses conditions pour les mineurs].',
      'Nouvelles histoires : quand l’enfant demande une nouvelle histoire, LEON envoie seulement l’unité de lecture et un thème (par exemple « la mer »). L’histoire est vérifiée par LEON sur la passerelle puis sur l’appareil, et elle est signalée comme écrite avec l’IA.',
      'Voix naturelle des livres : en mode connecté, le texte de la page lue à voix haute est envoyé à la passerelle LEON, qui demande l’audio à un service de synthèse vocale ([nom du fournisseur de voix]). Seul le texte du livre est envoyé, jamais ce que l’enfant a dit ou écrit.',
      'Évaluation en ligne de la lecture à voix haute (désactivée tant qu’un parent ne l’active pas séparément) : quelques secondes de l’enfant lisant un mot ou une page connus sont envoyées à la passerelle LEON avec le texte attendu, puis transmises à un service d’évaluation de la prononciation ([nom du fournisseur]) qui renvoie un score par mot. La passerelle ne conserve ni n’enregistre l’audio, et les conditions du fournisseur doivent exclure son usage pour l’entraînement. Un score faible ou incertain ne compte jamais contre l’enfant.',
    ],
  },
  {
    title: 'Synchronisation familiale et classes (facultatif)',
    body: [
      'Un parent peut créer une famille pour utiliser LEON sur plusieurs appareils. La progression est chiffrée sur l’appareil avec un secret familial que le serveur ne reçoit jamais ; le serveur ne garde que des données illisibles et un numéro de version.',
      'Si un parent rejoint la classe d’un enseignant, seuls un pseudonyme choisi par le parent et quatre nombres (leçons terminées, compétences maîtrisées, domaine en cours, langue) sont partagés, et seulement quand le parent touche « Partager ». Les prénoms, réponses et enregistrements ne sont jamais partagés. L’enseignant peut proposer des livres ou des leçons LEON à la classe ; l’application ne reçoit que des références du catalogue, jamais de message ni d’information sur d’autres enfants. Supprimer la famille la retire de toutes les classes.',
    ],
  },
  {
    title: 'Abonnement (LEON Plus, facultatif)',
    body: [
      'Apprendre est gratuit. Un adulte peut souscrire LEON Plus depuis l’espace parent, derrière la barrière parentale. Le paiement est entièrement géré par Apple (App Store) ou Google (Google Play), selon leurs propres politiques ; LEON ne voit jamais les données de carte.',
      'L’application garde sur l’appareil le plan actif et sa date de fin, pour ouvrir les fonctions Plus. Si la famille utilise la passerelle de l’éditeur (mode connecté), la preuve d’achat du store lui est envoyée pour confirmer l’abonnement auprès d’Apple ou de Google. Elle ne contient aucune donnée d’enfant et n’est pas conservée. Sinon, aucune donnée d’achat n’est envoyée à l’éditeur.',
      'Résiliez ou modifiez l’abonnement à tout moment dans les réglages de votre compte App Store ou Google Play.',
    ],
  },
  {
    title: 'Ce que nous ne faisons jamais',
    body: [
      'Pas de publicité, pas de pistage, pas de SDK d’analyse, pas de vente ni de partage de données, pas de discussion avec d’autres personnes, pas de lien vers l’extérieur sans barrière parentale, et aucun achat proposé aux enfants (l’abonnement n’est montré qu’à un adulte, derrière la barrière parentale).',
    ],
  },
  {
    title: 'Contrôles parentaux',
    body: [
      'Derrière la barrière parentale, un parent peut voir les progrès, exporter les données d’un enfant, supprimer les données d’un enfant ou effacer tout ce que LEON a enregistré sur l’appareil.',
      'Si un écran rencontre un problème, LEON note sur l’appareil l’heure, l’écran et la première ligne de l’erreur technique, visibles dans l’espace parent. Rien n’est envoyé, et c’est effacé avec le reste.',
      'LEON compte quelques chiffres d’utilisation sur cet appareil seulement (début, fin ou arrêt d’une activité, le jour, le type d’activité) pour montrer le rythme d’apprentissage au parent. Ils ne contiennent ni nom, ni réponse, ni son, ni texte, ne sont jamais envoyés et peuvent être effacés depuis l’espace parent.',
      'Un rappel quotidien n’existe que si un parent l’active. Il est programmé sur le téléphone lui-même (pas de serveur de notifications, pas d’identifiant d’appareil) et ne contient aucune donnée sur l’enfant.',
      'Les données restent jusqu’à ce que vous les supprimiez ou désinstalliez l’application.',
    ],
  },
  {
    title: 'Vie privée des enfants',
    body: [
      'LEON est conçu pour les enfants et leurs parents. Un parent installe l’application et donne son consentement. Nous visons la conformité au COPPA (États-Unis) et au RGPD (Union européenne, y compris les recommandations de la CNIL sur les mineurs).',
      'Questions ou demandes : [e-mail de contact vie privée].',
    ],
  },
  {
    title: 'Modifications',
    body: [`Version ${PRIVACY_POLICY_VERSION}. Toute nouvelle notice sera présentée dans l’espace parent avant de s’appliquer.`],
  },
];

export function privacyPolicy(locale: Locale): PolicySection[] {
  return locale === 'fr-FR' ? FR : EN;
}

export function privacyPolicyMarkdown(locale: Locale): string {
  const heading = locale === 'fr-FR' ? 'Politique de confidentialité de LEON (brouillon)' : 'LEON privacy policy (draft)';
  return [`# ${heading}`, '', ...privacyPolicy(locale).flatMap((s) => [`## ${s.title}`, '', ...s.body.flatMap((p) => [p, '']), ''])]
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd()
    .concat('\n');
}
