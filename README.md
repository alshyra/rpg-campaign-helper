# RPG Player Helper

Une application web mobile-first pour gérer tes personnages de jeu de rôle — stats, inventaire, compétences et notes de campagne. Les données sont stockées sur ton serveur personnel (API Bun + volume Docker), derrière Authentik, avec un cache local pour le hors-ligne.

## Fonctionnalités

- **Persos** — gestion multi-personnages avec création guidée (tunnel d'onboarding)
- **Profil** — stats (DEX, FOR, CON, INT, SAG, CHA), radar visuel, état de santé (blessures légères / mineures / majeures / fatales)
- **Compétences** — tableau de compétences par catégorie avec valeurs
- **Inventaire** — liste d'objets avec quantité et détails
- **Notes** — journal de campagne en frise chronologique
- **Sauvegarde** — serveur auto-hébergé (un fichier JSON par utilisateur Authentik) + import / export JSON
- **PWA** — installable sur mobile comme une app native, cache local hors-ligne

## Stack technique

- [Vue 3](https://vuejs.org/) + Composition API
- [TypeScript](https://www.typescriptlang.org/)
- [Pinia](https://pinia.vuejs.org/) pour le state management
- [Vue Router](https://router.vuejs.org/)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [Vite](https://vitejs.dev/) + plugin PWA

## Lancer le projet

### Prérequis

- Node.js ≥ 18
- bun

### Installation

```bash
bun install
```

### Développement

```bash
bun run dev
```

L'application est accessible sur [http://localhost:5173](http://localhost:5173).

Le front seul ne suffit plus : les données passent par `/api/state`. En dev, lance aussi l'API :

```bash
DATA_DIR=./data bun run server/index.ts   # http://localhost:3000
```

Vite proxifie `/api` vers `http://localhost:3000` (voir `vite.config.ts`).

Whitelist: en dehors de Traefik/Authentik, l'API répond 401 (pas d'en-tête `X-authentik-username`).

### Build de production

```bash
bun run build
```

### Prévisualiser le build

```bash
bun run preview
```
