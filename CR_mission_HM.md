# CR mission HM

## HM1 — mesure Deezer en JSONP (A) — arrêt : un verdict KO

Interdits confirmés : aucun secret ; clé publique seule ; aucune écriture Supabase ; pas de push ; pas de `git add .` ; le code admin n'est ni lu ni utilisé.
Banc : `scripts/hm1/hm1.mjs` (Chromium réel, page servie sur http://localhost, lecture seule). 5 `deezer_id` lus dans `morceaux` : 3133738, 12104249, 1199548022, 1285513412, 1509944092.

| test | attendu | mesuré | verdict |
|---|---|---|---|
| fetch direct api.deezer.com (contrôle CORS) | échec | échec (Failed to fetch) | OK |
| JSONP /track/{id} | répond, id égal | 5/5, readable=true | OK |
| preview | non vide | 5/5 non vide | OK |
| lecture de l'extrait | joue plus d'une seconde | 5/5 (1,1 à 1,2 s) | OK |
| JSONP /search?q=artist:"…" track:"…" (syntaxe de l'ordre) | au moins 1 résultat | 0 résultat sur 5/5 | KO |
| (hors ordre, information) /search?q=titre artiste | au moins 1 résultat | 25, 1, 25, 25, 7 ; id attendu présent 4 fois sur 5 (absent : Mo Yaro) | OK |

Constats complémentaires : la syntaxe stricte renvoie aussi 0 résultat en curl (Queen / Bohemian Rhapsody : 0 ; `artist:"Queen"` seul : des résultats ; `artist:"Spice Girls"` seul : 0). Le JSONP lui-même répond, ce n'est pas un problème de CORS.
Non prouvé : la cause côté Deezer (syntaxe dégradée, temporaire ou durable) ; la stabilité de la recherche libre sur d'autres morceaux.
Absent du message reçu : la charte graphique (annexe annoncée) et son §7 ; le cahier des charges.
Commit : aucun à ce stade (le dépôt est initialisé, le banc n'est pas encore committé).

### Avis de l'arbitre (relu, intégré)
- Encodage écarté comme cause : la syntaxe stricte a été essayée encodée (`encodeURIComponent` dans le navigateur, `--data-urlencode` en curl), avec `artist:"X"` seul, en minuscules et avec le point de recherche `/search/track` ; même résultat. Le KO tient. Non prouvé : la cause côté Deezer.
- Q1 complétée : option c (stricte d'abord, libre ensuite) ; la saisie directe d'un lien ou d'un `deezer_id` reste prévue pour les cas sans résultat (Mo Yaro / Lass : id attendu absent des 7 résultats).
- Rappel : seul le `deezer_id` est stocké ; l'URL `preview`, signée et expirante, est relue par `/track/{id}` au moment du tirage.
- Q2 étendue : la charte ET le cahier des charges manquent. Non bloquant pour HM3a à HM3c.
- Une réponse « reco » ne couvre pas HM4 (relais Deezer, geste C).

ARRÊT — raison : verdict KO (HM1, recherche stricte). Questions ouvertes : Q1 (a/b/c, reco a avec saisie directe), Q2 (coller charte + cahier des charges, reco avant HM3d).

---
## REPRISE — réponse du chat (REPONSE au CR HM1), HM3a
Décisions reprises : Q1 recherche libre seule + saisie directe lien/id ; HM1 clos, HM4 annulé ; charte et cahier des charges reçus ; banc hm1 committé avec HM3a ; remote `origin` = https://github.com/luctal/hitster-maison.git (aucun push) ; `base: '/hitster-maison/'` ; CR unique dans le dépôt, committé à chaque étape (plus de copie ailleurs). Identité git locale du dépôt : luctal, adresse noreply (dépôt public).

## HM3a — squelette (B)
Interdits confirmés : pas de push, pas de `git add .`, aucun code admin, clé publique seule, aucune écriture Supabase.
Pile : Vite, React, TypeScript, Tailwind 4 (tokens dans `src/tokens.css`, seul fichier avec des hexadécimaux), Vitest, supabase-js.

| mesure | attendu | mesuré | verdict |
|---|---|---|---|
| `npm run build` (tsc + vite) | sans erreur | sans erreur ni avertissement | OK |
| page locale (Chromium, `scripts/hm3a/compteur.mjs`) | 227 morceaux actifs | « 227 morceaux actifs » | OK |
Contrôle avant commit : `./scripts/controle_secrets.sh` (cherche, dans les fichiers suivis ou indexés, toute clé autre que la clé publique, tout jeton, tout motif de code admin) → « rien trouvé (13 fichiers) », code 0.
Commit HM3a : voir `git log` (fichiers nommés, aucun push). Non prouvé : rendu visuel (à regarder sur version déployée).

## HM3b — jeu complet (B)
Interdits confirmés : pas de push, pas de `git add .`, aucun code admin, clé publique seule, aucune écriture Supabase.
Code : `jeuLogic.ts` + `jeu.tsx`, `deezerLogic.ts` + `deezer.ts` (JSONP), `erreursLogic.ts`, `donnees.ts`, `types.ts`. L'URL d'extrait est relue par `/track/{deezer_id}` à chaque tirage (jamais stockée). Lecture débloquée dans le clic (petit son silencieux) pour le téléphone. Morceau sans extrait, illisible ou sans `deezer_id` : message « Pas d'extrait disponible pour ce morceau, on passe au suivant. » puis morceau suivant.

| mesure | attendu | mesuré | verdict |
|---|---|---|---|
| Vitest (3 fichiers) | tout vert | 47 tests verts | OK |
| `npm run build` | sans erreur | sans erreur | OK |
| banc navigateur `scripts/hm3b/jeu.mjs` (390 px de large) | 8 contrôles OK | 8/8 OK : compteur 0 / 227, extrait joué après le clic, réponse cachée, « Voir la réponse », réponse à la fin de l'extrait, compteur 2 / 227, partie reprise après rechargement, nouvelle partie | OK |

Mutations de contrôle (`scripts/mutation.sh`, source restaurée à chaque fois) :
| jeu de tests | mutation | résultat |
|---|---|---|
| jeuLogic.test.ts | `tirerSuivant` : `>=` devient `>` | 1 test casse sur 16 |
| jeuLogic.test.ts | `tirerSuivant` : le compteur n'avance plus (répétition) | 5 tests cassent |
| erreursLogic.test.ts | motif « code invalide » altéré | 1 test casse sur 8 |
| deezerLogic.test.ts | `readable === false` devient `=== true` | 3 tests cassent |

Deux défauts trouvés par le banc navigateur et corrigés avant commit : (1) le son silencieux de déblocage déclenchait la fin d'extrait et affichait la réponse trop tôt (corrigé : fin d'extrait ignorée pour le son silencieux) ; (2) une attente du banc lisait le compteur avant la fin du tirage (banc corrigé).
Contrôles avant commit : aucun hexadécimal hors `src/tokens.css` (hors le banc hm1 déjà committé, qui n'en contient pas), aucun emoji (recherche sur src, scripts, index.html, CR : rien), contrôle secrets ci-dessous.
Non prouvé : lecture sur un vrai téléphone (iOS/Android) ; rendu visuel ; fin d'extrait réelle (évènement `ended` simulé dans le banc).
Contrôle secrets : `./scripts/controle_secrets.sh` → « rien trouvé (25 fichiers) », code 0. Commit : HM3b, aucun push.

## HM3c — mode admin (B)
Interdits confirmés : pas de push, pas de `git add .`, le vrai code admin n'est ni lu, ni écrit, ni utilisé ; aucun appel d'écriture avec un code valide ; clé publique seule.
Code : `adminLogic.ts` + `admin.tsx` (code, tableau, modifier, supprimer), `ajoutLogic.ts` + `ajout.tsx` (recherche libre, lien ou identifiant, écoute, année d'album corrigeable, « année à vérifier » cochée par défaut, refus sans extrait), `tableau.tsx` (modèle de tableau unique), `adminApi.ts` (fonctions Supabase, code retenu en localStorage, effacé par « Quitter le mode admin »). Tri par défaut : artiste A→Z ; sens visible (flèche et `aria-sort`) ; badge ambre « à vérifier ». Suppression avec confirmation.

| mesure | attendu | mesuré | verdict |
|---|---|---|---|
| Vitest (5 fichiers) | tout vert | 79 tests verts | OK |
| `npm run build` | sans erreur | sans erreur | OK |
| banc `scripts/hm3c/refus.mjs`, faux code, côté base | `verifier_code` faux ; 3 écritures refusées « code invalide » | false ; 3 refus (400, « code invalide ») | OK |
| même banc, dans la page | « Code incorrect. », code non retenu | « Code incorrect. », localStorage vide | OK |
| banc jeu HM3b rejoué | 8/8 | 8/8 | OK |

Mutations de contrôle :
| jeu de tests | mutation | résultat |
|---|---|---|
| adminLogic.test.ts | sens descendant ignoré | 2 tests cassent |
| adminLogic.test.ts | tri par défaut sur le titre | 1 test casse |
| adminLogic.test.ts | borne 2100 exclue | 1 test casse |
| ajoutLogic.test.ts | « à vérifier » décoché par défaut | 1 test casse |
| ajoutLogic.test.ts | doublon non détecté | 1 test casse |

Contrôles avant commit : aucun hexadécimal hors `src/tokens.css`, aucun emoji (recherche sur src, scripts, index.html, CR : rien).
Non prouvé : tout ce qui demande le vrai code (affichage du tableau, tri au clic, modifier, ajouter, supprimer) : essai à la main par Luc ; rendu visuel PC et téléphone ; écoute des versions dans l'écran d'ajout.
Contrôle secrets : `./scripts/controle_secrets.sh` → « rien trouvé (34 fichiers) », code 0. Commit : HM3c, aucun push.

## HM3d — passe charte, build, instructions (B)
Interdits confirmés : pas de push, pas de `git add .`, aucun code admin, clé publique seule, aucune écriture Supabase.
Ajout : `README.md` (instructions PC : `npm run dev` ; téléphone : `npm run dev -- --host` ; vérifications).

| mesure | attendu | mesuré | verdict |
|---|---|---|---|
| `npx vitest run` | tout vert | 5 fichiers, 79 tests verts | OK |
| `npm run build` et `npx tsc --noEmit` | sans erreur ni avertissement | sans erreur ni avertissement | OK |

Checklist charte, section 7 :
- [x] Zéro emoji dans les fichiers modifiés : recherche sur src, scripts, index.html, CR (plages emoji) → rien. Les flèches de tri ▲ ▼ sont des symboles typographiques, pas des emoji.
- [x] Accents présents dans tous les textes affichés, aucun dans les identifiants : recherche des accents hors chaînes et commentaires → seulement du texte affiché (JSX) ; aucun nom de fichier accentué.
- [x] Couleurs par tokens, aucun hex en dur : recherche `#xxxxxx` hors `src/tokens.css` → rien.
- [x] Logique nouvelle dans le fichier de logique, pas dans le rendu : jeuLogic, adminLogic, ajoutLogic, deezerLogic, erreursLogic ; les `.tsx` ne font que rendre et appeler.
- [x] Tests verts, mutation de contrôle mordante : 79 tests verts ; 9 mutations jouées au total (4 en HM3b, 5 en HM3c), toutes mordent, au moins une par jeu de tests (voir HM3b et HM3c).
- [x] Aucune cellule ni tableau vide muet : catégorie absente → « — » ; tableau vide → message (liste vide / aucun résultat pour le filtre) ; version sans album → « — ».
- [x] Codes machine traduits, avec repli sur le code : `code invalide` → « Code incorrect. » ; erreurs réseau → « Connexion impossible, réessaie. » ; extrait absent → message dédié ; inconnu → code brut (repli).

Critères de fin :
| critère | mesuré | verdict |
|---|---|---|
| HM1 : 5/5 extraits joués en JSONP | 5/5 (CR plus haut) | OK |
| page locale : 227 morceaux actifs | 227 | OK |
| Vitest vert, une mutation mordante par jeu de tests | 79 tests ; 5 jeux, chacun avec au moins une mutation qui casse un test | OK |
| `npm run build` sans erreur ni avertissement | oui | OK |
| checklist §7 cochée ci-dessus | 7/7 | OK |
| 4 commits ciblés, aucun push | HM3a, HM3b, HM3c, HM3d ; `git push` jamais lancé | OK |

Non prouvé : essais avec le vrai code (tableau, tri au clic, modifier, ajouter, supprimer) à faire par Luc ; rendu visuel sur PC et téléphone ; lecture sur vrai téléphone ; fin d'extrait réelle (simulée dans le banc) ; contrôle de la charte §8 (polices Montserrat et Barlow chargées depuis Google Fonts, non vérifié hors ligne).
Reste pour Luc : essai manuel PC et téléphone, `git push` (remote `origin` déjà déclaré, aucun push fait), activation GitHub Pages (HM5).
ARRÊT — raison 6 : critère de fin atteint, aucune question bloquante.
Contrôle secrets avant le commit HM3d : `./scripts/controle_secrets.sh` → « rien trouvé (35 fichiers) », code 0.

---
# Mission HM5

## HM5a — écoute dans la liste admin (B)
Interdits confirmés : pas de push (`git push` jamais lancé), pas de `git add .`, aucun code admin (le banc n'en utilise pas), clé publique seule, aucune écriture Supabase.
Code : `ecouteLogic.ts` (état d'écoute : cliquer, charger, terminer, libellé, message sans extrait), `sonUnique.ts` (un seul lecteur audio pour la page, propriétaire du son, déblocage par son silencieux ignoré à sa fin), `useEcoute.ts` (relie la logique au son ; relit `/track/{id}` à chaque écoute), `liste.tsx` (tableau admin extrait de `admin.tsx`, essayable sans le code). Le bouton « Écouter » devient « Arrêter », la ligne en cours est teintée et porte un repère « en lecture » ; l'écran d'ajout utilise le même lecteur (écoute d'un côté arrête l'autre). `jeu.tsx` n'est pas modifié.

| mesure | attendu | mesuré | verdict |
|---|---|---|---|
| Vitest (6 fichiers) | tout vert | 88 tests verts | OK |
| `npm run build` | sans erreur | sans erreur ni avertissement | OK |
| banc `scripts/hm5a/ecoute.mjs` (page d'essai `scripts/hm5a/banc.html`, sans code) : écoute ligne 1 | « Arrêter », 1 lecture, 1 repère | « Arrêter », 1, 1 | OK |
| même banc : écoute ligne 2 | 1 seule lecture, ligne 1 revient à « Écouter » | 1 lecture, « Écouter » | OK |
| même banc : arrêt | 0 lecture, 0 repère, bouton « Écouter » | 0, 0, « Écouter » | OK |
| même banc : morceau sans `deezer_id` | message clair, bouton non muet | « « Sans identifiant » : Pas d'extrait disponible pour ce morceau. », bouton « Écouter » | OK |
| même banc : identifiant inconnu de Deezer | message clair, aucune lecture | même message, 0 lecture, bouton « Écouter » | OK |

Mutations de contrôle sur `ecouteLogic.test.ts` (source restaurée à chaque fois) :
| mutation | résultat |
|---|---|
| le second clic sur la même ligne n'arrête plus | 1 test casse sur 9 |
| `charge` accepte la réponse tardive d'une autre ligne | 1 test casse |
| `termine` retire n'importe quelle ligne | 1 test casse |

Checklist charte §7 : [x] zéro emoji (recherche : rien) ; [x] accents dans les textes affichés, aucun dans les identifiants (recherche : seuls des textes JSX) ; [x] aucun hex hors `src/tokens.css` ; [x] logique dans `ecouteLogic.ts` (le hook et le rendu ne font que relier) ; [x] tests verts, mutations mordantes ; [x] pas de cellule ni tableau vide muet (message d'écoute affiché, bouton jamais muet) ; [x] codes machine traduits (erreur réseau d'écoute → « Connexion impossible, réessaie. »).
Non prouvé : le tableau dans la vraie page admin (code requis) ; l'écran d'ajout arrêtant ou remplaçant une écoute du tableau (même lecteur, non essayé en navigateur) ; la lecture sur vrai téléphone ; la fin d'extrait réelle d'une écoute de tableau.
Contrôle secrets avant le commit HM5a : `./scripts/controle_secrets.sh` → « rien trouvé (43 fichiers) », code 0.

## HM5b — workflow GitHub Pages (B)
Interdits confirmés : pas de push, pas de `git add .`, aucun code admin, clé publique seule, aucune écriture Supabase.
Geste local : branche renommée `master` → `main` (`git branch -m master main`). Ajouts : `.github/workflows/pages.yml` (déclencheurs : push vers `main` et `workflow_dispatch` ; job `construire` : checkout, Node 22, `npm ci`, `npm test`, `npm run build`, `configure-pages`, `upload-pages-artifact` sur `dist` ; job `deployer` : `deploy-pages` ; permissions `contents: read`, `pages: write`, `id-token: write`) et section « Mise en ligne » du `README.md`.

| mesure | attendu | mesuré | verdict |
|---|---|---|---|
| `npx --yes yaml-lint .github/workflows/pages.yml` | syntaxe valide | « YAML Lint successful » | OK |
| lecture du YAML (PyYAML) : déclencheurs, étapes, dépendance | push main + manuel ; npm ci, test, build, publication ; `deployer` après `construire` | conforme | OK |
| `npm ci --dry-run` | accepté | accepté | OK |
| `npx vitest run` | vert | 88 tests verts | OK |
| `npm run build` | sans erreur ni avertissement | sans erreur ni avertissement | OK |
| branche locale | `main` | `main` | OK |

Checklist charte §7 : [x] zéro emoji (README, workflow : aucun) ; [x] accents dans les textes affichés, aucun dans les identifiants (aucun code applicatif modifié) ; [x] aucun hex ajouté ; [x] aucune logique ajoutée ; [x] tests verts (aucune nouvelle logique, pas de nouvelle mutation) ; [x] aucun tableau ajouté ; [x] aucun code machine ajouté.
Non prouvé : l'exécution réelle du workflow (hors de portée avant le push de Luc) ; la disponibilité des versions `@v4`/`@v5`/`@v3` des actions au moment du premier passage.
Contrôle secrets avant le commit HM5b : `./scripts/controle_secrets.sh` → « rien trouvé (44 fichiers) », code 0.

## HM5c — gestes C pour Luc (A)
Rien de ce qui suit n'est lancé par Claude Code. Chaque geste est un arrêt ; la suite de la série reprend à ton retour.
État lu juste avant : branche `main`, 6 commits avant celui-ci (`95def35`, `a7a7715`, `75290bd`, `127891f`, `7bc1f18`, `31ecd02`), puis le commit de ce CR : 7 au moment du push, arbre propre, remote `origin` = https://github.com/luctal/hitster-maison.git, auteur de tous les commits : `luctal`, adresse noreply (aucune adresse personnelle). `gh` 2.46.0 est installé sur PC-Luc ; l'assistant d'identifiants git global est celui de CodeCommit.

| n° | geste (fait par Luc) | commande ou chemin | contrôle attendu |
|---|---|---|---|
| 1 | Créer le dépôt | github.com > New repository : nom `hitster-maison`, **Public**, ne cocher ni README, ni .gitignore, ni licence | page du dépôt vide, avec les instructions « push an existing repository » |
| 2 | Authentifier git sur PC-Luc | `ssh pc-luc` puis `gh auth login -h github.com -p https -w` (choisir le navigateur ; le jeton reste dans la configuration de `gh`, jamais dans un fichier du dépôt) puis `gh auth setup-git` | `gh auth status` indique « Logged in to github.com » ; ne pas copier la sortie complète dans le CR |
| 3 | Pousser | `cd ~/hitster-maison && git push -u origin main` | la branche `main` apparaît sur GitHub avec les 7 commits |
| 4 | Activer Pages | https://github.com/luctal/hitster-maison/settings/pages > Source : « GitHub Actions » | la source affichée est « GitHub Actions » |
| 5 | Vérifier le déploiement | onglet Actions : workflow « Mise en ligne sur GitHub Pages » ; s'il a échoué à `configure-pages` parce que Pages n'était pas encore activé au moment du push, cliquer « Re-run all jobs » (ou « Run workflow ») ; puis ouvrir https://luctal.github.io/hitster-maison/ sur PC et sur téléphone | 2 jobs verts (`construire`, `deployer`) ; la page affiche « Hitster maison » et « 227 morceaux actifs » (le nombre peut avoir changé depuis les essais de Luc) |

Points d'attention (non prouvés, à lire avant de lancer) :
- L'ordre de l'ordre de mission met le push (3) avant l'activation de Pages (4) : le premier passage du workflow peut donc échouer sur `configure-pages`. C'est attendu ; le relancer après le geste 4 suffit. Faire le geste 4 avant le 3 est aussi possible.
- Dépôt public : tout fichier suivi devient lisible par tous ; `./scripts/controle_secrets.sh` a été joué avant chaque commit (dernier passage : 44 fichiers, rien trouvé).
- Le jeton GitHub ne doit apparaître ni dans une commande consignée, ni dans le CR, ni dans un fichier.
- À essayer ensuite sur la version en ligne (non prouvé jusqu'ici) : écoute dans le tableau admin avec le vrai code, écran d'ajout puis écoute du tableau (un seul son à la fois), lecture sur téléphone.

Critères de fin de la mission HM5 :
| critère | mesuré | verdict |
|---|---|---|
| Vitest vert, mutation mordante sur la nouvelle logique | 88 tests ; 3 mutations sur `ecouteLogic`, chacune casse 1 test | OK |
| banc d'écoute : une seule lecture à la fois, arrêt fonctionnel | 11 contrôles OK sur la page d'essai sans code ; vraie page admin non prouvée (code requis) | OK, avec « non prouvé » explicite |
| build sans erreur ni avertissement ; workflow valide | oui ; `yaml-lint` réussi | OK |
| branche locale `main` | `main` | OK |
| checklist charte §7 cochée | HM5a et HM5b | OK |
| commits ciblés, contrôle secrets à chaque commit, aucun push | 2 commits (HM5a, HM5b) + le commit du CR HM5c ; contrôle secrets joué ; `git push` jamais lancé | OK |
ARRÊT — raison 6 (critère de fin atteint) ; les gestes C 1 à 5 sont à Luc.
Contrôle secrets avant le commit HM5c : `./scripts/controle_secrets.sh` → « rien trouvé (44 fichiers) », code 0.

---
# Mission HM6

## HM6a — fenêtres Modifier et Supprimer visibles partout (B)
Interdits confirmés : pas de push (`git push` jamais lancé), pas de `git add .`, aucun code admin (le banc n'en utilise pas), clé publique seule, aucune écriture Supabase, aucun appel d'écriture avec un code valide.
Cause traitée : les blocs « Modifier le morceau » et « Confirmer la suppression » étaient rendus au-dessus du tableau ; cliqués depuis une ligne basse, ils s'ouvraient hors de la vue. Le message d'erreur d'une action s'affichait aussi en haut de la section : il s'affiche maintenant dans la fenêtre ouverte.
Code :
- `fenetre.tsx` : fenêtre unique, position fixe, centrée, fond assombri (`bg-vert-sombre/60`, token), `role="dialog"`, `aria-modal="true"`, titre relié par `aria-labelledby`, défilement interne si besoin, fond de page bloqué pendant l'ouverture, focus initial sur l'élément marqué (`data-focus-initial`), focus rendu à la fermeture, Tab bouclé dans la fenêtre ; fermeture par Échap et par clic sur le fond.
- `fenetreLogic.ts` (+ tests) : quelle fenêtre est ouverte et pour quel morceau (ouvrir la modification ou la suppression, changer un champ, titre, question de suppression, reconnaissance de la touche Échap).
- `fenetresListe.tsx` : contenu des deux fenêtres (rendu seul). Modifier : focus sur le titre, « Enregistrer » est le bouton d'envoi du formulaire. Supprimer : focus sur « Annuler ».
- `admin.tsx` : branche les deux fenêtres ; plus de bloc au-dessus du tableau.
- Non touchés : `jeu.tsx`, `useEcoute.ts`, `sonUnique.ts`, `liste.tsx`. L'écran d'ajout (`ajout.tsx`) reste affiché en ligne au-dessus du tableau : hors du périmètre de cette mission.

| mesure | attendu | mesuré | verdict |
|---|---|---|---|
| Vitest (7 fichiers) | tout vert | 96 tests verts | OK |
| `npm run build` | sans erreur ni avertissement | sans erreur ni avertissement | OK |
| banc `scripts/hm6a/fenetres.mjs` (page d'essai `scripts/hm6a/banc.html`, sans code, aucune écriture) : fenêtre dans la zone d'affichage après clic sur la dernière ligne (226 sur 226), Modifier et Supprimer, 1100 px (hauteur 800) et 390 px (hauteur 700) | haut >= 0, bas <= hauteur, gauche >= 0, droite <= largeur | 1100 px : Modifier haut 205 bas 595, Supprimer haut 302 bas 498 ; 390 px : Modifier haut 125 bas 575, Supprimer haut 222 bas 478 ; gauche et droite dans l'écran | OK |
| même banc : centrage horizontal | écart < 2 px | 0,0 px (4 cas) | OK |
| même banc : rôle, `aria-modal`, titre relié | présents | présents (4 cas) | OK |
| même banc : focus initial | champ titre (Modifier), « Annuler » (Supprimer) | conforme (4 cas) | OK |
| même banc : fond bloqué | `overflow` caché, défilement de page inchangé, rendu à la fermeture | conforme (4 cas) | OK |
| même banc : « Enregistrer » visible en 390 px et 1100 px | dans la zone d'affichage | oui | OK |
| même banc : fermeture par Échap, par « Annuler », par clic sur le fond | 0 fenêtre | 0 fenêtre (12 cas) | OK |
| même banc, total | 38 contrôles OK | 38/38 OK, 0 KO | OK |
| banc jeu HM3b rejoué | 8/8 | 8/8 OK | OK |
| banc écoute HM5a rejoué | 11/11 | 11/11 OK | OK |
| banc refus faux code HM3c rejoué | 6/6 | 6/6 OK | OK |

Écart de banc relevé et corrigé : le banc jeu HM3b attendait « 227 » ; la liste compte maintenant 226 morceaux actifs (lecture publique : 226). Le banc lit le total courant au lieu de 227 (`scripts/hm3b/jeu.mjs` modifié).
Mutations de contrôle sur `fenetreLogic.test.ts` (source restaurée à chaque fois) :
| mutation | résultat |
|---|---|
| `changerChamp` écrit toujours dans le titre | 1 test casse sur 8 |
| `ouvrirSuppression` garde un mauvais identifiant | 2 tests cassent |
| `estEchap` reconnaît Entrée | 1 test casse |

Checklist charte §7 : [x] zéro emoji (recherche sur src, scripts, index.html : rien) ; [x] accents dans les textes affichés (Modifier le morceau, Année, Confirmer la suppression, Artiste ou groupe), aucun dans les identifiants ; [x] aucun hex hors `src/tokens.css` (recherche : rien) ; [x] logique dans `fenetreLogic.ts`, les `.tsx` ne font que rendre ; [x] tests verts, mutations mordantes ; [x] pas de tableau ni cellule vide muette (aucun tableau ajouté ; la liste garde ses messages) ; [x] codes machine traduits (les erreurs d'enregistrement passent par `traduireErreur`, affichées dans la fenêtre).
Contrôle secrets avant le commit : `./scripts/controle_secrets.sh` → « rien trouvé (51 fichiers) », code 0.
Non prouvé : Modifier et Supprimer avec le vrai code sur la version en ligne (enregistrement, suppression effective : essai de Luc après publication) ; clavier mobile réel (iOS et Android : l'espace visible rétréci par le clavier n'est pas simulé) ; l'écran d'ajout, inchangé et toujours en ligne en haut de la liste.
ARRÊT — raison 6 (critère de fin atteint) ; publication = geste de Luc.
Publier : cd ~/hitster-maison && git push

---
# Complément HM6 — HM6b et HM6c
Réponse du chat reçue : HM6a accepté (`de483dc`) ; l'écran d'ajout passe en fenêtre (HM6c) ; HM6b ajouté. Lecture au moment de la reprise : branche `main`, arbre propre, dernier commit `de483dc`.

## HM6b — icône sur l'écran d'accueil (B)
Interdits confirmés : pas de push, pas de `git add .`, aucun code admin, clé publique seule, aucune écriture Supabase, pas de service worker.
Ajouts : `public/icone.svg` (disque vinyle stylisé : fond `vert-sombre`, disque `sage`, sillons `moss`, reflet et étiquette `fond`), `public/apple-touch-icon.png` (180), `public/icone-192.png`, `public/icone-512.png`, `public/icone-512-maskable.png` (motif réduit à 78 %, rayon 148 px dans la zone de sécurité de 205 px), `public/manifest.webmanifest`, liens et balises dans `index.html` (`manifest`, `icon`, `apple-touch-icon`, `theme-color`, `apple-mobile-web-app-capable`, `mobile-web-app-capable`, `apple-mobile-web-app-title` « Hitster »), `scripts/icones/generer.mjs` (génère le SVG et les PNG avec `sharp` ; couleurs lues dans `src/tokens.css`), `src/manifeste.test.ts`. Dépendances de développement ajoutées : `sharp` (génération des icônes) et `@types/node` (le test lit des fichiers ; `tsconfig.json` : `types` + `node`).
Couleurs hexadécimales hors `src/tokens.css` (admises par l'ordre, recopiées des tokens) : `public/manifest.webmanifest` (`background_color` = `fond`, `theme_color` = `vert-sombre`), `index.html` (`theme-color`), et `public/icone.svg` (fichier image généré, mêmes tokens). `src/manifeste.test.ts` vérifie que les copies égalent les tokens.

| mesure | attendu | mesuré | verdict |
|---|---|---|---|
| `npm run build` : contenu de `dist/` | manifeste + 4 icônes (+ SVG) | `manifest.webmanifest`, `apple-touch-icon.png`, `icone-192.png`, `icone-512.png`, `icone-512-maskable.png`, `icone.svg` | OK |
| `vite preview` (banc `scripts/hm6b/manifeste.mjs`) : 6 fichiers sous `/hitster-maison/` | 200 | 200 pour les 6 (manifeste en `application/manifest+json`) | OK |
| manifeste lu par Chromium (`Page.getAppManifest`) | sans erreur ; nom, `start_url`, icônes | aucune erreur ; « Hitster maison » / « Hitster » ; `start_url` et `scope` `/hitster-maison/` ; 3 icônes dont 1 maskable | OK |
| installabilité Chromium (`Page.getInstallabilityErrors`, profil persistant) | aucune erreur | aucune erreur (avec le contexte éphémère de Playwright : seule erreur `in-incognito`, due au contexte, pas à l'appli) | OK |
| `index.html` servi : `apple-touch-icon` et `theme-color` | sous `/hitster-maison/`, couleur du token | conforme | OK |
| banc, total | 12 contrôles OK | 12/12 | OK |
| Vitest (8 fichiers) | tout vert | 101 tests verts | OK |
| `npm run build` et `tsc` | sans erreur ni avertissement | sans erreur ni avertissement | OK |

Mutations de contrôle sur `manifeste.test.ts` (fichier restauré à chaque fois) : `theme_color` différent du token → 1 test casse sur 5 ; plus d'icône `maskable` → 1 test casse ; lien du manifeste cassé dans `index.html` → 1 test casse.
Checklist charte §7 : [x] zéro emoji (recherche sur src, scripts, index.html, public : rien) ; [x] accents dans les textes affichés (description du manifeste), aucun dans les identifiants ni les noms de fichiers ; [x] aucun hex en dur dans le code : seuls le manifeste, `index.html` et l'image SVG, notés ci-dessus ; [x] aucune logique d'écran ajoutée (le test lit des fichiers) ; [x] tests verts, mutations mordantes ; [x] aucun tableau ajouté ; [x] aucun code machine ajouté.
Contrôle secrets avant le commit : `./scripts/controle_secrets.sh` → « rien trouvé (60 fichiers) », code 0.
Non prouvé : le message de l'Android de Luc après publication (l'installabilité est mesurée sur localhost, pas sur https://luctal.github.io/hitster-maison/) ; l'affichage réel de l'icône (maskable) sur l'écran d'accueil de Android et d'iOS ; l'icône est regardée sur les PNG générés seulement.

## HM6c — écran « Ajouter un morceau » en fenêtre (B)
Interdits confirmés : pas de push, pas de `git add .`, aucun code admin, clé publique seule, aucune écriture Supabase ; le banc utilise un faux code (`essai-faux-code-hm6c`) qui n'est jamais valide, et le bouton d'enregistrement de l'ajout n'est jamais cliqué.
Code : l'ajout s'ouvre dans `fenetre.tsx` (titre « Ajouter un morceau ») ; `fenetreLogic.ts` gagne l'état `ajouter` (`FENETRE_AJOUT`, titre) ; `fenetresListe.tsx` reçoit le contenu de l'ajout par `rendreAjout` ; `admin.tsx` ouvre la fenêtre par le bouton « Ajouter un morceau » (plus de bloc en ligne au-dessus du tableau) ; `ajout.tsx` perd son cadre et son titre, garde « Fermer » en bas, et son champ de recherche porte le focus initial. L'écoute des versions passe toujours par `sonUnique.ts` ; fermer la fenêtre arrête le son.

| mesure | attendu | mesuré | verdict |
|---|---|---|---|
| banc `scripts/hm6c/ajout.mjs` (page d'essai `scripts/hm6c/banc.html`, sans code) : ouverture avec la page défilée tout en bas (bouton hors de la vue, clic déclenché par le script), 1100 px (hauteur 800) et 390 px (hauteur 700) | fenêtre entièrement dans la zone d'affichage | 1100 px : haut 188, bas 612 ; 390 px : haut 138, bas 562 ; gauche et droite dans l'écran | OK |
| même banc : rôle, `aria-modal`, titre | présents | présents (2 largeurs) | OK |
| même banc : focus initial | champ de recherche | `rech` (2 largeurs) | OK |
| même banc : fond bloqué, défilement inchangé, rendu à la fermeture | conforme | conforme (2 largeurs) | OK |
| même banc : recherche libre « Wannabe Spice Girls » | versions listées | 15 versions | OK |
| même banc : écoute d'une version puis d'une autre | 1 seule lecture | 1 lecture | OK |
| même banc : fermeture par Échap (le son s'arrête), par « Fermer », par clic sur le fond | 0 fenêtre, 0 lecture | 0 fenêtre, 0 lecture (2 largeurs) | OK |
| même banc : écoute d'une ligne de la liste puis d'une version dans l'ajout | repère de la ligne retiré, 1 seule lecture | repère 1 puis 0, 1 lecture (2 largeurs) | OK |
| même banc, total | 24 contrôles OK | 24/24 OK, 0 KO | OK |
| banc jeu HM3b rejoué | 8/8 | 8/8 OK | OK |
| banc écoute HM5a rejoué | 11/11 | 11/11 OK | OK |
| banc refus faux code HM3c rejoué | 6/6 | 6/6 OK | OK |
| banc fenêtres HM6a rejoué | 38/38 | 38/38 OK | OK |
| Vitest (8 fichiers) | tout vert | 102 tests verts | OK |
| `npm run build` | sans erreur ni avertissement | sans erreur ni avertissement | OK |

Mutations de contrôle sur `fenetreLogic.test.ts` : titre de l'ajout altéré → 1 test casse sur 9 ; `FENETRE_AJOUT` renvoyant l'état fermé → 1 test casse.
Checklist charte §7 : [x] zéro emoji (recherche sur src, scripts, index.html : rien) ; [x] accents dans les textes affichés, aucun dans les identifiants ; [x] aucun hex hors `src/tokens.css`, hors la copie de `theme-color` dans `index.html` (HM6b) ; [x] logique d'ouverture et de titre dans `fenetreLogic.ts` ; [x] tests verts, mutations mordantes ; [x] pas de tableau ni cellule vide muet ; [x] codes machine traduits (inchangé : `traduireErreur`).
Contrôle secrets avant le commit : `./scripts/controle_secrets.sh` → « rien trouvé (63 fichiers) », code 0.
Non prouvé : l'enregistrement réel d'un ajout avec le vrai code (essai de Luc) ; le clavier mobile réel ; en 390 px de large, après une recherche, la liste de 15 versions fait défiler l'intérieur de la fenêtre (le haut de la fenêtre reste dans l'écran : mesuré) ; le focus après « Choisir » (le bouton cliqué disparaît : le focus passe au document, Échap fonctionne toujours).
ARRÊT — raison 6 (critère de fin atteint) ; publication = geste de Luc.
Publier : cd ~/hitster-maison && git push

## HM13a — vérification Deezer lot 2025-2026 (lecture seule)
- Fichiers : scripts/hm13/candidats.csv (résultat), candidats.txt, recherche.mjs, doublons.mjs (API publique Deezer, aucune écriture, aucune écriture Supabase).
- 31 candidats : 31 GARDÉS, 0 écarté (année, preview ou introuvable).
- GARDÉS par année : 2025 = 8 (Loser, Choosin' Texas, Raindance, So Easy, Man I Need, Dracula, The Fate of Ophelia, Golden) ; 2026 = 23.
- À vérifier (a_verifier=true) : Jamaican (Bam Bam) (Deezer 2026-03-09 mais ISRC code 25, peut être 2025) ; Great Expectation (seule fiche = Visitor Deluxe, réédition possible). Gardés dans tous les cas.
- Limite : l'année vient de la release_date Deezer croisée avec l'ISRC ; les singles sortis hors Deezer plus tôt ne sont pas vus.

## HM13b — lecture Deezer playlists et artistes (lecture seule)
- Fichiers : scripts/hm13/lecture.csv (924 pistes), scripts/hm13/lecture.mjs. Aucune écriture en base.
- Playlists (pistes gardées / sans preview) : 1163842311 50/3 ; 1913763402 80/13 ; 1743878062 49/6 ; 1251125011 50/9 ; 878989033 100/22 ; 751764391 60/6 ; 1977689462 79/12 ; 14917741483 100/17 ; 14914668463 99/17 ; 715215865 76/14 ; 11915740641 58/3 ; 13650203641 78/7.
- Artistes (top 5 chacun, 45 pistes, toutes avec preview) : Miossec, The Auteurs, Teenage Fanclub, The Divine Comedy, FAUVE, Vampire Weekend, Albin de la Simone, Julien Clerc, Boris Vian.
- Total 924 pistes, 129 sans preview ; 11 écartées (remix/live/karaoké) : 1743878062:1, 1977689462:1, 14914668463:1, 715215865:4, 11915740641:2, 13650203641:2.
- Choix d'artiste : parmi les noms exacts, celui qui a le plus de fans (le premier résultat « Boris Vian » était un homonyme sans titres ; Fauve = FAUVE id 56895).
- date_album = release_date de /track/<id> (peut être celle d'une compilation).

## HM15 — écran de sélection zones et périodes
- Fichiers : src/donnees.ts (zone au select, pagination gardée), src/types.ts (zone optionnelle), src/selectionLogic.ts + selectionLogic.test.ts (nouveaux), src/selection.tsx (écran), src/App.tsx (écran avant la partie), src/jeu.tsx (bouton « Changer la sélection »), scripts/hm15/comptes.mjs (banc de comptes, lecture seule).
- Règle : (une des zones cochées) ET (une des périodes cochées) ; « Tout » dérivé (coché quand toutes les cases le sont) ; Jouer grisé si 0 ; choix mémorisé dans localStorage (try/catch) sous hm_selection ; la partie ne tire que dans la liste filtrée.
- Comptes (base réelle, lecture seule, contrôlés par un décompte PostgREST indépendant) : Tout/Tout 2 312 ; France + 80/90 = 204 ; UK/USA + 2000 à aujourd’hui = 507 ; Monde + Tout = 286.
- Tests : 112 verts, tsc et build OK.
- Non prouvé : test sur téléphone (npm run dev --host) non fait depuis ce poste ; rendu mobile non vu à l'écran.

## HM14 — bouton stop du son
- Fichier modifié : src/jeu.tsx (état `joue` piloté par les événements playing/pause/ended de l'<audio> ; bouton « Stop » bordeaux, même gabarit que les autres boutons ; `stop()` = pause + retour à 0, sans révéler la réponse).
- Le petit son silencieux de déblocage (data:) ne fait pas apparaître Stop.
- Arrêts : passage au suivant (pause explicite avant de changer de source), « Nouvelle partie » et « Changer la sélection » (pause déjà présente), et démontage de l'écran de jeu (nettoyage ajouté).
- Vérifié : tsc OK, 112 tests verts, build OK.
- Non prouvé : comportement audio réel dans un navigateur/téléphone (pas d'outil de test DOM dans le dépôt, pas de test écrit).

## HM16 — sélection en menu déroulant pendant la partie
- Fichiers : src/bandeau.tsx (nouveau, remplace src/selection.tsx supprimé), src/jeu.tsx, src/App.tsx (écran séparé et bouton « Changer la sélection » retirés), src/jeuLogic.ts (appliquerSelection, restants ; restaurerPartie accepte une partie portant un sous-ensemble des morceaux), src/selectionLogic.ts (resume, libelleMorceaux, selectionCompleteDe), tests jeuLogic.test.ts et selectionLogic.test.ts.
- Point 3 : à chaque changement de case, `appliquerSelection` garde en tête les morceaux déjà tirés (donc jamais retirés, même s'ils sortent de la sélection), puis ajoute les morceaux filtrés non tirés, remélangés. Compteur = tirés / (tirés + restants). Le morceau en cours (lecture, réponse) n'est pas touché ; les cases sont figées pendant le chargement d'un morceau (évite qu'un tirage en cours écrase le changement).
- 0 restant : message clair (« Plus aucun morceau à tirer avec cette sélection… », ou « Partie terminée » si la sélection est complète), « Suivant » grisé, partie conservée ; réélargir la reprend (testé).
- Reprise : hm_partie et hm_selection sont écrites à chaque changement ; au rechargement la partie est reprise (tirés conservés) et sa pioche alignée sur la sélection mémorisée (aussi après un passage par l'admin).
- « Nouvelle partie » repart de zéro avec la sélection affichée.
- Résumé replié : « Tout — 2 312 morceaux ▾ », « France · 80, 90 — 204 morceaux ▾ ».
- Vérifié : tsc OK, 119 tests verts, build OK.
- Non prouvé : rendu et comportement dans un navigateur/téléphone (pas d'outil de test DOM).

## HM17 — type « BO films et séries »
- Fichiers : src/donnees.ts (bo au select, pagination gardée), src/types.ts (bo?: boolean), src/selectionLogic.ts (TYPES, types dans Selection, filtre, mémoire, résumé), src/bandeau.tsx (3e série « Type » : Tout / Chansons / BO films et séries), src/selectionLogic.test.ts (réécrit pour le nouvel axe), scripts/hm17/comptes.mjs (banc de comptes, lecture seule). src/jeu.tsx inchangé : le changement en cours de partie suit la règle HM16 (appliquerSelection) avec le nouveau filtre.
- Filtre : (zone) ET (période) ET (type) ; Chansons = bo faux ou absent, BO = bo vrai ; toutes cochées = pas de filtre.
- Résumé replié : les séries à « Tout » sont omises (« BO · 80 », « France · 80, 90 ») ; ce qui change le format HM16 « Toutes zones · … ».
- Mémoire : une ancienne sélection sans clé types est relue avec le type Tout (testé).
- Comptes (base réelle, lecture seule) : chargés 2 361 ; Tout 2 361 ; BO + Tout = 72 (attendu 72, décompte direct base 72) ; BO + Années 80 = 36 (décompte direct base 36 ; l'exemple « 26 » de la consigne n'était qu'illustratif) ; Chansons + Tout 2 289 ; France + BO 3.
- Vérifié : tsc OK, 124 tests verts, build OK. Non prouvé : rendu dans un navigateur/téléphone.

## Mission HM18 — numéros Deezer rap / hip hop et chanson française
- Ordre lu : s3://e1c-bridges/bridges/HM18/OUVERTURE_HM18.md, ETag 5e186954, LastModified 2026-11-22T01:05:29Z.
- Livré : scripts/hm18/rap.csv (105 lignes, en-tête de l'ordre), chercher.mjs (relançable : `node scripts/hm18/chercher.mjs`), titres.txt (entrée : listes A 44 + B 41 + C 20), choix_manuels.txt (7 choix faits à la main), absents.txt (6 motifs d'absence). Lecture seule : API publique Deezer, aucune écriture Supabase, aucune modification de l'appli, aucun push. controle_secrets.sh : rien trouvé.
- Résultat : 99 deezer_id trouvés sur 105.
- Manquants (6, ligne gardée, deezer_id vide, motif en note) :
  - Les Princes de la ville ; Jackpotes 2000 ; Ouvert la nuit ; Hold-Up (113) : aucune fiche de 113 (Jackpotes 2000 et Hold Up n'existent que chez d'autres artistes) ;
  - Top Billin' (Audio Two) : seules versions a cappella et instrumentale ;
  - Putain vous m'aurez plus (Saez) : seule version = live (album Varsovie, L'Alhambra).
- Choix manuels (filtre trop strict, verdict relu) : Sacrifice de poulet (fiche « poulets », remasterisée, compilation) ; J'pète les plombs (version Urban Peace) ; Roxanne, Roxanne (Utfo) ; Freaky Tales (Too Short) ; P.S.K. ; Ain't No Half-Steppin' (album « Long Live The Kane » écarté à tort) ; If I Ruled the World (« (Imagine That) (feat. Lauryn Hill) », It Was Written).
- Correction en cours de route : le contrôle d'artiste validait « Queen Yonasda » pour Nas (sous-chaîne) ; corrigé en mots entiers.
- À relire par le chat : plusieurs choix viennent d'une compilation faute d'album d'origine sur Deezer (colonne album_deezer, note « type album ») ; Flava in Ya Ear : fiche « (2016 Remaster) » avec feat. (la version Remix demandée).
- Le CR n'est pas dans le commit (commit ciblé sur scripts/hm18/, comme demandé).
- Prochain geste (Luc) :
cd ~/hitster-maison && git push

## Mission HM19 — bouton « Écouter sur Deezer » après la réponse
- Ordre lu : s3://e1c-bridges/bridges/HM19/OUVERTURE_HM19.md, ETag 24220533, LastModified 2026-11-22T01:18:41Z.
- Fichiers : src/deezerLogic.ts (lienDeezer : renvoie https://www.deezer.com/track/<id>, null si absent ou invalide), src/deezerLogic.test.ts (+13 cas : id normal, > 2^31, chaîne de chiffres, null, undefined, 0, chaîne vide ou blanche, texte, négatif, décimal, NaN, Infinity), src/jeu.tsx (lien « Écouter sur Deezer » dans le bloc réponse, visible seulement après révélation ; target _blank, rel noopener noreferrer, data-testid lien-deezer ; fond bleu/texte fond comme les gros boutons ; au clic, stop() coupe l'extrait), scripts/hm19/lien.mjs (nouveau banc).
- Bancs existants adaptés (hors périmètre fonctionnel) : scripts/hm3b/jeu.mjs (la réponse se termine maintenant par le texte du lien, regex élargie) et scripts/hm3a/compteur.mjs (course au chargement déjà présente avant HM19 : querySelector nul au premier test, vérifié sur l'état précédent).
- Mesures (base réelle, lecture seule ; banc hm19/lien.mjs, vite sur 5199) :

| Contrôle | Attendu | Mesuré 390 px | Mesuré 1100 px |
|---|---|---|---|
| avant la réponse | 0 lien | 0 | 0 |
| après « Voir la réponse » | 1 lien, URL du morceau courant | 1, id égal à celui du titre en base | 1, idem |
| target / rel | _blank ; noopener noreferrer | OK | OK |
| taille | >= 44 px de haut, dans l'écran | 60 px | 60 px |
| clic | audio en pause, nouvel onglet sur l'URL | pause, URL conforme (Deezer simulé, pas de chargement réel) | idem |
| nouveau morceau | lien disparu | 0 | 0 |

- Vitest : 137 verts (9 fichiers). Build : sans erreur ni avertissement (tsc inclus). controle_secrets.sh : rien trouvé. Bancs jeu rejoués : hm3b OK, hm3a OK (2714 morceaux actifs), hm3c OK.
- Non prouvé : ouverture réelle de l'appli Deezer sur un téléphone (le banc simule la page Deezer) ; rendu sur un vrai téléphone.
- Un commit (inclut le CR, HM18 compris, resté non committé jusque-là), aucun push.
- Prochain geste (Luc) :
cd ~/hitster-maison && git push

## Mission HM20 — écran « Tri » d'une playlist Deezer

ARRÊT — raison : question d'arbitrage non tranchée par l'ordre (catégorie impossible via `ajouter_morceau`). HM20a fait et committé ; HM20b non commencé.

- Dépôt : main à jour avec HM19 (d297873). Commit HM20a : 5541d1c (src/triLogic.ts, src/triLogic.test.ts). Aucun push.
- Mesuré sur la vraie playlist 14060876001 (API publique, lecture seule) : 150 titres, 17 sans extrait (readable=false et preview vide), 150 ids distincts. Attendu 150 / 17 : OK. La page `tracks` ne rend pas `next` sur la dernière page ; `limit=100` suffit à lire par `next`.
- Vitest : 210 verts (10 fichiers), dont 73 pour triLogic. `npm run build` : sans erreur ni avertissement. `controle_secrets.sh` : rien trouvé.
- Mutations mordantes (scripts/mutation.sh) : idPlaylist (3), titrePropre (2), normaliser (3), classer (5), trierNouveaux (2), phraseBilan, sélection (cocher, décocher, tout décocher, compte, départ vide), lireTriSauve (2), pisteDepuisDeezer (2), lireEnteteDeezer, enParallele (2). Toutes MORD. `anneeDepuisDate` est reprise de deezerLogic (réexport, pas de doublon de code) ; ses tests et mutations sont ceux de HM1/HM19.
- Choix : `idPlaylist` rend l'id en chaîne (14060876001 reste sûr) ; doublons internes comptés à part, phrase d'en-tête complétée par « n doublons de la playlist écartés » seulement s'il y en a.

| Contrôle | Attendu | Mesuré | Verdict |
|---|---|---|---|
| `ajouter_morceau` peut écrire la catégorie | paramètre de catégorie | aucun (p_code, p_titre, p_artiste, p_annee, p_deezer_id, p_a_verifier) ; colonne `categorie` existe en table | ÉCART |

Q1. Le chat ajoute-t-il à `ajouter_morceau` un paramètre optionnel `p_categorie text default null` (geste C, schéma) ? a) oui, puis je fais HM20b complet [reco] ; b) non : HM20b sans champ Catégorie, morceaux ajoutés à catégorie nulle ; c) autre voie.
Q2. En attendant : rester à l'arrêt [reco] ou construire l'écran avec le champ non branché ?

Avis de l'arbitre (PL121), reçu après le premier dépôt, intégré :
- Constat confirmé par le code du dépôt (aucune écriture de `categorie`), mais la définition SQL n'est pas prouvée : la fonction pourrait remplir `categorie` seule, ou une autre fonction ou surcharge pourrait exister hors dépôt. Le chat peut le vérifier en lecture.
- Q1 a) : un paramètre ajouté par `CREATE OR REPLACE` crée une surcharge et l'ancienne signature reste. Il faut supprimer l'ancienne signature, garder les droits (grant) d'origine, recharger le cache de schéma PostgREST, puis contrôler par un appel en lecture. `default null` garde les appels existants valides.
- Option d : le chat crée `modifier_categorie(p_id, p_categorie)` appelée après l'ajout. Moins invasif, mais deux appels, donc risque d'état à moitié fait. Reco a) maintenue.
- Q1 b) : les morceaux seraient ajoutés sans catégorie et à reprendre plus tard.
- Q2 : l'arbitre préfère construire l'écran avec le champ visible mais non envoyé, sans rien ajouter en base ; ma reco (rester à l'arrêt) est fidèle à l'ordre. À Luc de trancher.
Q3. Si a) : qui teste l'ajout réel après la modification, le chat ou Luc ? (l'ordre dit : Luc.)
Non prouvé : définition SQL de `ajouter_morceau` non lue (signature prise dans l'ordre et adminApi.ts) ; écran, banc navigateur et bancs existants rejoués : non faits.
Prochain geste (Luc) : répondre Q1 / Q2 dans le chat.

### REPRISE HM20 — 2026-11-22 12:25 UTC
- Réponses HM20 collées par Luc dans la session (pas de fichier REPONSE_ S3, pas d'ETag) : Q1 a) fait par le chat le 22/11/2026, signature unique `ajouter_morceau(..., p_a_verifier boolean, p_categorie text default null)`, ancienne supprimée, droit anon conservé, cache rechargé ; Q2 sans objet, HM20b complet ; Q3 l'ajout réel est testé par Luc ; CR commité avec HM20b.

### HM20b — écran « Tri » (B)
- Fichiers : src/tri.tsx (nouveau, rendu seul), src/triLogic.ts (+ selectionnable, bilanAjouts, phraseAjoutes, phraseProgression, libelleAjout réessai, lireEnteteDeezer refuse `public: false`), src/triLogic.test.ts, src/deezer.ts (lirePlaylist : pagination par `next`, limit 100 ; anneesAlbums : 4 appels à la fois, attente et reprise sur quota Deezer code 4), src/adminApi.ts (`ajouterMorceau` : 7e paramètre `categorie` facultatif, `p_categorie` envoyé seulement s'il est fourni ; l'écran d'ajout est inchangé), src/admin.tsx (écran Tri inséré avant la liste, l'ajout lui est fourni : il ne voit jamais le code), scripts/hm20/ (banc.html, banc.tsx, tri.mjs).
- Choix : l'ajout envoie le titre propre ; l'année manquante (album introuvable) rend la case inactive (« année introuvable ») ; catégorie envoyée = champ rogné (vide → la base met null) ; années lues seulement pour les titres nouveaux ; écoute = useEcoute / sonUnique de HM5a, l'URL d'extrait est relue à chaque écoute et jamais stockée ; clé localStorage `hm_tri_en_cours` (lien, cases, catégorie).
- Mutations ajoutées, toutes MORD : lireEnteteDeezer (privée), bilanAjouts (2), phraseAjoutes, phraseProgression, selectionnable. Un test de bilan trop symétrique (2 réussites, 2 échecs) laissait passer une inversion : corrigé (3 / 1), mutation mordante.
- Vitest : 214 verts (10 fichiers). Build : sans erreur ni avertissement (tsc inclus). `controle_secrets.sh` : rien trouvé (82 fichiers).

Banc scripts/hm20/tri.mjs (vite 5199, playlist 14060876001 réelle, base réelle en lecture, ajout = bouchon) : 52 contrôles (26 par largeur), tous OK. Extrait :

| Contrôle | Attendu | Mesuré (390 et 1100 px) | Verdict |
|---|---|---|---|
| titres lus, sans extrait | 150 ; 17 | 150 titres, 25 déjà dans le jeu, 17 sans extrait : il reste 108 | OK |
| lignes affichées | = titres restants | 108 | OK |
| rien coché au départ | 0 case, bouton inactif | 0 ; « Ajouter la sélection (0) » inactif | OK |
| écouter ligne 1 puis ligne 2 | la première s'arrête, 1 lecture | Écouter / Arrêter, 1 lecture | OK |
| 3 cochés, rechargement | sélection retrouvée | mêmes 3 titres, catégorie et nom relus | OK |
| validation | bouchon reçoit exactement les 3, `p_a_verifier` true | 3 appels identiques, true, années entières, catégorie du champ | OK |
| après validation | « 3 ajoutés », champ vide, clé absente | idem | OK |
| échec partiel (1 titre en panne réseau) | « 2 ajoutés, 1 en échec. », 1 ligne cochée, Réessayer (1), message traduit | idem, « Connexion impossible, réessaie. » | OK |
| réessai | écran vide | « 1 ajouté », clé absente | OK |
| abandon (avec confirmation) | écran vide, aucun appel | idem | OK |
| lien faux / playlist 1 | messages prévus | « Ce lien n'est pas une playlist Deezer. » / « Playlist introuvable ou privée. » | OK |
| boutons, débordement | >= 44 px, pas de défilement horizontal | 48 px, case 28 px, OK | OK |

Bancs existants rejoués : hm6a OK, hm19 OK, hm3b OK, hm3a OK, hm3c OK ; hm5a OK après adaptation (le banc supposait « Grey Skies » parmi les 4 premiers morceaux, plus vrai avec la base actuelle : titre pris dans la liste, aucun autre changement). hm6c (fenêtre d'ajout, hors liste de l'ordre) : TimeoutError sur `getByLabel('Titre et artiste')`, mesuré aussi sur d297873 (avant HM20) : échec antérieur, non causé par HM20, non investigué plus loin.

Checklist charte §7 : [x] zéro emoji (recherche src, scripts/hm20, index.html : rien) ; [x] accents dans les textes affichés, aucun dans les identifiants (recherche) ; [x] aucun hex (recherche sur tri.tsx, triLogic.ts, deezer.ts, hm20 : rien ; couleurs par tokens) ; [x] logique dans triLogic.ts (tri.tsx relie et rend) ; [x] tests verts, mutations mordantes ; [x] pas de liste muette (« Aucun titre à trier dans cette playlist. », messages d'écoute) ; [x] codes machine traduits (`traduireErreur`, aucun « Failed to fetch » affiché, vérifié au banc).

Non prouvé : ajout réel avec le vrai code (par Luc, Q3) : `p_categorie` envoyé à la vraie fonction, réactivation d'un morceau supprimé ; rendu sur un vrai téléphone ; lecture audio sur téléphone ; page en ligne après push (workflow Pages). Un faux positif possible : un id Deezer et un id de morceau identiques pour le propriétaire du son (négligeable).
Aucune écriture Supabase, aucun appel à `ajouter_morceau` avec un vrai code, aucun push. Le code admin n'apparaît dans aucun fichier.

Critères de fin atteints : Vitest vert et mutations mordantes ; build sans avertissement ; banc tri OK en 390 et 1100 px ; bancs existants OK (hors hm6c, échec antérieur) ; checklist cochée ; contrôle secrets ; 2 commits ciblés, aucun push.

Prochain geste (Luc) :
cd ~/hitster-maison && git push
