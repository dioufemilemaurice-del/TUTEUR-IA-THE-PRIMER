# Passation — reprendre LÉON avec un autre assistant

État au 2026-12-12 : **v0.13.0, build 17**, branche `claude/trusting-gauss-yr41hz`, dernier commit `0b3da70`. Tout est poussé.

## À lire d'abord, dans cet ordre
1. `AGENTS.md`: règles Expo (SDK 58, Expo Router dans `src/app/`, `npx expo install`, ne jamais modifier `ios/` ni `android/`).
2. `CLAUDE.md`: carte du code et **règles non négociables**. Elles valent pour tout assistant, quel que soit son nom :
   - aucune clé d'API dans l'app ;
   - un modèle n'écrit jamais d'actions de canevas ni d'évaluations ;
   - une reconnaissance vocale incertaine ne compte jamais contre l'enfant ;
   - les souvenirs gardent leur provenance ;
   - le mode démo dit qu'il est une démo ;
   - porte parentale devant les réglages, les achats et les liens ;
   - pas de publicité, de séries ni de culpabilisation ;
   - uniquement des éléments originaux.
3. `docs/PROGRESS.md`: ce qui est fait, phase par phase (la plus récente en haut).
4. `docs/DECISIONS.md`: le pourquoi de chaque choix (D-001 à D-091).
5. `docs/WORLD_3D.md` et `docs/TECH_SELECTION.md`: le monde 3D et le choix three.js plutôt que Godot.
6. `.claude/skills/leon-*/SKILL.md`: règles maison pour le design, la pédagogie, le canevas, la mémoire et la sécurité. Ce sont de simples fichiers markdown, lisibles par n'importe quel assistant.

## Vérifications obligatoires avant de dire « terminé »
```bash
npx tsc --noEmit
npx expo lint
npx vitest run
EXPO_OFFLINE=1 npx expo export --platform web && npx playwright test --trace off
```
Dernier résultat : tsc OK, lint 0 erreur, 304/304 tests unitaires, 12/12 tests Playwright.

## Consignes du fondateur toujours en vigueur
- Aucune dépense, aucun abonnement, aucun achat de crédits, aucune publication externe sans son autorisation.
- Aucune donnée réelle d'enfant avant la revue juridique et les consentements (`docs/PILOT_PROTOCOL.md` §1).
- Ne jamais inventer un résultat, un lien, un build ou un prix. Un prix vient d'une page officielle avec sa date, sinon on écrit « non vérifié ».
- Ne jamais présenter une simulation comme de l'IA. Ne jamais affirmer une conformité juridique.
- Aucun personnage, marque ou élément copié (Roblox, Minecraft, GTA, Animal Crossing, Duolingo, Bitmoji, UFLI…).
- Répondre en français.

## Où en est le travail
**Fait (v0.13) :**
- village 3D procédural (three.js, react-three-fiber, expo-gl) : construire, ramasser, « Une idée ! », villageois, train, 8 lieux ;
- lien versionné entre le monde et le cerveau pédagogique : le monde ne fixe jamais la maîtrise ;
- échelon « retenu » dans l'échelle de preuves ;
- documents mis à jour, démo republiée, APK construit.

**Reste à faire, du plus utile au moins utile :**
1. Tester l'APK (`apercu/LEON-v0.13.0-build17-android.apk`, ignoré par git, à reconstruire si besoin) sur un vrai Android d'entrée de gamme. Suivre `docs/TESTING_NATIVE.md`, section « 3D world ».
2. Mesurer la fluidité (au moins 30 images par seconde), la chauffe et la batterie ; ajuster `VIEW_RADIUS` et les ombres dans `src/ui/world3d/Scene3D.tsx` si nécessaire.
3. Faire envoyer par l'écran 3D les autres messages du lien monde-cerveau (`OBJECT_PLACED`, `PROJECT_CREATED`, `NPC_INTERACTION`, `WORLD_SAVED`) : ils sont typés et traités dans `src/core/world3d/bridge.ts`, mais pas encore émis.
4. Brancher le niveau 3 de « Une idée ! » (IA optionnelle, via la passerelle, réservé à Plus, avec contrôle des coûts). Interdit : laisser le modèle écrire des actions ; il choisit seulement parmi les plans existants.
5. Essai Godot dès que GitHub est accessible (`@borndotcom/react-native-godot`), à comparer avec three.js sur la fluidité, la taille de l'APK et le temps de démarrage.
6. Côté fondateur : comptes Apple (99 USD par an) et Google Play (25 USD, une fois), revue juridique, pilote. Détails et sources dans `docs/COSTS_AND_TOOLS.md`.

## Reconstruire
- **Web :**
  ```bash
  EXPO_OFFLINE=1 npx expo export --platform web
  node scripts/serve-dist.mjs dist 8081
  ```
- **Démo en un seul fichier :**
  ```bash
  LEON_SINGLE_BUNDLE=1 EXPO_OFFLINE=1 npx expo export --platform web --output-dir dist-single
  node scripts/build-artifact.mjs dist-single dist-artifact/index.html
  ```
- **APK :**
  ```bash
  npx expo prebuild --platform android --clean --no-install
  git checkout package.json
  bash scripts/build-android-local.sh
  ```
  L'APK sort dans `android/app/build/outputs/apk/release/app-release.apk`.
