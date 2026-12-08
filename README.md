<p align="center">
  <img src="public/icon-192.png" alt="Logo L'Atelier de la Belote" width="96" height="96" style="border-radius: 20px;" />
</p>

# L'Atelier de la Belote (`Belote_Coach`)

![React 19](https://img.shields.io/badge/React-19-163F2C?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

**L'Atelier de la Belote** est une application web interactive conçue pour **apprendre la Belote classique en 1 heure** en partant de zéro, automatiser la lecture des cartes et des points, puis s'entraîner à une table complète avec un partenaire bot (**Camille**) face à deux adversaires (**Lucas** et **Chloé**).

---

## Aperçu des 3 espaces

### 1. Parcours Express en 1 heure (`Apprendre`)
Cinq modules progressifs et interactifs avec sauvegarde automatique de l'avancement dans le navigateur :
1. **La Table, les Équipes & les 32 Cartes** — placement croisé Nord/Sud contre Est/Ouest, paquet de 32 cartes et sens du jeu.
2. **La Bascule de l'Atout** — comprendre pourquoi le **Valet (20 pts)** et le **9 (14 pts)** deviennent les maîtres à l'atout, avec comparateur dynamique et duels.
3. **Prendre ou Passer en 2 Tours** — évaluer ses 5 cartes face à la retourne au 1er et au 2e tour avec mises en situation guidées.
4. **Poser une Carte** — maîtriser les obligations officielles (*fournir*, *monter à l'atout*, *couper*, *pisser / charger son partenaire*).
5. **Compter les 162 Points** — contrat à **82 points**, **Dix de Der (+10)**, **Belote-Rebelote (+20)**, *Dedans* et *Capot (252 pts)*.

### 2. Entraînement Mental (`Valeurs & Tri`)
Quatre ateliers réflexes avec suivi des meilleures séries et chronos :
- **Tri d'ordre de force** — classer les 8 cartes de la plus forte à la plus faible (à l'Atout ou Hors-Atout).
- **Valeur en points** — associer instantanément chaque carte à son score (`0, 2, 3, 4, 10, 11, 14, 20`), avec mode **Sprint 60 secondes**.
- **Duel de pli** — identifier d'un coup d'œil quelle carte remporte le pli selon la couleur demandée et l'atout.
- **Calcul mental d'un pli** — additionner rapidement les 4 cartes d'un pli pour suivre les points tombés en partie réelle.

### 3. Table d'Entraînement (`Jouer vs 3 Bots`)
Une table de Belote complète pensée pour progresser sans pression :
- **Coach Belote en Direct** : conseille à la prise comme à chaque pli en expliquant le *pourquoi* tactique (faire tomber les atouts, sauver un 10, charger le maître du partenaire, etc.).
- **3 niveaux d'assistance** :
  - *Débutant Guidé* — points et rang affichés sur les cartes, rappel des règles au survol et Coach actif.
  - *Intermédiaire* — table épurée avec conseil du Coach à la demande.
  - *Conditions Réelles* — immersion complète comme au café.
- **Outils pédagogiques** : bouton *Rejouer mon coup* (annulation), affichage optionnel du jeu des bots, vitesse réglable (*Fluide*, *Posé*, *Pas à pas*) et consultation du *Dernier pli ramassé*.
- **Aide-Mémoire permanent** accessible en un clic depuis la barre supérieure à tout moment.

---

## Mémo rapide — Force & Points des cartes

| Rang (du + fort au + faible) | À l'Atout | Points | Hors-Atout | Points |
| :--- | :---: | :---: | :---: | :---: |
| **1er** | **Valet** | **20** | **As** | **11** |
| **2e** | **9** | **14** | **10** | **10** |
| **3e** | As | 11 | Roi | 4 |
| **4e** | 10 | 10 | Dame | 3 |
| **5e** | Roi | 4 | Valet | 2 |
| **6e** | Dame | 3 | 9 | 0 |
| **7e** | 8 | 0 | 8 | 0 |
| **8e** | 7 | 0 | 7 | 0 |

> **Total d'une donne** : `152 points` de cartes + `10 points` du **Dix de Der** = **162 points** (hors annonce **Belote-Rebelote** `+20 pts`, Roi + Dame d'atout).

---

## Stack technique & Architecture

- **Frontend** : [React 19](https://react.dev/) + [TypeScript 5.8](https://www.typescriptlang.org/)
- **Build & Dev Server** : [Vite 6](https://vite.dev/)
- **Styles & Icônes** : [Tailwind CSS v4](https://tailwindcss.com/) + [Lucide React](https://lucide.dev/)
- **Stockage** : `localStorage` (aucun backend ni base de données requis — 100 % statique et utilisable sur ordinateur ou tablette)

```text
Belote_Coach/
├── index.html
├── package.json
├── vite.config.ts
└── src/
    ├── App.tsx                      # Navigation principale & persistance de progression
    ├── index.css                    # Thème feutrine / ivoire & styles Tailwind v4
    ├── engine/
    │   └── belote.ts                # Moteur de règles, IA des bots & analyse du Coach
    └── components/
        ├── AcademyView.tsx          # Parcours interactif en 5 modules (1h)
        ├── MentalDrillView.tsx      # 4 ateliers d'entraînement mental & chronos
        ├── GameTableView.tsx        # Table de jeu complète vs 3 bots + Coach en direct
        ├── CheatSheetModal.tsx      # Aide-mémoire rapide consultable à tout moment
        ├── PlayingCard.tsx          # Rendu visuel des cartes & badges pédagogiques
        └── SuitIcon.tsx             # Icônes vectorielles des 4 couleurs
```

---

## Installation & Démarrage

### Prérequis
- **Node.js** `>= 18` et **npm**

### Mode développement
```bash
git clone https://github.com/Zoliex/Belote_Coach.git
cd Belote_Coach
npm install
npm run dev
```
Ouvrez ensuite `http://localhost:5173`.

### Build de production
```bash
npm run build
npm run preview -- --host 0.0.0.0 --port 4173
```
Le dossier statique prêt à être hébergé est généré dans `dist/`.
