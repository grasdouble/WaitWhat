---
sourceId: deskdive
title: DeskDive
description: "Évaluer DeskDive comme système local de contrôle de bureau pour agents IA : architecture, sécurité, modèles, compatibilité et limites opérationnelles."
created: 2026-12-20T11:26:09Z
updated: 2026-12-20T11:37:21Z
primaryTheme: ai-tooling
secondaryThemes:
  - Developer tooling
  - Desktop automation
sourceFingerprint: 751ea7c6e684c518d31a599fe3c29a8695275a830778f00d6b1ff9e7466fdcc9
---

**Question :** DeskDive constitue-t-il une base fiable pour donner à un agent IA un accès supervisé au bureau, sur plusieurs systèmes d’exploitation ? **Décision à éclairer :** choisir entre l’évaluer comme outil de bureau pour coding agents, l’utiliser en mode autonome, ou ne pas lui confier de contrôle interactif. Cette étude porte sur le dépôt et la version annoncée `v0.4.1`, consultés le 20 décembre 2026 ; les résultats et limites de compatibilité décrits par le projet ne sont pas une validation indépendante.

## En bref

DeskDive est une application Rust qui capture l’écran, injecte des entrées souris/clavier et expose ces capacités par une interface terminal, un CLI, MCP et des uplinks ACP locaux. Son architecture `v0.4` place un daemon local entre les clients et les backends de bureau. Un routage à cinq rôles sépare la planification (`Brain`), la décision (`Decide`), le positionnement (`Motor`), la vérification (`Verify`) et la parole (`Speech`). Le projet revendique Linux X11/Wayland, macOS et Windows, avec un binaire d’environ 10 à 14 MiB selon la plateforme [README][readme] [Architecture][architecture].

Le point différenciant n’est pas seulement la compatibilité des modèles : le logiciel revendique un contrôle local unique, une reprise immédiate par l’utilisateur, un arrêt d’urgence et une confirmation destructive impossible à approuver par MCP ou par une réponse de modèle. Ce sont des garanties d’architecture importantes, mais elles ne suppriment pas les risques d’un agent qui voit et manipule une session réelle. Les permissions natives, les limites des compositeurs et le périmètre des tests restent déterminants [Security][security] [Benchmarks][benchmarks].

**Avis provisoire :** candidat à un essai technique isolé pour un utilisateur développeur qui souhaite tester le contrôle de bureau avec différents fournisseurs de modèles. Ne pas l’introduire directement dans une session de travail sensible : la couverture n’est pas uniforme, les modèles distants reçoivent des captures ou de l’audio si configurés ainsi, et une erreur de perception peut encore conduire à une action incorrecte. Un essai en `dry_run`, puis avec confirmation locale systématique, est le plus petit chemin prudent.

## Architecture et flux de contrôle

Le daemon résident détient la revendication exclusive du bureau (`DesktopClaim`) et reçoit les requêtes des interfaces via IPC local. La couche de contrôle applique les règles de prise de contrôle, de pause et de confirmation. Le routeur construit un plan pour les rôles configurés, puis les backends natifs assurent capture et saisie. Dans le schéma ci-dessous, les quatre couches et responsabilités sont documentées dans le guide d’architecture ; la séquence de décision précise le chemin conceptuel, pas une trace de requête mesurée [Architecture][architecture].

```mermaid
flowchart LR
    Client["CLI / TUI / MCP / ACP"] --> IPC["IPC local"]
    IPC --> Daemon["Daemon unique et DesktopClaim"]
    Daemon --> Gate["Contrôle : authority, pause, Confirm"]
    Gate --> Router["RoutePlan : Speech / Brain / Decide / Motor / Verify"]
    Router --> Provider["Fournisseur local ou distant"]
    Gate --> Backend["Backend natif : capture et entrées"]
    Backend --> Desktop["Bureau de l’utilisateur"]
    Desktop --> Backend
    Backend --> Gate
    Gate --> Client
```

*Flux documenté : les surfaces utilisateur utilisent le daemon et la logique de sécurité commune, puis les backends spécifiques à la plateforme.*

Le découpage est pertinent pour une application multiplateforme : les interfaces ne sont pas censées réimplémenter les décisions de sécurité et les capacités backend sont explicites. Le coût est une surface de maintenance étendue : IPC, daemon, providers HTTP/WebSocket, overlays, intégrations hôtes et quatre familles de backends. Le fait que les couches soient séparées ne prouve pas à lui seul l’absence de contournement ni l’équivalence fonctionnelle sur toutes les plateformes [Architecture][architecture].

## Contrôle et sécurité

DeskDive documente les mécanismes suivants :

- Une entrée physique (déplacement au-delà du seuil ou touche) met en pause la session et libère les entrées synthétiques maintenues ; `Escape` deux fois ou le bouton `Stop` termine la session.
- Les actions jugées risquées passent par un état de revue et exigent un clic local sur la carte `Confirm`. Un client MCP ou une réponse de modèle ne peut pas valider la confirmation. Si la plateforme ne peut pas vérifier l’origine physique de l’entrée, la confirmation échoue en mode fermé ou retourne `Unavailable`.
- `confirm_all` demande une confirmation pour chaque action ; `dry_run` rapporte les actions sans toucher au bureau ; `standard` autorise les actions routinières et conserve le verrou de confirmation pour les actions risquées.
- Les clés API doivent provenir de l’environnement ou du stockage local à permissions restreintes, pas du fichier TOML. Le projet indique les expurger des diagnostics et journaux. Les connexions modèle et les points de terminaison configurés restent une frontière de confiance [Configuration][configuration] [Security][security].

Ces garde-fous réduisent les risques d’exécution incontrôlée et de confirmation distante, mais ne garantissent pas la justesse de la classification du risque, de la perception visuelle ou du clic demandé. Le contrôle utilisateur sur le périphérique physique et la confirmation locale sont donc des contrôles essentiels, pas une preuve que toute action dangereuse sera toujours détectée. Pour un premier essai, isoler une session de bureau dédiée, utiliser des données non sensibles, activer `confirm_all` et valider l’arrêt ainsi que la reprise physique avant tout scénario avec conséquences.

## Modèles, données et intégration

`deskdive.toml` v1 sépare les providers des cinq rôles. `Brain` est requis pour l’exécution autonome `deskdive run`; les rôles `Decide`, `Motor` et `Verify` possèdent des options intégrées déterministes ou sans GPU. Le projet permet aussi les providers externes et locaux, mais certains types génériques exigent maintenant l’identifiant de modèle explicite. Les secrets sont stockés hors TOML [Configuration][configuration].

L’intégration coding-agent passe par six outils MCP annoncés, dont `desktop_observe`, `desktop_act` et `session_stop`. Des uplinks ACP locaux existent pour plusieurs agents. Cette dualité est utile pour comparer une session contrôlée par l’application et un hôte d’agent existant, mais elle signifie qu’il faut examiner les droits et la configuration propres à chaque hôte au lieu de traiter « MCP » comme une frontière de sécurité complète [README][readme] [Architecture][architecture].

Le tableau de flux de données du README distingue les modes : certains contrôles diagnostics sont locaux, les modèles locaux peuvent rester sur localhost ou le LAN, tandis que les providers distants reçoivent les captures et textes nécessaires au tour; les modèles temps réel peuvent recevoir audio et images périodiques. Cela dépend donc du routage et des providers activés. Vérifier les destinations configurées et les politiques de conservation du fournisseur avant d’utiliser un compte ou un écran confidentiel [README][readme] [Configuration][configuration].

## Compatibilité et performances annoncées

Le dépôt annonce des builds pour Linux, macOS et Windows. Sa documentation de benchmarks présente des mesures réelles associées aux environnements et versions testés, et indique explicitement les chemins non validés. Exemples publiés pour `v0.4.1` : capture X11 1080p à `5,74 ms` médiane sur 20 échantillons ; capture KWin Wayland à `21,24 ms` sur six ; macOS M4 avec latence de takeover `5,57–10,63 ms` selon le scénario. Ces mesures ont des protocoles et machines distincts : elles ne sont pas comparables comme un classement global, et les chiffres du dépôt ne sont pas reproduits ici [Benchmarks][benchmarks].

Les limites documentées comprennent notamment : confirmation locale indisponible sur certains chemins Wayland sans preuve d’origine matérielle, absence de HUD `wlr-layer-shell` sous GNOME, Hyprland non vérifié dans l’environnement de test cité, vérification multi-écran mixed-DPI simultanée encore en attente sous Windows, et mesures physiques USB HID absentes sur macOS/Windows. Les permissions Screen Recording et Accessibility sont nécessaires sur macOS. Les bins Windows ne sont pas encore Authenticode-signés selon le README consulté ; vérifier les sommes de contrôle publiées et considérer le risque de provenance avant exécution [README][readme] [Benchmarks][benchmarks] [macOS][macos] [Wayland][wayland] [Security][security].

## DeskDive ou OpenAI Skydive ?

Les deux produits permettent à un modèle de voir et manipuler des applications graphiques, mais ils ne jouent pas le même rôle. DeskDive est un outil installable, extensible et agnostique du fournisseur de modèle; OpenAI Skydive est une expérience intégrée au client ChatGPT desktop, alimentée par les modèles OpenAI et distribuée selon les offres ChatGPT. Le choix dépend davantage du besoin de contrôle, de plateforme et d’intégration que d’une comparaison de vitesse : les sources consultées ne donnent pas de benchmark commun [README][readme] [Skydive Help][skydive-help].

| Dimension | DeskDive (`v0.4.1` annoncé) | OpenAI Skydive (documentation consultée le 20 décembre 2026) |
| --- | --- | --- |
| Produit et intégration | Application Rust installée localement; CLI, TUI, daemon, MCP et uplinks ACP. Peut se connecter à des coding agents existants. | Fonction intégrée à l’application ChatGPT desktop; interface de chat/voix, instructions personnalisées et contrôle visuel en direct. Pas documenté comme serveur MCP ou outil multi-hôte. |
| Plateformes | Linux (X11 et Wayland), macOS et Windows; capacités inégales selon compositor et configuration. | macOS 26+ et Windows via l’application ChatGPT; pas de Linux mentionné par la documentation d’utilisation. |
| Modèles | Routage à cinq rôles et fournisseurs configurables, y compris locaux et tiers; options intégrées pour certains rôles. | Expérience OpenAI intégrée, associée à GPT-6.1 Terra dans l’appendice de sécurité; la page d’aide ne documente pas de choix de fournisseurs tiers pour Skydive [Skydive Safety][skydive-safety]. |
| Garde-fous et reprise | `dry_run`, `confirm_all`, gate local `Confirm` pour actions risquées, takeover physique documenté comme pause immédiate et libération des entrées maintenues; les confirmations fiables sont indisponibles sur certains chemins Wayland. | `Stop` termine une tâche; sur Mac, double `Esc` en moins d’une seconde. La documentation précise qu’un mouvement de souris ou une frappe peut mettre Skydive en pause, mais que certaines actions peuvent continuer et que Skydive peut reprendre le contrôle du pointeur après l’arrêt du mouvement. |
| Données | Possibilité de rester local avec des modèles locaux; avec un provider distant, captures, texte ou audio sont envoyés à l’endpoint configuré. | OpenAI indique ne pas conserver les données vidéo ou audio de l’application Skydive et ne pas entraîner ses modèles sur ces données. Si l’application ouvre un chat ChatGPT ou Codex, ce chat relève des réglages de données ordinaires du produit. |
| Coût et licence | Code sous `MIT OR Apache-2.0`; exécution locale sans coût API possible, ou coût du provider/clé choisi. | Fonction liée à des offres et quotas ChatGPT éligibles; l’usage est partagé avec ChatGPT Work et Codex dans les offres décrites, avec crédits possibles au-delà du quota. Pas de licence logicielle ouverte annoncée dans la documentation produit. |
| État des preuves | Le dépôt publie des mesures par plateforme, mais elles ne sont pas des mesures indépendantes. | La page d’aide décrit le fonctionnement et la disponibilité; aucune mesure de latence comparable n’y est publiée. |

La comparaison de sécurité doit rester nuancée : les mécanismes de confirmation explicite de DeskDive sont plus détaillés dans ses docs, mais cette documentation n’établit pas à elle seule une supériorité vérifiée. Le point d’attention concret est la reprise de contrôle décrite pour Skydive : d’après son guide utilisateur, l’entrée physique ne garantit pas toujours l’arrêt de toutes les actions en cours. Tester `Stop` et le comportement de takeover sur une tâche non sensible avant de s’y fier. À l’inverse, DeskDive demande davantage de configuration et expose des différences de support entre OS et compositeurs [Security][security] [Benchmarks][benchmarks] [Skydive Help][skydive-help].

**Choix pratique :** privilégier Skydive pour l’essai le plus direct si l’utilisateur est déjà dans ChatGPT, accepte les modèles et quotas OpenAI, et travaille sur macOS/Windows. Privilégier DeskDive si Linux est requis, si le routage vers différents providers ou des modèles locaux est important, ou si MCP/ACP et des commandes scriptables sont nécessaires. Pour les deux, éviter les écrans sensibles jusqu’à validation de l’arrêt, du takeover et du traitement des données. Les offres, régions et quotas Skydive évoluent; vérifier la page d’aide actuelle plutôt que figer une grille tarifaire dans cette étude.

## Usages adaptés et compromis

| Usage | Intérêt | Limite ou condition |
| --- | --- | --- |
| Expérimenter le contrôle de bureau avec un coding agent | Intégrations MCP/ACP, CLI/TUI et backend natif; choix de providers | Tester d’abord sur un bureau isolé, sans données sensibles |
| Automatiser un flux graphique répétitif | Capture et entrées unifiées; rôles dissociables | Dépend de la stabilité de l’interface et de la qualité vision/action du modèle |
| Utiliser un modèle local | Possibilité de garder le trafic hors du fournisseur cloud selon le routage | Le local ne garantit pas la sécurité du modèle ni celle du système; ressources et qualité varient |
| Contrôler une machine multi-OS | API commune derrière des drivers natifs | Capacités et validations divergent selon OS, compositor, DPI et matériel |
| Opérer sans intervention | Arrêt, takeover et cartes locales sont des contrôles utiles | Pas adapté à l’autonomie sans surveillance pour une session sensible sur la seule base des garanties déclarées |

## Essai recommandé

1. Installer un binaire depuis les releases officielles et vérifier `SHA256SUMS`; documenter OS, version, compositor et permissions accordées.
2. Exécuter `deskdive doctor --json` et `deskdive self-check`, puis inspecter `deskdive config show --json` sans afficher de secrets.
3. Commencer en `dry_run`; tester ensuite `confirm_all` sur une session dédiée avec une tâche sans conséquence. Vérifier le refus d’une action à confirmer, le délai d’expiration, `Stop`, le double `Escape` et la reprise immédiate au mouvement/touche physiques.
4. Comparer un provider local et un provider distant, si les deux sont envisagés. Confirmer quelles données quittent la machine et ne pas inclure de documents ou d’identifiants réels.
5. Répéter uniquement sur les environnements cibles et noter les cas de capture, focus, multi-écran, DPI, overlay et provenance d’entrée non pris en charge.

Adopter pour un scénario donné uniquement si le parcours complet est fiable sur le couple OS/compositor visé, si l’utilisateur peut reprendre la main de manière prévisible, et si la politique de données du modèle est acceptable. Réviser l’avis si des essais reproductibles montrent des contournements du verrou, des transitions de pause/arrêt ratées, ou une couverture de plateforme plus large que celle documentée.

## Sources

Sources du projet consultées le 20 décembre 2026. La documentation technique consultée est celle de `main` au moment de la consultation ; le README annonçait `v0.4.1`.

- [DeskDive — README et fonctionnalités](https://github.com/lymvista/DeskDive)
- [Architecture and Extension Guide](https://github.com/lymvista/DeskDive/blob/main/docs/architecture.md)
- [Configuration Guide](https://github.com/lymvista/DeskDive/blob/main/docs/configuration.md)
- [Benchmarks and Verified Platform Boundaries](https://github.com/lymvista/DeskDive/blob/main/docs/benchmarks.md)
- [Security Policy](https://github.com/lymvista/DeskDive/blob/main/SECURITY.md)
- [macOS platform notes](https://github.com/lymvista/DeskDive/blob/main/docs/macos.md)
- [Wayland and X11 notes](https://github.com/lymvista/DeskDive/blob/main/docs/wayland.md)
- [Using Skydive on Mac and Windows — OpenAI Help Center](https://help.openai.com/en/articles/20001745-using-skydive-on-mac-and-windows)
- [Skydive — OpenAI Deployment Safety Hub](https://deploymentsafety.openai.com/gpt-6-1-terra/skydive)

[readme]: https://github.com/lymvista/DeskDive
[architecture]: https://github.com/lymvista/DeskDive/blob/main/docs/architecture.md
[configuration]: https://github.com/lymvista/DeskDive/blob/main/docs/configuration.md
[benchmarks]: https://github.com/lymvista/DeskDive/blob/main/docs/benchmarks.md
[security]: https://github.com/lymvista/DeskDive/blob/main/SECURITY.md
[macos]: https://github.com/lymvista/DeskDive/blob/main/docs/macos.md
[wayland]: https://github.com/lymvista/DeskDive/blob/main/docs/wayland.md
[skydive-help]: https://help.openai.com/en/articles/20001745-using-skydive-on-mac-and-windows
[skydive-safety]: https://deploymentsafety.openai.com/gpt-6-1-terra/skydive
