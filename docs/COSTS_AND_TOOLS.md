# Coûts et outils de LEON

Recherche du 2026-12-05. Ce document complète `docs/NEEDS_PEOPLE_OR_MONEY.md` avec des prix sourcés.

## Règles de lecture

- Chaque prix renvoie à une page officielle, avec la mention « vérifié le 2026-12-05 ».
- **« non vérifié »** signifie que la page officielle n'a pas pu être lue ce jour-là. Aucun chiffre n'est alors donné, même de mémoire.
- Cause des « non vérifié » : le réseau de la session de recherche bloquait ces domaines (échec DNS) : `elevenlabs.io`, `azure.microsoft.com`, `www.scenario.com`, `higgsfield.ai`, `fly.io`, `render.com`, `railway.com`, `www.ftc.gov`, `www.blender.org`, `krita.org`, `inkscape.org`. Il faut relire ces pages depuis un navigateur ou autoriser ces domaines, puis compléter ce document.
- Les prix sont en USD hors taxes, sauf mention contraire.

---

## 1. Indispensables au lancement

### 1.1 Apple Developer Program

- **Pour LEON :** publier sur l'App Store, faire des builds iOS signés, utiliser TestFlight et les abonnements intégrés (LEON Plus, D-049/D-053).
- **Coût :** **99 USD par an**, ou l'équivalent en devise locale si disponible. Sources : https://developer.apple.com/programs/ et https://developer.apple.com/help/account/membership/fee-waivers, vérifié le 2026-12-05.
- **Exonération :** réservée aux organisations à but non lucratif reconnues, aux établissements d'enseignement accrédités et aux entités publiques. Il ne faut pas avoir signé le Paid Applications Agreement ni vendre de biens ou services numériques. Les particuliers, entreprises individuelles et sociétés d'une personne sont exclus (même source, vérifié le 2026-12-05). LEON vend un abonnement, donc **non éligible** en l'état.
- **Alternative gratuite :** aucune pour publier sur iOS.

### 1.2 Inscription développeur Google Play

- **Pour LEON :** publier sur le Play Store, utiliser Play Billing pour LEON Plus, et le compte de service qui vérifie les reçus sur la passerelle.
- **Coût :** **25 USD, paiement unique**. Source : https://support.google.com/googleplay/android-developer/answer/6112435, vérifié le 2026-12-05.
- **Conditions pour un compte personnel :**
  - avoir au moins 18 ans ;
  - prouver l'accès à un appareil Android ;
  - Google peut demander une pièce d'identité et une carte bancaire au nom légal (même source).
- **Délai à prévoir :** un compte personnel créé après le 13 novembre 2023 doit faire un **test fermé avec au moins 12 testeurs inscrits pendant 14 jours consécutifs** avant de demander l'accès à la production. Source : https://support.google.com/googleplay/android-developer/answer/14151465, vérifié le 2026-12-05. Un compte d'organisation n'est pas soumis à cette règle d'après cette page, à confirmer au moment de l'inscription.
- **Alternative gratuite :** aucune pour le Play Store.

### 1.3 Commissions des stores (abonnements LEON Plus)

**Apple : App Store Small Business Program.** Source : https://developer.apple.com/app-store/small-business-program/, vérifié le 2026-12-05.

- **Taux :** **15 %** sur les apps payantes et les achats intégrés. La page mentionne aussi **10 %** pour les abonnements après leur première année. La phrase est ambiguë sur le périmètre exact (tous les participants, ou seulement les termes alternatifs UE) : à relire dans les termes complets avant de faire des projections.
- **Éligibilité :** jusqu'à **1 M USD** de *proceeds* l'année civile précédente, ou être nouveau sur l'App Store. Les *proceeds* sont les ventes nettes de la commission et de certaines taxes.
- **Plafond de l'année en cours :** si le plafond de 1 M USD est dépassé, le taux standard s'applique aux ventes suivantes.
- **Comptes associés :** il faut déclarer tous les *Associated Developer Accounts*.
- **Inscription :** être Account Holder, accepter le Paid Apps Agreement, puis demander l'adhésion. Le nouveau taux prend effet 15 jours après la fin du mois fiscal d'approbation. **Il ne s'applique pas automatiquement : il faut s'inscrire.**

**Google Play : frais de service.** Source : https://support.google.com/googleplay/android-developer/answer/112622, vérifié le 2026-12-05.

- **Nouveau barème** en Australie, EEE, Japon, Royaume-Uni et États-Unis. Il s'applique depuis le 30 juin 2026 (EEE, R.-U., É.-U.) et depuis le 30 septembre 2026 (Australie, Japon) :

  | Transaction | Nouvelles installations | Installations existantes |
  |---|---|---|
  | Abonnements à renouvellement automatique | 10 % + 5 % de frais de facturation | 10 % + 5 % de frais de facturation |
  | Autres transactions | 20 % + 5 % | 25 % + 5 %, ou 20 % pour les liens web externes |

  Avec les programmes Apps Experience ou Play Games Level Up, les autres transactions passent à 15 % + 5 % (nouvelles installations) ou 20 % + 5 % (existantes). La mise en page extraite du tableau était un peu ambiguë : à relire sur la page.
- **Reste du monde, en attendant le déploiement global :**
  - palier 15 % sur le premier million USD de revenus par an, 30 % au-delà ;
  - **15 % pour les abonnements à renouvellement automatique, quel que soit le revenu.**
- **Conditions du palier 15 %.** Source : https://support.google.com/googleplay/android-developer/answer/10632485, vérifié le 2026-12-05.
  - avoir un profil de paiement ;
  - créer un *Account Group* qui contient tous les comptes associés **avant** l'inscription ;
  - accepter les conditions du palier.

  Le plafond est calculé par année civile sur le groupe. Une fois 1 M USD dépassé, le taux passe à 30 % jusqu'à la fin de l'année.
- **Conséquence pour LEON :** un abonnement LEON Plus paie environ 15 % sur les deux stores à l'échelle d'un petit éditeur. Sur Google, dans les marchés du nouveau barème, c'est 10 % + 5 % de frais de facturation. **Actions :** s'inscrire au Small Business Program côté Apple, et créer l'Account Group puis s'inscrire au palier 15 % côté Google.

---

## 2. IA

### 2.1 API Anthropic (mode connecté, clé sur la passerelle uniquement)

- **Pour LEON :** la passerelle (`server/src/gateway.ts`) demande au modèle de choisir une stratégie d'explication et d'écrire une phrase filtrée. `server/src/story.ts` génère des brouillons d'histoires décodables. Le modèle n'écrit jamais d'actions canvas ni d'évaluation (règle non négociable n° 2).
- **Prix par million de tokens (MTok).** Source : https://platform.claude.com/docs/en/about-claude/pricing, vérifié le 2026-12-05.

| Modèle | Entrée | Sortie | Lecture cache | Batch entrée / sortie |
|---|---|---|---|---|
| **Claude Haiku 5.5**, le moins cher (prompt ≤ 100 000 tokens) | 0,10 $ | 0,50 $ | 0,01 $ | 0,05 $ / 0,25 $ |
| Claude Haiku 5.5 (prompt > 100 000 tokens) | 0,50 $ | 2,50 $ | 0,05 $ | 0,25 $ / 1,25 $ |
| **Claude Sonnet 5.5** (classe Sonnet) | 2 $ | 10 $ | 0,10 $ | 1 $ / 5 $ |
| Claude Opus 5.5 (pour comparaison) | 4 $ | 20 $ | 0,20 $ | 2 $ / 10 $ |

- **Autres points de la même page :**
  - pas d'offre gratuite ; achat minimum de crédits de 5 USD ;
  - multiplicateur ×1,1 si on force l'inférence aux États-Unis (`inference_geo: "us"`) ;
  - le Batch API donne −50 %, utile pour générer des histoires hors ligne.
- **Ordre de grandeur, calculé à partir de ces prix** (le volume de tokens est une hypothèse, pas une mesure) : un appel d'explication de 2 000 tokens en entrée et 100 en sortie coûte environ 0,00025 $ avec Haiku 5.5, 0,005 $ avec Sonnet 5.5 et 0,01 $ avec Opus 5.5.
- **Remarque sur le code :** `ALLOWED_MODELS` dans `server/src/gateway.ts` ne contient que `claude-opus-5-5` et `claude-sonnet-5-5`, et `story.ts` utilise Opus 5.5 par défaut. Pour une phrase courte et filtrée, il faudrait évaluer Haiku 5.5 avec `docs/AI_EVALUATIONS.md` avant de l'ajouter, car il coûte 20 fois moins que Sonnet 5.5.
- **Alternative gratuite :** le mode démo déterministe existe déjà. Il ne doit pas être présenté comme une IA (règle n° 5). Il suffit pour lancer l'application sans mode connecté.

### 2.2 ElevenLabs (voix naturelles pré-rendues et `/v1/tts`)

- **Pour LEON :** environ 18 000 caractères de lignes fixes pour les quatre langues, pré-rendus en MP3 (D-043), plus la lecture des pages de livres via la passerelle.
- **Prix des forfaits, coût par caractère ou par crédit, conditions d'usage commercial :** **non vérifié** (page officielle https://elevenlabs.io/pricing inaccessible depuis la session, 2026-12-05).
- **À vérifier sur la page officielle et dans les conditions d'utilisation :**
  - quel forfait accorde la licence commerciale ;
  - les droits sur la voix choisie (voix de bibliothèque ou voix clonée) ;
  - le coût du dépassement ;
  - le modèle utilisé (`multilingual v2`).
- **Alternative gratuite :** la voix de l'appareil (expo-speech), déjà en place en repli. Elle suffit pour lancer, mais la qualité perçue est nettement inférieure, surtout pour les phonèmes isolés.

### 2.3 Azure AI Speech : évaluation de la prononciation

- **Pour LEON :** noter la lecture à voix haute des 4–7 ans (D-044). L'option est désactivée par défaut et passe par un interrupteur parent et un consentement cloud.
- **Prix (heure d'audio, offre gratuite, surcoût éventuel de l'évaluation de prononciation) :** **non vérifié** (page officielle https://azure.microsoft.com/pricing/details/cognitive-services/speech-services/ inaccessible depuis la session, 2026-12-05).
- **Alternative gratuite :** la reconnaissance sur l'appareil, avec un résultat incertain qui ne pénalise jamais l'enfant (règle n° 3). Elle suffit au lancement. Azure ne vient qu'après la revue juridique et le pilote.

---

## 3. Outils graphiques

Rappel de la règle n° 8 : uniquement des ressources originales, aucun personnage propriétaire copié. Le professeur actuel est en SVG + Reanimated (D-004). Il ne coûte rien à l'exécution et fonctionne dans Expo Go et sur le web.

### 3.1 Higgsfield

- **Usage possible :** générer des images ou vidéos de référence (planches d'ambiance), pas des ressources livrées dans l'application.
- **Forfaits, droits commerciaux sur les sorties, API ou CLI :** **non vérifié** (https://higgsfield.ai/pricing inaccessible le 2026-12-05). Nous n'annonçons aucune intégration.
- **Formats :** non vérifié. Les sorties seraient des images ou vidéos matricielles, donc pas des vecteurs directement utilisables dans `src/ui/pictures`.
- **Coût à l'exécution sur l'appareil :** nul si les fichiers sont exportés puis intégrés ; le poids dépend du fichier.
- **Point de vigilance :** il faudra vérifier dans les conditions officielles les droits commerciaux et l'absence de ressemblance avec des personnages protégés.

### 3.2 Scenario (scenario.com)

- **Usage possible :** générer des ressources dans un style cohérent, à partir d'un modèle entraîné sur nos propres dessins originaux.
- **Forfaits, crédits, droits sur les sorties, API :** **non vérifié** (https://www.scenario.com/pricing inaccessible le 2026-12-05). Nous n'annonçons aucune API, CLI ou MCP sans lecture de la documentation officielle.
- **Formats :** non vérifié.
- **Coût à l'exécution :** nul une fois les fichiers exportés.

### 3.3 Rive

- **Usage possible :** un Leon animé par machine à états (écouter, parler, réfléchir, féliciter) avec synchronisation labiale, comme le font Duolingo et Brilliant (voir `docs/COMPETITIVE_RESEARCH.md`). Rive est l'outil cité dans `docs/ENGAGEMENT.md`.
- **Forfaits (prix par siège et par mois).** Source : https://rive.app/pricing, vérifié le 2026-12-05. La page affiche un sélecteur annuel/mensuel mais un seul prix par forfait.

  | Forfait | Prix | Points clés |
  |---|---|---|
  | Free | 0 $ | éditeur, CLI, 3 fichiers collaboratifs, 50 publications CLI par mois, **écran de démarrage Rive sur les exports** |
  | Cadet | 9 $ | 3 sièges maximum, fichiers illimités, 500 publications CLI par mois, sans écran de démarrage |
  | Voyager | 32 $ | bibliothèques, hébergement d'intégrations, 20 $ de crédits IA par siège et par mois |
  | Enterprise | 120 $ | SSO, SOC2, runtime sur mesure ; **obligatoire au-delà de 10 M USD de revenu annuel brut** |

  Les exports depuis l'éditeur sont illimités sur tous les forfaits. Les plafonds ne concernent que le CLI.
- **Usage commercial :** la page dit que le forfait Free permet de livrer ce qu'on crée (« can ship what you make »). Les runtimes sont **open source (MIT)**, **sans redevance, partage de revenus ni frais de runtime** (FAQ de la même page, vérifié le 2026-12-05).
- **CLI :** oui, avec les quotas de publication ci-dessus. Il existe aussi un agent IA dans l'éditeur. Aucun serveur MCP n'est mentionné.
- **Format :** `.riv`, chargé depuis un asset embarqué ou une URL.
- **Runtime React Native :**
  - **`rive-react-native` est désormais le runtime historique.** Le dépôt annonce une migration vers le nouveau runtime basé sur Nitro, **`@rive-app/react-native`**, qui dépend de `react-native-nitro-modules`. Licence MIT.
  - Prérequis : Expo SDK 53 ou plus, React Native 0.78 ou plus, iOS 15.1 ou plus, Android SDK 24 ou plus.
  - Sources : https://github.com/rive-app/rive-react-native, https://github.com/rive-app/rive-nitro-react-native et https://rive.app/docs/runtimes/react-native/react-native, vérifiés le 2026-12-05.
  - **Compatibilité Expo :** les pages ne disent pas explicitement si Expo Go est pris en charge. Il s'agit d'un module natif, et la documentation Expo précise qu'une bibliothèque à code natif personnalisé demande un **development build**, « your own version of Expo Go » (https://docs.expo.dev/develop/development-builds/introduction/, vérifié le 2026-12-05).
  - Un plugin de configuration n'est montré que pour forcer des versions natives (`withPodfileProperties`, `withGradleProperties`).
  - Conséquence : adopter Rive **remettrait en cause D-004**, qui garantit que l'application fonctionne dans Expo Go. Le web passe par un autre runtime Rive.
- **Coût à l'exécution sur l'appareil :** aucun frais de licence. Le coût est en CPU et batterie. La documentation conseille la prop `frameRate` pour limiter le coût des boucles. Elle ne donne aucun chiffre sur la taille du runtime.
- **Alternative gratuite :** garder le SVG + Reanimated actuel, qui suffit jusqu'à ce qu'il faille une animation squelettique ou une synchronisation labiale fine.

### 3.4 Blender

- **Usage possible :** rendus 3D, décors, ou poses de référence pour les illustrateurs.
- **Coût :** gratuit. Licence **GNU GPL v3**. Source : https://github.com/blender/blender (miroir officiel de projects.blender.org), vérifié le 2026-12-05.
- **Droits sur les œuvres créées :** la page officielle https://www.blender.org/about/license/ n'a pas pu être lue (bloquée). La GPL couvre le logiciel. Le statut des œuvres produites est donc **non vérifié** ici, à lire sur cette page.
- **Formats :** `.blend` en natif, export en PNG ou séquences d'images pour LEON. Le détail des formats n'a pas été vérifié.
- **Coût à l'exécution :** nul (images exportées).

### 3.5 Alternatives gratuites : Inkscape et Krita

- **Inkscape (vectoriel, SVG natif) :** gratuit. Les binaires sont sous **GPL v3 ou ultérieure**, le code majoritairement sous GPL v2 ou ultérieure. Source : https://gitlab.com/inkscape/inkscape/-/raw/master/COPYING, vérifié le 2026-12-05.
  - C'est l'outil le plus proche du pipeline actuel : des SVG originaux dans `src/ui/pictures`, rendus par `react-native-svg`.
  - Droits sur les œuvres : **non vérifié** (https://inkscape.org/about/license/ bloquée).
- **Krita (peinture matricielle) :** gratuit, **GPL v3**. Source : https://github.com/KDE/krita, miroir de https://invent.kde.org/graphics/krita, vérifié le 2026-12-05.
  - Adapté aux illustrations de livres en PNG ou WebP.
  - Droits sur les œuvres : **non vérifié** (https://krita.org bloquée).
- **Verdict :** Inkscape plus Krita suffisent pour produire les ressources originales du lancement. Le vrai coût est celui de l'illustrateur (voir `NEEDS_PEOPLE_OR_MONEY.md` n° 8), pas celui des outils.

---

## 4. Hébergement de la passerelle

- **Pour LEON :** un petit conteneur Node 20 + ffmpeg, toujours actif en HTTPS, avec un volume persistant (`LEON_ACCOUNTS=file:/data/accounts.json`). Il héberge les comptes famille, la synchronisation chiffrée, les voix, la notation et la vérification des reçus.
- **Fly.io** (https://fly.io/docs/about/pricing/) : **non vérifié** (domaine bloqué le 2026-12-05).
- **Render** (https://render.com/pricing) : **non vérifié** (domaine bloqué le 2026-12-05).
- **Railway** (https://railway.com/pricing) : **non vérifié** (domaine bloqué le 2026-12-05).
- **À comparer quand les pages seront lisibles :**
  - prix de la plus petite instance toujours allumée (une instance gratuite qui se met en veille ne convient pas à la vérification des reçus) ;
  - prix du volume persistant ;
  - région UE disponible pour les familles européennes ;
  - contrat de sous-traitance (DPA) RGPD.
- **Alternative gratuite :** aucune adaptée à la production avec des données de familles. Le mode démo n'a pas besoin de passerelle.

---

## 5. Juridique

### 5.1 Revue COPPA / RGPD

- **Pour LEON :** la politique de confidentialité est un brouillon avec des champs `[entre crochets]`. Il faut aussi valider les règles de consentement, les conditions d'abonnement et les règles des stores pour enfants (`docs/REVIEW_PACKETS.md`, paquet 4).
- **Coût :** **aucune source officielle de prix.** C'est une estimation à confirmer par devis : demander au moins deux devis à un avocat ou cabinet spécialisé en protection des données des enfants (États-Unis et UE/CNIL). **Aucun chiffre n'est avancé ici.**
- **Alternative gratuite :** aucune pour une application destinée aux enfants qui propose des abonnements. Les modèles de politique gratuits ne remplacent pas une revue.

### 5.2 Faut-il un service de consentement parental vérifiable ?

- **Distinction posée par Apple** (guideline 5.1.4, vérifié le 2026-12-05) : la *parental gate* du Kids Category « n'est généralement pas la même chose » que le consentement parental exigé par les lois pour collecter des données personnelles. La porte parentale de LEON ne suffit donc pas à elle seule si des données personnelles d'enfants sont collectées.
- **FAQ COPPA de la FTC :** https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions. **Non lue** directement le 2026-12-05 (domaine bloqué).
- **Pistes à confirmer sur la FAQ et le texte de la règle (16 CFR 312)** ; ces éléments viennent d'un moteur de recherche limité à ftc.gov, sans lecture des pages, donc **non vérifiés** :
  - la FTC a approuvé la *knowledge-based authentication* (2013) et la comparaison visage / pièce d'identité (2015) ;
  - elle a refusé en mars 2024 l'estimation d'âge par le visage.
- **Pour LEON, la réponse dépend de ce qui est collecté.** Le mode hors ligne ne garde rien sur un serveur. Le mode connecté ne stocke que du texte chiffré (D-023). En revanche, l'envoi de la voix d'un enfant à Azure (D-044) est très probablement une collecte de données personnelles.
- **Recommandation :** faire trancher par le conseil juridique (5.1) si un prestataire de consentement vérifiable est nécessaire pour l'option cloud voix, et lequel. Prix des prestataires : non vérifié.

---

## 6. Exigences de la catégorie Enfants

### 6.1 Apple : guidelines 1.3 et 5.1.4

Source : https://developer.apple.com/app-store/review/guidelines/, vérifié le 2026-12-05.

- **1.3 Kids Category :**
  - aucun lien sortant, aucune occasion d'achat ni autre distraction, **sauf derrière une porte parentale** ;
  - ces exigences continuent de s'appliquer aux mises à jour, même si l'application quitte la catégorie ;
  - aucune information personnelle ni d'appareil envoyée à des tiers ;
  - pas d'analytics ni de publicité tierces, sauf cas limités sans IDFA ni donnée identifiante.
- **5.1.4 Kids :**
  - respecter COPPA, le RGPD et les autres lois applicables ;
  - date de naissance et contact parental demandés uniquement pour se conformer à ces lois ;
  - pas d'analytics ni de publicité tierces ;
  - politique de confidentialité obligatoire ;
  - les termes « For Kids » et « For Children » dans les métadonnées sont réservés à la catégorie Kids (guideline 2.3.8).
- **État de LEON :** les règles n° 6 et 7 et D-054 (aucun SDK de crash tiers) vont dans ce sens. Il faut vérifier que l'appel à la passerelle et à des API tierces (Anthropic, ElevenLabs, Azure) n'envoie aucune donnée identifiante. C'est à faire valider au point 5.1.

### 6.2 Google Play : politique Familles

Source : https://support.google.com/googleplay/android-developer/answer/9893335, vérifié le 2026-12-05.

- **Public cible :**
  - déclarer le public cible dans la Play Console (https://support.google.com/googleplay/android-developer/answer/9285070) ;
  - Google peut corriger cette déclaration.
- **Identifiants interdits** pour une application uniquement destinée aux enfants : ne pas transmettre AAID, SIM Serial, Build Serial, BSSID, MAC, SSID, IMEI ni IMSI. Ne pas demander la permission `AD_ID` en ciblant l'API 33 ou plus. Ne pas collecter la localisation précise.
- **SDK :**
  - seuls les SDK approuvés pour les services destinés aux enfants sont autorisés ;
  - les publicités, si un jour il y en avait, passent uniquement par des SDK Families auto-certifiés (https://support.google.com/googleplay/android-developer/answer/9900633). LEON n'a pas de publicité (règle n° 7).
- **Données :**
  - déclarer toutes les données collectées, y compris par les SDK (https://support.google.com/googleplay/android-developer/answer/11043825) ;
  - respecter COPPA et le RGPD.
- **Contenu :**
  - adapté à l'âge ;
  - pas une simple webview ;
  - rappel de sécurité en ligne pour toute fonction sociale.
- **Teacher Approved :** les applications conformes peuvent demander à être évaluées, sans garantie d'inclusion.

---

## Tableau de synthèse

Abréviations : AD = Apple Developer, PC = Play Console.

### Indispensable au lancement

| Élément | Pourquoi | Coût | Fréquence | Priorité | Action attendue |
|---|---|---|---|---|---|
| Apple Developer Program | Publication iOS, TestFlight, abonnements | 99 USD (vérifié le 2026-12-05) | Annuel | Haute | Créer le compte (idéalement en organisation) |
| Inscription Google Play | Publication Android, Play Billing | 25 USD (vérifié le 2026-12-05) | Unique | Haute | Créer le compte ; si compte personnel, prévoir le test fermé (12 testeurs, 14 jours) |
| App Store Small Business Program | Commission de 15 % au lieu du taux standard | 0 $ (réduction de commission) | Inscription unique, plafond annuel de 1 M USD | Haute | S'inscrire après le Paid Apps Agreement et déclarer les comptes associés |
| Palier 15 % Google Play | 15 % sur les abonnements (reste du monde) ; nouveau barème 10 % + 5 % dans les marchés concernés | 0 $ (réduction de commission) | Inscription unique, calcul par année civile | Haute | Créer l'Account Group puis s'inscrire |
| Revue juridique COPPA / RGPD | Politique de confidentialité, consentement, règles Kids des stores | Estimation à confirmer par devis (aucun chiffre) | Unique, puis à chaque changement de collecte | Haute | Envoyer le paquet 4 de `REVIEW_PACKETS.md` à 2 cabinets |
| Conformité Kids (Apple 1.3 / 5.1.4, Google Familles) | Condition pour être accepté dans la catégorie | 0 $ (travail interne) | À chaque version | Haute | Vérifier les flux de données, la porte parentale et la déclaration du public cible |
| Outils graphiques gratuits (Inkscape, Krita) | Ressources originales SVG ou PNG | 0 $ (GPL) | — | Moyenne | Les utiliser pour les ressources de lancement ; vérifier les pages de licence officielles |

### Facultatif

| Élément | Pourquoi | Coût | Fréquence | Priorité | Action attendue |
|---|---|---|---|---|---|
| API Anthropic (mode connecté) | Explications et histoires générées | Haiku 5.5 : 0,10 $ / 0,50 $ par MTok ; Sonnet 5.5 : 2 $ / 10 $ (vérifié le 2026-12-05) | À l'usage, crédit minimum de 5 $ | Moyenne | Évaluer Haiku 5.5 et l'ajouter à `ALLOWED_MODELS` s'il passe les évaluations |
| Hébergement de la passerelle (Fly.io, Render, Railway) | Nécessaire seulement si le mode connecté est lancé | Non vérifié | Mensuel | Moyenne (haute si mode connecté au lancement) | Relire les pages de prix, choisir une région UE et une instance toujours active |
| ElevenLabs | Voix naturelles pré-rendues | Non vérifié | Mensuel | Moyenne | Lire la page de prix et les conditions commerciales ; choisir des voix sous licence |
| Rive | Leon animé avec synchronisation labiale | Free 0 $, Cadet 9 $, Voyager 32 $ par siège et par mois ; runtime MIT gratuit (vérifié le 2026-12-05) | Mensuel (éditeur) | Basse | Décider s'il faut sortir d'Expo Go (development build) avant de remettre en cause D-004 |
| Blender | Décors et poses de référence | 0 $ (GPL v3) | — | Basse | Seulement si un illustrateur le demande |

### Différable

| Élément | Pourquoi | Coût | Fréquence | Priorité | Action attendue |
|---|---|---|---|---|---|
| Azure AI Speech (évaluation de la prononciation) | Notation de la lecture à voix haute | Non vérifié | À l'usage (heures d'audio) | Basse | Attendre la revue juridique et le pilote, puis relire la page de prix |
| Service de consentement parental vérifiable | Probablement requis si la voix de l'enfant part dans le cloud | Non vérifié | Par vérification ou abonnement | Basse au lancement (option cloud désactivée) | Faire trancher par le conseil ; relire la FAQ COPPA de la FTC |
| Higgsfield | Planches d'ambiance générées | Non vérifié | Mensuel | Basse | Vérifier les droits commerciaux avant tout usage |
| Scenario | Ressources générées dans le style maison | Non vérifié | Mensuel | Basse | Vérifier prix, droits et API sur les pages officielles |
| Rive Enterprise | Obligatoire seulement au-delà de 10 M USD de revenu annuel | 120 $ par siège et par mois (vérifié le 2026-12-05) | Mensuel | Très basse | Aucune action avant ce seuil |
