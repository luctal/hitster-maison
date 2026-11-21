# Hitster maison

Page de blind test : extrait Deezer de 30 s tiré au hasard, réponse (titre, artiste, année) à la fin ou à la demande, mode admin protégé par code.

## Tester sur PC
```
npm install
npm run dev
```
Ouvrir http://localhost:5173/hitster-maison/ (le chemin `/hitster-maison/` vient de la configuration pour GitHub Pages).

## Tester sur téléphone (même wifi)
```
npm run dev -- --host
```
Vite affiche une ligne `Network: http://<adresse>:5173/hitster-maison/` : l'ouvrir sur le téléphone. Si la page ne répond pas, vérifier que le pare-feu du poste laisse passer le port 5173. Si le poste est un serveur distant (et non le PC sur le même wifi), le téléphone ne peut pas l'atteindre : tester alors après la mise en ligne.

## Vérifications
```
npm test          # tests Vitest
npm run build     # tsc + build, sans erreur
./scripts/controle_secrets.sh   # avant chaque commit
```

## Contenu
- `src/*Logic.ts` : logique pure (tirage, tri, filtres, erreurs, Deezer), testée.
- `src/*.tsx` : rendu seul.
- `src/tokens.css` : seul fichier avec des couleurs hexadécimales (charte).
- `scripts/` : bancs (mesures Deezer, parcours du jeu, refus avec un faux code, mutations de contrôle).
- Le dépôt est public : seule la clé publique Supabase y figure ; le code admin n'y figure jamais.
