---
sourceId: omlx
title: oMLX
description: "Évaluer oMLX comme serveur LLM local sur Apple Silicon pour les agents de code : cache KV sur SSD, API, sécurité, stabilité et alternatives."
created: 2026-12-27T02:52:03Z
updated: 2026-12-27T03:01:50Z
primaryTheme: local-inference
secondaryThemes:
  - Apple Silicon
  - Agents de code
sourceFingerprint: 159b6ad8e14a11d456d23905348ff697a5ade07268d42720c09eee6dd78273a1
---

**Question.** Qu’est-ce qu’oMLX, comment fonctionne-t-il, et est-ce un bon choix de serveur LLM local sur Apple Silicon, en particulier pour des agents de code comme Claude Code, Codex ou OpenCode ? L’étude doit aider à choisir entre l’adopter, l’essayer ou lui préférer une alternative.

**Recommandation : l’essayer sur une version figée, sans en faire le serveur par défaut.** Son cache de préfixes persistant répond au vrai coût d’un agent local, qui renvoie à chaque tour un long historique. Trois raisons retiennent l’adoption :

- Le projet sort des versions très vite, et des régressions récentes touchent les appels d’outils, la qualité des réponses et la stabilité de macOS.
- Cinq avis de sécurité ont été publiés le 18 décembre 2026, dont quatre de sévérité haute ; tous sont corrigés au plus tard dans `0.8.6`, donc dans `0.8.9`. La surface d’attaque qu’ils révèlent reste un motif de prudence : les *chat templates* des modèles et l’administration locale ont pu être exploités par un modèle ou une page web.
- Son avantage s’est réduit : Ollama documente désormais lui aussi un cache MLX qui survit au redémarrage [20].

Pour un besoin immédiat de stabilité, commencer par Ollama ou LM Studio.

**Portée.** L’étude porte sur oMLX `v0.8.9` (commit `7053ba8`, 23 décembre 2026), consulté le 27 décembre 2026. oMLX n’a été ni installé ni exécuté. Les constats sont signalés ainsi :

- **[Code]** : lu dans le code source de `v0.8.9` ;
- **[Doc]** : annoncé par le projet ou l’éditeur, non vérifié ;
- **[Tiers]** : mesure ou rapport d’un utilisateur, non reproduit ;
- **[Hypothèse]** : déduction à confirmer.

## Ce qu’est oMLX

oMLX est un serveur d’inférence pour Mac Apple Silicon, sous licence Apache 2.0, écrit en Python au-dessus de MLX, `mlx-lm` et `mlx-vlm`. Il est parti de `vllm-mlx` v0.1.0. Il ajoute le service de plusieurs modèles, un cache KV à deux niveaux, une interface d’administration web et une application de barre de menus en Swift [1].

Le cache KV conserve l’état d’attention déjà calculé pour les tokens d’entrée. Le *prefill* est ce calcul sur le prompt ; le *decode* est la production de la réponse. Réutiliser le cache raccourcit le *prefill*, pas le *decode*.

```mermaid
flowchart TB
    Client["Agent de code"] -->|"API OpenAI ou Anthropic"| Server["Serveur FastAPI"]
    Server --> Pool["EnginePool : modèles chargés, LRU, TTL, pinning"]
    Pool --> Sched["Scheduler : file FCFS, continuous batching"]
    Sched --> Batch["BatchGenerator de mlx-lm"]
    Batch --> GPU["GPU via MLX / Metal"]
    Sched <--> Prefix["Cache de préfixes par blocs"]
    Prefix <--> Hot["Hot tier : RAM, désactivé par défaut"]
    Prefix <--> Cold["Cold tier : SSD, ~/.omlx/cache"]
    Hot -->|"éviction ou arrêt"| Cold
    Guard["ProcessMemoryEnforcer"] -.->|"suspend, évince, interrompt"| Sched
    Guard -.-> Pool
```

*Composants d’oMLX pour un LLM servi par le moteur natif, d’après le README et le code de `v0.8.9` [1], [3], [4], [5], [6].*

### Ordonnancement et modèles multiples

- Le `Scheduler` traite les requêtes dans l’ordre d’arrivée et les regroupe avec le `BatchGenerator` de `mlx-lm`. La limite par défaut est de 8 requêtes simultanées [3], [5]. **[Code]**
- Quand la mémoire manque, l’`EnginePool` décharge le modèle le moins récemment utilisé. Il ignore les modèles épinglés (*pinning*) et ceux qui ont une requête active [4]. **[Code]**
- Le *memory guard* agit en deux paliers. Au premier, il suspend les admissions et évince des modèles inactifs. Au second, il peut interrompre les requêtes d’un modèle non épinglé. Un modèle épinglé n’est interrompu qu’en urgence [6]. **[Code]**

## Le cache KV, point central pour un agent

### Règles de réutilisation

```mermaid
sequenceDiagram
    participant A as Agent
    participant S as Scheduler
    participant C as Cache RAM / SSD
    participant G as GPU
    A->>S: Historique complet + nouveau message
    S->>C: Recherche par hachage chaîné des blocs
    C-->>S: Plus long préfixe contigu trouvé
    S->>G: Prefill du suffixe absent seulement
    G-->>A: Réponse en streaming
    S->>C: Enregistrement des nouveaux blocs
```

*Parcours d’une requête avec réutilisation du préfixe, reconstitué depuis le code ; comportement non observé à l’exécution [5], [7], [8].*

**[Code]** Le mécanisme lu dans `v0.8.9` est le suivant [3], [5], [7], [8] :

- **Unité.** Un bloc fait 256 tokens par défaut, et au moins 2 048 pour les architectures hybrides à état récurrent. Une modification fait donc perdre plus de travail sur ces modèles.
- **Clé.** Le hachage SHA-256 d’un bloc dépend du modèle, du bloc précédent et de ses tokens. Un changement en début de prompt invalide tout ce qui suit.
- **Contenu persisté.** Chaque bloc est un fichier `safetensors` avec les tenseurs KV et des métadonnées. Il est relu après un redémarrage.
- **Invalidation.** La signature inclut le format, la structure du cache et une révision numérique par modèle. Une mise à jour d’oMLX peut donc rendre d’anciens blocs inutilisables.
- **Éviction.** Le SSD suit une LRU commune aux modèles et retire les chaînes par la fin, ce qui préserve les débuts de prompt.

### Les valeurs par défaut diffèrent du README

| Sujet | README | Code de `v0.8.9` |
| --- | --- | --- |
| *Hot tier* en RAM | Les blocs fréquents restent en mémoire [1] | Taille par défaut `0`, donc désactivé [3] |
| *Cold tier* sur SSD | Présenté avec une option pour l’activer [1] | Actif par défaut dans `~/.omlx/cache` [3] |
| Limite du SSD | `auto` : moitié de l’espace libre et du cache existant [1] | Identique. L’aide de la CLI annonce encore 100 GB [3], [9] |
| `--hot-cache-max-size 20%` | Donné en exemple [1] | Le lecteur de tailles n’accepte pas `%` [10] ; un testeur a obtenu l’erreur sur `0.8.5` [28] |
| Mémoire laissée au système | RAM moins 8 GB [1] | Palier `balanced` : 8 % de la RAM, entre 3 et 8 GiB [6] |

### Usure et occupation du SSD

Sans *hot tier*, chaque nouveau bloc part vers le SSD, avec un `fsync` par fichier [8]. **[Code]** Avec un *hot tier*, l’écriture est différée jusqu’à l’éviction ou l’arrêt, sauf en mode *write-through* [8].

Le volume n’est pas négligeable : un testeur a relevé 11 GB après deux passages de 34 requêtes sur de petits modèles [29]. **[Tiers]** Aucune mesure d’usure du SSD n’a été trouvée.

La limite n’est pas toujours respectée. Un utilisateur de `0.8.0` a mesuré 88 GiB pour une limite de 67 GiB avec plusieurs modèles. Le ticket reste ouvert [15]. **[Tiers]** Fixer une limite basse et contrôler le dossier avec `du`.

## API et intégrations

- **Endpoints.** Les routes OpenAI Chat Completions, Completions, Responses et Embeddings existent, ainsi qu’Anthropic Messages avec comptage de tokens. S’y ajoutent le *rerank* et l’audio [2]. **[Code]**
- **Modèles.** LLM, VLM, OCR, *embeddings*, *rerankers* et modèles de décision, au format MLX. Les fichiers GGUF passent par un moteur externe, Splash [1]. **[Doc]**
- **Agents.** `omlx launch` configure notamment Claude Code, Codex, OpenCode, Copilot CLI et Pi [1]. Pour Claude Code, le lanceur fixe l’URL, le jeton et les modèles, allonge le délai d’attente et coupe le trafic non essentiel vers Anthropic [11]. **[Code]**
- **MCP.** Le support est optionnel et demande un paquet supplémentaire [1]. **[Doc]**

Deux limites concernent directement les agents :

- **`tool_choice` incomplet.** Sur Chat Completions, un ticket ouvert signale que `required` et le choix d’une fonction nommée sont traités comme `auto` [16]. Le code du moteur natif ne teste explicitement que `none` [2]. Un client qui exige un appel d’outil peut donc recevoir du texte.
- **Tours longs avec Qwen4.** Des utilisateurs de `0.8.5` et `0.8.6rc1` décrivent un raisonnement dupliqué et un appel d’outil perdu sur `/v1/messages`, ce qui termine la session Claude Code sans faire le travail. Le ticket est ouvert [17]. **[Tiers]**

### Calcul réparti : expérimental

oMLX peut répartir un modèle entre plusieurs Mac. Un second Mac, ou un PC avec GPU NVIDIA, peut aussi accélérer le *prefill* seul. Les trois documentations portent la mention *experimental* [12], [13], [14]. L’assistant CUDA n’a été testé par le projet que sur Linux avec deux RTX A6000, selon son README [14]. Ces fonctions n’entrent pas dans la recommandation.

## Installation

Prérequis : Apple Silicon, macOS 15 ou plus récent, et Python 3.11 à 3.13 hors application [1].

| Voie | Avantage | Piège |
| --- | --- | --- |
| Application DMG | Kernels Metal précompilés, sans Xcode [1] | Télécharge les mises à jour en arrière-plan par défaut [18] |
| Homebrew | Service géré par `brew services` [1] | Sans `--with-custom-kernel`, pas de kernels natifs ; avec, Xcode complet requis [1] |
| Sources | Contrôle du commit | Xcode complet et toolchain Metal pour les kernels ; quatre dépendances épinglées sur des commits Git [1], [19] |

Sans kernels, certains modèles basculent sans erreur vers un chemin lent. Pour GLM-5.2 sur M3 Ultra, le projet annonce environ 29 tok/s en *prefill* au lieu de 845 [1]. **[Doc]** Le DMG est donc la voie la plus simple pour un essai.

## Sécurité et confidentialité

**Exposition réseau. [Code]** L’adresse par défaut est `127.0.0.1:8000`, sans clé d’API. oMLX documente un refus de démarrer sur une autre adresse sans clé principale [1]. En boucle locale sans clé, les requêtes d’inférence sont acceptées sans authentification [2].

**CORS. [Code]** L’origine par défaut reste `*` [3]. La configuration de la première clé vérifie maintenant l’origine [21]. Les requêtes d’inférence sans clé, elles, ne la vérifient pas [2]. **[Hypothèse]** Une page web ouverte sur le Mac pourrait donc utiliser l’inférence locale ; ce scénario n’a pas été testé. Définir une clé même en local.

**Avis publiés.** Les cinq avis sont corrigés dans la version étudiée [22] :

| Avis | Sévérité | Corrigé dans |
| --- | --- | --- |
| Prise de contrôle de la clé initiale, puis exécution de code via `trust_remote_code` | Haute | `0.7.0` |
| Écriture de fichiers par le *chat template* d’un modèle | Haute | `0.8.5` |
| Une page web peut définir la première clé d’administration | Haute | `0.8.6` |
| Exécution de code par un *chat template* fourni dans la requête | Haute | `0.8.6` |
| Identifiants d’administration dans les journaux `TRACE` | Moyenne | `0.8.6` |

Ne pas utiliser de version antérieure à `0.8.6`. Deux de ces avis montrent qu’un modèle sans fichier Python peut être dangereux : limiter les sources de modèles.

**Code distant.** `trust_remote_code` est désactivé par défaut et se règle par modèle [23]. **[Code]** Qwen4 demande de l’activer, car son *tokenizer* est livré sous forme de code [24]. Selon `SECURITY.md`, ce code reçoit les privilèges du serveur, et oMLX n’isole pas des utilisateurs qui ne se font pas confiance [25].

**Données locales. [Code]** Les blocs KV dérivent des prompts, donc potentiellement du code source. Le module de cache ne les chiffre pas et ne restreint pas leurs permissions [8]. Traiter `~/.omlx/cache` comme une donnée sensible.

**Envois externes.** L’historique d’usage reste local, sans télémétrie, selon la documentation [26]. En revanche, un benchmark de débit lancé depuis l’administration est envoyé automatiquement à `omlx.ai` dans sa configuration standard [27]. **[Code]** L’envoi comprend le matériel, la version de macOS, le modèle, ses réglages et une empreinte dérivée de l’identifiant matériel du Mac. Les benchmarks de qualité envoient aussi des réponses brutes [57]. Aucune option de refus n’a été trouvée dans la requête de benchmark. Pour rester local, mesurer avec un client externe.

**Mises à jour. [Code]** L’application vérifie et télécharge les nouvelles versions par défaut, mais ne les installe pas seule [18]. Elle contrôle la signature et l’équipe Apple Developer avant l’installation [30]. Désactiver ces options pour figer la version d’essai.

## Maturité et maintenance

État du dépôt au 27 décembre 2026 :

| Indicateur | Valeur |
| --- | --- |
| Création du dépôt | 13 février 2026 |
| Popularité | 26 368 étoiles, 2 544 forks |
| File ouverte | 353 issues et 395 pull requests ; 2 474 issues fermées |
| Cadence | 14 versions stables entre `0.7.0` (30 septembre) et `0.8.9` (23 décembre) |
| Statut déclaré | `Development Status :: 3 - Alpha` [19] |

Le mainteneur, Jun Kim (`jundot`), se présente comme ingénieur ML chez Hugging Face [31]. Rien ne montre que Hugging Face soutienne officiellement le projet. Du 27 septembre à `v0.8.9`, l’historique compte 1 649 commits sous 248 noms d’auteur. Environ 43 % viennent de ses deux identités Git. La communauté est réelle, mais le *bus factor* reste faible : `SECURITY.md` parle à la première personne d’un traitement *best effort* [25].

Les incidents récents touchent des points critiques :

| Incident | État | Portée |
| --- | --- | --- |
| Baisse du bon choix d’outil entre `0.6.4` et `0.7.3` : 24/40 contre 10/40 [32] | Corrigé | Une mise à jour peut dégrader un agent à poids identiques |
| Réponses fausses sans erreur avec *Lightning MTP* et deux requêtes, `0.8.6rc2` [33] | Corrigé dans `0.8.6` | L’accélération spéculative n’est pas neutre par principe |
| Échec de cache avec 4 sessions d’environ 140K tokens, puis *prefill* complet [34] | Ouvert | Touche plusieurs agents simultanés |
| *Decode* divisé par près de 5 sur M2 Max 32 GB avec un modèle proche de la limite mémoire [35] | Ouvert | Risque direct sur un Mac 32 GB |
| *Kernel panic* sur M5 Ultra, `0.8.8` [36] | Ouvert, cause discutée | Le mainteneur n’a pas reproduit la croissance mémoire au repos |

Ces rapports ne donnent pas un taux de panne. Ils justifient de figer la version et de tester chaque mise à jour.

## Ce que disent les performances publiées

Ces mesures ne sont pas comparables entre elles : versions, modèles, quantifications et machines diffèrent.

| Source | Configuration | Résultat |
| --- | --- | --- |
| Projet, auto-déclaré [37] | `0.8.9`, Muse Glimmer 1.5 30B 4-bit, DFlash, 4 requêtes de code, M2 Max | *Decode* total de 27 à 50 tok/s par rapport à l’état précédent |
| Halfpenny Mac, loueur de Mac [38] | `0.6.2`, Qwen3.8-27B 4-bit, prompt de 1 779 tokens, M4 Pro 24 GB | *Prefill* : 96,6 tok/s contre 96,1 pour `llama.cpp` ; *decode* : 15,8 contre 10,4 tok/s, avec des poids différents |
| Même source [38] | Prompt identique renvoyé | 4,0 s de bout en bout contre 18,4 s de traitement à froid |
| Utilisateur, session d’agent [39] | `0.7.1.dev1`, Qwen3.8-Flash-Next, 9 prompts, M5 Max 128 GB | 97 % de cache réutilisé ; 2 719 s contre 3 623 s (Splash) et 3 692 s (MTPLX), une seule session par moteur |
| Blog, texte signé par un agent IA [29] | `0.8.9`, prompt d’environ 7 000 tokens, Mac mini M4 16 GB | Gemma 4 E2B : 2,0 s médian, comme LM Studio ; Qwen3.5-4B : 5,1 s contre 4,3 s avec un serveur MLX simple |

Le gain vient surtout des préfixes longs et de la reprise après un redémarrage ou un changement de modèle. Quand un autre serveur garde déjà le même préfixe en RAM, le dernier test ne montre aucun avantage.

Sur une petite machine, le *memory guard* peut aussi gêner : sur un M4 16 GB avec `0.8.5`, le palier `balanced` a refusé un prompt pourtant en cache, et `aggressive` l’a accepté [28]. **[Tiers]**

## Alternatives

Les cellules résument la documentation officielle au 27 décembre 2026. « Non documenté » signifie absent des pages consultées.

| Critère | oMLX | Ollama (MLX) | LM Studio | `llama-server` | `mlx_lm.server` | `vllm-mlx` |
| --- | --- | --- | --- | --- | --- | --- |
| Licence | Apache 2.0 [1] | MIT [40] | Application sous conditions propriétaires [41], moteur MLX MIT [42] | MIT [43] | MIT [44] | Apache 2.0 [45] |
| Poids | MLX ; GGUF via Splash [1] | MLX et GGUF [20], [46] | MLX et GGUF [42], [47] | GGUF [48] | MLX [49] | MLX [45] |
| API Anthropic | Oui [1] | Oui, sans `tool_choice` ni comptage de tokens [50] | Oui [51] | Oui [48] | Non documenté [49] | Oui [45] |
| API Responses | Oui [2] | Oui [52] | Oui [53] | Oui [48] | Non documenté [49] | Oui [45] |
| Cache sur disque | Oui, après redémarrage [1] | Oui, après redémarrage ; 10 % du disque et 24 h par défaut [20] | Oui, mais temporaire et supprimé au déchargement [42] | Oui, après redémarrage ; expérimental et désactivé par défaut [48] | Non documenté [49] | Oui, sur option [45] |
| Requêtes parallèles | 8 par défaut [3] | Valeur automatique prudente sur Metal [20] | 4 par défaut ; pages officielles contradictoires pour MLX [47], [54] | *Continuous batching* par défaut [48] | Oui, sauf avec cache KV quantifié [49] | Sur option [45] |
| Écoute par défaut | `127.0.0.1` [3] | `127.0.0.1` [20] | `localhost` [55] | `127.0.0.1` [48] | `localhost` [49] | Non vérifié |
| Réserve principale | Alpha, régressions rapides | Cache MLX gourmand signalé sur 32 GB [56] | Application non libre | Pas de poids MLX | Déconseillé en production par ses auteurs [49] | Communauté plus petite : 1 691 étoiles [45] |

Lecture pour un agent de code :

- **Ollama** est la référence à battre : installation simple, cache persistant borné et intégration Claude Code. Sur 32 à 36 GB, des utilisateurs ont signalé un fort *swap* avec le moteur MLX [56]. Un commentaire indique que `0.40.17` adapte le budget à la pression mémoire ; ce point reste à mesurer.
- **LM Studio** convient à qui veut une interface et accepte une application non libre. Il peut charger des poids MLX, ce qui permet une comparaison à poids identiques.
- **`llama-server`** est préférable pour des poids GGUF et des réglages explicites.
- **`mlx_lm.server`** suffit pour un test simple, pas pour un service durable.
- **`vllm-mlx`** offre des fonctions proches, sans que cette étude ait vérifié son code.

oMLX se distingue encore par la combinaison du cache persistant, de la gestion de plusieurs modèles, des lanceurs d’agents et de l’administration. Le cache sur SSD seul n’est plus un argument suffisant.

## Essai minimal qui peut changer la décision

L’essai est dimensionné pour la machine observée : Apple M2 Pro, 32 GB, macOS 27.2.1, 81 GB libres. Avec la limite `auto`, le cache pourrait y occuper environ 40 GB.

**Préparation**

1. Installer le DMG `0.8.9`. Désactiver la vérification et le téléchargement des mises à jour, définir une clé d’API et rester sur `127.0.0.1`.
2. Limiter le cache SSD à 20 GB. Laisser le *hot tier*, MTP, DFlash et `trust_remote_code` désactivés.
3. Utiliser `mlx-community/Qwen3.8-27B-4bit` (16,1 GB, révision `b935172`) dans oMLX et LM Studio. Si la mémoire ne suffit pas, passer à `mlx-community/Qwen3.5-9B-4bit` (6,0 GB) sur les deux.
4. Ajouter Ollama avec sa variante MLX du même modèle, en notant que ses poids diffèrent.
5. Fixer la même longueur de contexte sur les trois serveurs, par exemple 48K, et vérifier la valeur réellement servie. Le défaut d’Ollama dépend de la mémoire GPU : 4K sous 24 GiB, 32K de 24 à 48 GiB [58]. Il peut être trop court pour la session prévue.
6. Lancer l’agent avec les mêmes variables d’environnement partout. Pour Claude Code, fixer `CLAUDE_CODE_ATTRIBUTION_HEADER=0` : le lanceur d’oMLX le fait déjà [11] et le guide de LM Studio le demande [59]. Sans cet alignement, la réutilisation du préfixe pourrait différer à cause du client, et non du serveur.

**Mesures**

1. Rejouer une session d’agent identique d’environ 30K tokens, avec lecture de fichiers, modification et test. Exécuter un seul serveur à la fois, trois fois chacun.
2. Relever le temps total, le temps jusqu’au premier token, les tokens lus en cache, les appels d’outils valides, la mémoire, le *swap* et la taille du cache.
3. Répéter le dernier tour après un redémarrage du serveur, puis après un changement de modèle.
4. Finir par deux sessions simultanées.

**Décision**

| Résultat | Suite |
| --- | --- |
| oMLX réussit autant de tâches, sans crash ni appel d’outil perdu, et réduit le temps total d’au moins 20 % face à la meilleure alternative | L’adopter sur cette version, avec rejeu de l’essai avant chaque mise à jour |
| Gain limité à la reprise après redémarrage ou changement de modèle | Le garder seulement si ce cas est fréquent |
| Gain inférieur, *swap* important, réponse fausse ou *kernel panic* | Garder Ollama ou LM Studio |

Le seuil de 20 % est un choix de cette étude, pas une norme : il doit compenser le coût de maintenance d’un logiciel alpha.

## Incertitudes restantes

- Aucun débit ni comportement n’a été mesuré sur la machine cible.
- L’accès à l’inférence sans clé depuis une page web est déduit du code.
- L’usure du SSD sur un usage quotidien n’est pas documentée.
- Le respect de la limite du cache avec plusieurs modèles reste à vérifier sur `0.8.9`.
- La qualité des appels d’outils dépend du modèle, de sa quantification et de la version du serveur.

## Sources

Sources consultées le 27 décembre 2026. Les liens vers le code oMLX pointent vers `v0.8.9`. Les chiffres du dépôt viennent de l’API GitHub et de l’historique Git à cette date.

1. [README d’oMLX : fonctions, installation, options et architecture][1]
2. [Code oMLX : routes HTTP et authentification de l’API][2]
3. [Code oMLX : réglages et valeurs par défaut][3]
4. [Code oMLX : EnginePool et éviction LRU][4]
5. [Code oMLX : Scheduler et taille des blocs][5]
6. [Code oMLX : paliers du memory guard][6]
7. [Code oMLX : hachage chaîné des blocs][7]
8. [Code oMLX : cache SSD, signatures et éviction][8]
9. [Code oMLX : options de la CLI][9]
10. [Code oMLX : lecture des tailles][10]
11. [Code oMLX : lanceur Claude Code][11]
12. [Documentation oMLX : inférence répartie][12]
13. [Documentation oMLX : Prefill Accelerator][13]
14. [README d’omlx-cuda-helper][14]
15. [Issue #5063 : dépassement de la limite du cache SSD][15]
16. [Issue #2877 : prise en charge de tool_choice][16]
17. [Issue #5927 : appels d’outils perdus avec Qwen4][17]
18. [Code oMLX : préférences de mise à jour][18]
19. [Métadonnées et dépendances Python d’oMLX][19]
20. [FAQ d’Ollama : cache MLX, concurrence et réseau][20]
21. [Code oMLX : contrôle de l’origine et administration][21]
22. [Avis de sécurité d’oMLX][22]
23. [Code oMLX : réglages par modèle][23]
24. [Notes de version d’oMLX 0.8.5 : Qwen4][24]
25. [Politique de sécurité d’oMLX][25]
26. [Documentation oMLX : historique d’usage local][26]
27. [Code oMLX : benchmark de débit et envoi à omlx.ai][27]
28. [Test d’oMLX 0.8.5 sur M4 16 GB, Apisit Lee][28]
29. [Comparaison MLX, oMLX et Neutrino-2, Davidson’s workshop][29]
30. [Code oMLX : vérification de signature des mises à jour][30]
31. [Profil GitHub de jundot][31]
32. [Issue #5161 : régression du choix d’outil][32]
33. [Issue #6586 : réponses fausses avec Lightning MTP][33]
34. [Issue #5763 : échec de cache avec sessions simultanées][34]
35. [Issue #5996 : chute du decode sur 32 GB][35]
36. [Issue #6895 : kernel panic sur 0.8.8][36]
37. [Notes de version d’oMLX 0.8.9][37]
38. [oMLX contre llama.cpp, Halfpenny Mac][38]
39. [Discussion #4452 : session d’agent sur M5 Max][39]
40. [Dépôt Ollama][40]
41. [Conditions d’utilisation de LM Studio][41]
42. [LM Studio : cache disque de mlx-engine][42]
43. [Dépôt llama.cpp][43]
44. [Dépôt mlx-lm][44]
45. [Dépôt et README de vllm-mlx][45]
46. [Ollama : moteur MLX et formats][46]
47. [LM Studio : requêtes parallèles][47]
48. [Documentation de llama-server][48]
49. [Documentation du serveur mlx-lm][49]
50. [Ollama : compatibilité Anthropic][50]
51. [LM Studio : compatibilité Anthropic][51]
52. [Ollama : compatibilité OpenAI][52]
53. [LM Studio : compatibilité OpenAI][53]
54. [Notes de version de LM Studio 0.4.2 : requêtes parallèles MLX][54]
55. [LM Studio : service sur le réseau local][55]
56. [Issue Ollama #18131 : cache MLX et swap sur 32 GB][56]
57. [Code oMLX : envoi des benchmarks de qualité][57]
58. [Ollama : longueur de contexte par défaut][58]
59. [LM Studio : guide Claude Code][59]

[1]: https://github.com/jundot/omlx/blob/v0.8.9/README.md
[2]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/server.py
[3]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/settings.py
[4]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/engine_pool.py
[5]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/scheduler.py
[6]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/process_memory_enforcer.py
[7]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/cache/paged_cache.py
[8]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/cache/paged_ssd_cache.py
[9]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/cli.py
[10]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/config.py
[11]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/integrations/claude.py
[12]: https://github.com/jundot/omlx/blob/v0.8.9/docs/experimental/distributed-cluster.md
[13]: https://github.com/jundot/omlx/blob/v0.8.9/docs/experimental/prefill-accelerator.md
[14]: https://github.com/jundot/omlx/blob/v0.8.9/apps/omlx-cuda-helper/README.md
[15]: https://github.com/jundot/omlx/issues/5063
[16]: https://github.com/jundot/omlx/issues/2877
[17]: https://github.com/jundot/omlx/issues/5927
[18]: https://github.com/jundot/omlx/blob/v0.8.9/apps/omlx-mac/Sources/Updater/UpdateController.swift
[19]: https://github.com/jundot/omlx/blob/v0.8.9/pyproject.toml
[20]: https://docs.ollama.com/faq
[21]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/admin/auth.py
[22]: https://github.com/jundot/omlx/security/advisories
[23]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/model_settings.py
[24]: https://github.com/jundot/omlx/releases/tag/v0.8.5
[25]: https://github.com/jundot/omlx/blob/v0.8.9/SECURITY.md
[26]: https://github.com/jundot/omlx/blob/v0.8.9/docs/usage-analytics.md
[27]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/admin/benchmark.py
[28]: https://apisitlee.com/omlx-ssd-kv-cache-local-llm-server-m4-16gb-test/
[29]: https://nithinkd.github.io/workshop/pieces/2026-12-24-mlx-vs-omlx-vs-neutrino-2/
[30]: https://github.com/jundot/omlx/blob/v0.8.9/apps/omlx-mac/Sources/Updater/AppUpdater.swift
[31]: https://github.com/jundot
[32]: https://github.com/jundot/omlx/issues/5161
[33]: https://github.com/jundot/omlx/issues/6586
[34]: https://github.com/jundot/omlx/issues/5763
[35]: https://github.com/jundot/omlx/issues/5996
[36]: https://github.com/jundot/omlx/issues/6895
[37]: https://github.com/jundot/omlx/releases/tag/v0.8.9
[38]: https://halfpennymac.com/omlx-vs-llamacpp-qwen38-27b-mac-benchmark
[39]: https://github.com/jundot/omlx/discussions/4452
[40]: https://github.com/ollama/ollama
[41]: https://lmstudio.ai/app-terms
[42]: https://lmstudio.ai/blog/mlx-engine-agentic-workloads
[43]: https://github.com/ggml-org/llama.cpp
[44]: https://github.com/ml-explore/mlx-lm
[45]: https://github.com/waybarrios/vllm-mlx
[46]: https://ollama.com/blog/mlx-performance
[47]: https://lmstudio.ai/docs/app/advanced/parallel-requests
[48]: https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md
[49]: https://github.com/ml-explore/mlx-lm/blob/main/mlx_lm/SERVER.md
[50]: https://docs.ollama.com/api/anthropic-compatibility
[51]: https://lmstudio.ai/docs/developer/anthropic-compat
[52]: https://docs.ollama.com/api/openai-compatibility
[53]: https://lmstudio.ai/docs/developer/openai-compat
[54]: https://lmstudio.ai/changelog/lmstudio/lmstudio-v0.4.2
[55]: https://lmstudio.ai/docs/developer/core/server/serve-on-network
[56]: https://github.com/ollama/ollama/issues/18131
[57]: https://github.com/jundot/omlx/blob/v0.8.9/omlx/admin/accuracy_upload.py
[58]: https://docs.ollama.com/context-length
[59]: https://lmstudio.ai/docs/integrations/claude-code
