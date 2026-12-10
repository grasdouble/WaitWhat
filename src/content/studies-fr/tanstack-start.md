---
sourceId: tanstack-start
title: TanStack Start
description: Évaluation du framework full-stack React et Solid, de ses frontières client-serveur et des conditions d’adoption.
created: 2026-11-28T11:30:15Z
updated: 2026-12-04T03:39:15Z
primaryTheme: web-frameworks
secondaryThemes:
  - React
  - Solid
  - Rendu côté serveur
sourceFingerprint: 65ddb0a731496b41dfd9309274943a27948a85b743326f40d9c09d631cbf52c9
---

**Question : quand ajouter TanStack Start plutôt que garder une SPA avec TanStack Router et une API séparée ?** Start mérite un essai pour une application React interactive qui a aussi besoin de HTML rendu côté serveur et d’opérations serveur propres à l’interface. Pour un site statique ou une SPA déjà bien servie par son API, ne pas introduire ce runtime sans besoin concret.

[TanStack a annoncé Start 1.0 stable le 13 octobre 2026](https://tanstack.com/blog/tanstack-start-1-0). Les guides le documentent pour [React](https://tanstack.com/start/latest/docs/framework/react/overview) et [Solid](https://tanstack.com/start/latest/docs/framework/solid/overview). L’étude se concentre sur React et les fonctionnalités stables ; les React Server Components restent expérimentaux selon la documentation. Analyse documentaire uniquement : aucun déploiement ni benchmark réalisé.

## Ce que Start ajoute à TanStack Router

- **Routage et URL typés.** TanStack Router fournit les routes imbriquées, les paramètres, la validation des filtres d’URL et les loaders. Start conserve cette couche et ajoute le serveur ainsi que les builds client et serveur avec Vite ou Rsbuild. Le routage typé seul ne justifie donc pas Start.
- **Rendu à la carte.** Le [SSR sélectif](https://tanstack.com/start/latest/docs/framework/react/guide/selective-ssr) permet, à la requête initiale, de rendre une route sur le serveur (défaut), de n’y charger que ses données (`ssr: 'data-only'`) ou de traiter cette route dans le navigateur (`ssr: false`). Le [prérendu statique](https://tanstack.com/start/latest/docs/framework/react/guide/static-prerendering) produit du HTML au build ; il ne fournit pas de serveur pour exécuter une mutation après publication.
- **Frontière serveur explicite.** Un [loader est isomorphe](https://tanstack.com/start/latest/docs/framework/react/guide/execution-model) : il peut tourner côté serveur au chargement initial et côté navigateur à la navigation. Une [fonction `createServerFn`](https://tanstack.com/start/latest/docs/framework/react/guide/server-functions) s’exécute exclusivement côté serveur et reste appelable depuis l’application. Une route serveur est préférable pour une API consommée hors de l’application. Le typage ne remplace ni la validation des entrées ni le contrôle d’accès sur l’opération serveur.
- **Cache au choix.** [TanStack Query](https://tanstack.com/start/latest/docs/framework/react/guide/tanstack-query) est facultatif. Il devient utile si plusieurs routes partagent des données ou si une mutation doit invalider leur cache. En SSR, suivre le modèle d’un `QueryClient` par requête : une instance globale peut mélanger les données de sessions. Ne pas ajouter de cache externe si les loaders suffisent.

## Choix face aux alternatives

| Option | À privilégier quand… | Compromis |
|---|---|---|
| TanStack Router seul | Une SPA consomme déjà une API et le rendu initial côté serveur n’est pas requis. | Pas de runtime Start à opérer ; l’API reste un composant séparé. |
| TanStack Start | Des routes typées, du SSR et des opérations serveur propres à l’interface doivent cohabiter. | Les frontières d’exécution, l’hydratation et le déploiement font partie du coût de maintenance. |
| [React Router, mode Framework](https://reactrouter.com/start/modes) | L’équipe utilise déjà React Router et souhaite ses modules de route typés, ses loaders et ses actions. | Couvre également SPA, SSR et statique ; comparer les conventions d’une route réelle plutôt qu’une liste de fonctionnalités. |
| [Next.js App Router](https://nextjs.org/docs/app/getting-started/server-and-client-components) | Le projet veut les React Server Components comme modèle par défaut pour ses pages et layouts. | Le modèle commence côté serveur ; dans Start, les composants classiques restent le choix par défaut même avec SSR. |

## Risques et premier essai

Le [guide d’hébergement](https://tanstack.com/start/latest/docs/framework/react/guide/hosting) documente notamment Node.js/Docker et Cloudflare Workers. Ce sont des cibles distinctes : valider le build de production, les dépendances et les en-têtes de cache sur l’hébergeur réellement prévu avant de conclure à la portabilité. Traiter les fonctions serveur comme des points d’entrée HTTP : contrôler la session et les droits dans le handler ou un middleware serveur, et conserver la protection CSRF documentée si l’on personnalise `src/start.ts`.

**Expérience proposée :** une liste avec filtres d’URL typés, une fiche publique rendue côté serveur et un favori privé modifiable via `createServerFn`. Utiliser React, Vite et l’hébergeur cible, sans React Server Components. Vérifier que le contenu public est présent dans le HTML initial, que le filtre survit à un lien direct et à une navigation, qu’une mutation non authentifiée est refusée et qu’un favori ne fuit pas entre deux sessions. Comparer la même tranche à la solution de référence (SPA + API ou framework déjà en place). Retenir Start seulement si le SSR ou la couche serveur intégrée apporte un gain observable sans complexifier le déploiement.

## Sources

- [Annonce de TanStack Start 1.0](https://tanstack.com/blog/tanstack-start-1-0)
- Documentation TanStack Start : [React](https://tanstack.com/start/latest/docs/framework/react/overview) et [Solid](https://tanstack.com/start/latest/docs/framework/solid/overview).
- Rendu : [SSR sélectif](https://tanstack.com/start/latest/docs/framework/react/guide/selective-ssr) et [prérendu statique](https://tanstack.com/start/latest/docs/framework/react/guide/static-prerendering).
- Frontières client-serveur : [modèle d’exécution](https://tanstack.com/start/latest/docs/framework/react/guide/execution-model) et [fonctions serveur](https://tanstack.com/start/latest/docs/framework/react/guide/server-functions).
- [Intégration de TanStack Query](https://tanstack.com/start/latest/docs/framework/react/guide/tanstack-query)
- [Guide d’hébergement](https://tanstack.com/start/latest/docs/framework/react/guide/hosting)
- Alternatives : [React Router en mode Framework](https://reactrouter.com/start/modes) et [composants serveur et client de Next.js App Router](https://nextjs.org/docs/app/getting-started/server-and-client-components).

