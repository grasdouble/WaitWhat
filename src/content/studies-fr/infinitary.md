---
sourceId: infinitary
title: Infinitary
description: "Évaluation d’Infinitary comme poste de travail pour agents IA : délégation par cartes, contrôle des changements, retours d’usage et comparatif avec Orca."
created: 2026-12-04T12:23:41Z
updated: 2026-12-04T12:23:41Z
primaryTheme: ai-harness
secondaryThemes:
  - Orchestration IA
  - Validation humaine
  - Sécurité des agents
sourceFingerprint: a08c71ba885ce1ce45256b58e2c698f6e619ec174e77b4d6cf49f1d72ba2e6ec
---

**Décision à éclairer :** Infinitary réduit-il assez le temps de coordination et de revue pour remplacer plusieurs sessions d’agents suivies à la main, sans dégrader le contrôle sur le code, les accès et les dépenses ?

**Avis : à essayer sur un dépôt non sensible, en mode fusion manuelle.** Le produit apporte plus qu’une interface à onglets : un agent coordinateur, un graphe persistant de tâches, des décisions regroupées et un dossier par changement. Ses limites les plus importantes sont l’absence de confinement système général des agents, la différence entre les recommandations de revue et les règles réellement imposées, et le manque de recul indépendant. Ne pas en faire la seule interface de revue ni un passage obligé de livraison.

## Périmètre et état du projet

Il s’agit du bureau IA de **Kun Chen / Infinitary Labs**, issu du même modèle de délégation que Firstmate, pas d’un moteur générique d’exécution de workflows. L’application et son compagnon iOS/iPadOS sont gratuits ; le code propre à Infinitary Labs est sous MIT, avec des composants tiers à leurs licences respectives. On apporte ses abonnements ou ses clés. Le dépôt public a été créé le 19 novembre 2026 ; l’annonce de lancement date du 30 novembre. Instantané de popularité : **689 étoiles, 102 forks** ; ce ne sont ni des installations ni des utilisateurs actifs. [Dépôt][repo] · [Annonce][launch] · [API du dépôt][repo-api]

La référence analysée est **`v0.8.14`**, publiée le 3 décembre à 23 h 57 UTC, commit `a5437dc2664319bcc7b05ac66cd4b0d6d212c868`. Le numéro a été promu du canal `alpha.114` au canal stable sans changement de code selon la release ; la même page conserve un avertissement général d’alpha, sans promesse de stabilité entre versions. `v0.8.15-alpha.118` était déjà publiée le 4 décembre. **« Stable » désigne ici le canal**, pas une preuve de maturité opérationnelle. La documentation technique et des points précis du code de cette version ont été lus ; l’application, les tests amont et les tickets n’ont pas été exécutés ou reproduits. [Release stable][release] · [Préversion][alpha]

| Surface | Offre et contrainte |
|---|---|
| macOS | Apple silicon et Intel, macOS 12+. DMG/ZIP universel ; Homebrew possible, avec mises à jour gérées par Homebrew plutôt que par l’app. |
| Linux | Distribution officielle x86-64 : deb, rpm, AppImage et recettes Arch/Nix. Pas de binaire Linux ARM64 sur la page de téléchargement consultée. |
| Windows | Windows 11 x64 expérimental. Installateur non reconnu par Microsoft ; Smart App Control peut le bloquer. Ne pas désactiver ce contrôle pour essayer l’outil. |
| iPhone / iPad | iOS/iPadOS 18+. Permet d’envoyer des demandes, suivre et arrêter des tâches ou répondre à des cartes ; le téléphone n’exécute pas la flotte. Une démo intégrée permet de regarder l’interface sans ordinateur. |

Sources : [téléchargements][downloads], [fiche App Store américaine][app-store], [README amont][repo].

## Architecture : qui fait quoi ?

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant F as First mate
    participant H as Hôte local et SQLite
    participant C as Crewmate et worktree Git
    participant P as Fournisseur de modèle
    U->>F: Demande et critères de réussite
    F->>H: Déclare une tâche et ses dépendances
    H-->>F: Renvoie un identifiant sans attendre le résultat
    H->>C: Ouvre la session quand la tâche est admissible
    C->>P: Envoie le contexte nécessaire au travail
    P-->>C: Répond au tour du modèle
    C->>H: Dépose résultat, preuves ou décision
    H-->>F: Livre le résultat via une file persistante
    H-->>U: Affiche la carte
    opt Fusion avec approbation manuelle
        U->>H: Autorise la fusion
        H->>H: Revérifie les conditions de livraison
    end
```

*Parcours simplifié documenté pour une modification Git ; le first mate et les autres rôles de décision appellent eux aussi leurs modèles.* [Architecture][architecture] · [Graphe de tâches][graph] · [Conditions de fusion][rigor]

- **Le first mate coordonne.** Sa session persistante répond, clarifie, réoriente un agent ou délègue. `seatSessionSpec` coupe les outils natifs (`builtins: "none"`) : ses capacités viennent des outils typés de l’application, pas d’un shell général ni d’un outil de lecture directe des fichiers. Son modèle est configuré séparément ; le routage des travailleurs ne change pas automatiquement celui du coordinateur. Dans cette version, une demande pendant un tour redirige celui-ci ; il n’existe pas la même commande d’annulation que pour un crewmate. [Architecture][architecture] · [Code du coordinateur][seat-code]
- **Les crewmates exécutent.** Un travail Git démarre dans une copie de travail liée à une branche. `WorkspaceService` appelle `git worktree add` si une copie neuve est nécessaire ; un pool peut recycler une copie prête après contrôles. Un worktree évite que deux agents éditent les mêmes fichiers de travail, mais Git partage des objets et la référence finale, et les effets hors Git restent possibles : ports, bases locales, caches ou commandes système. Les tâches de l’espace personnel peuvent travailler en place, sans worktree. [Création d’une copie][workspace-code] · [Pool][pool-code] · [Panneaux personnels][panels]
- **L’hôte conserve l’état.** Electron/TypeScript, interface React/Zustand, IPC typé et validé, SQLite en WAL pour les enregistrements applicatifs. Le graphe représente notamment des parents et des liens bloquants ; `when-ready` exige une tâche ouverte, sans blocage en cours ni dépendance inachevée, puis ordonne par priorité et ancienneté. Les événements durables réveillent le coordinateur sans réinjecter tout l’historique à chaque tour. Les transcriptions de session restent distinctes de ce registre. [Architecture][architecture] · [Graphe][graph] · [Export et rétention][retention]
- **Les cartes séparent décision et activité.** Le flux d’activité porte les nouvelles ordinaires ; une carte expose une question, un résultat ou une action, potentiellement avec captures, enregistrements et résultats de tests. Côté interface, le HTML produit pour une carte s’exécute dans un cadre isolé distinct des boutons d’action de l’hôte ; cela ne dit rien des permissions du processus d’un agent. [Architecture][architecture] · [Contrat de preuve][evidence]

**Exemple :** demander de corriger un défaut d’affichage, mettre à jour un guide indépendant et préparer une note de validation. Les deux premiers travaux peuvent avancer en parallèle. Si la note doit décrire le comportement corrigé, elle dépend de la correction et n’a rien à gagner à partir sur une hypothèse. Si deux tâches touchent la même interface et partent d’une base ancienne, le worktree protège l’édition de départ, pas la compatibilité des deux changements : prévoir une intégration et une revalidation.

### Fournisseurs, routage et coût

- **Exécution des modèles.** Pi est embarqué pour plusieurs offres, dont Codex, xAI/Grok, Kimi Code, Copilot, OpenRouter et OpenCode Go ; Bedrock et API personnalisées existent aussi. Claude utilise une installation Claude Code ; Antigravity s’appuie sur son propre client installé selon la documentation du tag. Ce ne sont pas des intégrations interchangeables : connexions, capacités, consignes chargées et transcriptions diffèrent. Par exemple, les formats de reprise Pi et Claude ne se traversent pas. Une option de développement pour orchestrateur local est documentée ; ne pas assimiler bureau local, endpoint personnalisé et produit utilisable hors ligne. [Architecture][architecture] · [Antigravity][antigravity] · [Orchestrateur local de développement][local-model]
- **Ordre de sélection des travailleurs.** Modèle explicitement nommé, puis choix épinglés éligibles, préférence du réviseur, puis classement par niveau et quota disponible. Les capacités connues, comme la lecture d’images, comptent dans le chemin normal. Un quota inconnu n’est pas assimilé à un quota nul ; une sélection explicite peut court-circuiter certaines vérifications, par exemple pour les images. L’explication et les candidats sont consignés dans la fiche de tâche. Cette logique ne garantit pas la reprise transparente d’une tâche déjà ouverte lorsque le compte tombe à zéro, comme l’illustre [#448][issue-448]. [Routage][routing] · [Moteur de routage][route-code]
- **Décisions rapides.** Certaines questions structurées, comme la classification d’une tâche, passent par un modèle de décision distinct. Le mode automatique peut utiliser un petit modèle configuré ; Jev de TypeSafe est une option à clé explicite, distincte du modèle qui implémente. Ce n’est ni un juge indépendant de la vérité ni une preuve que les routages réduisent la facture. [Modèles de décision][decision]
- **Budget.** Le registre affiche des dollars *estimés*. Le plafond par défaut documenté est de **50 USD par famille de tâches**, ajustable au niveau application, projet ou tâche ; les descendants et la revue sont comptés. Il ne couvre ni les tours propres du first mate, ni les réponses impossibles à tarifer. L’évaluation se fait après enregistrement des réponses et l’interruption attend un point sûr : ce n’est ni un blocage de facturation chez le fournisseur ni une garantie de ne pas dépasser le seuil. Les quotas, caches, conditions d’usage et prix restent ceux des comptes connectés. [Registre et seuil de coût][usage]

### Livraison, preuves et autorité

Une tâche peut livrer une **réponse**, un **changement** ou une **opération**. Un résultat de recherche n’a pas à produire une PR. Un changement peut atterrir dans un dépôt local ou suivre le circuit de sa forge. Le tag distingue GitHub (y compris Enterprise), GitLab, Bitbucket Cloud/Data Center, Git simple et dépôt sans hôte ; les capacités ne sont pas identiques. Vérifier la combinaison exacte : authentification, branche cible, CI déclenchée par `push` ou `pull_request`, protection de branche, CODEOWNERS et éventuelle file de fusion. [Contrat de livraison][rigor] · [Adaptateurs de forge][forge]

| Niveau | Ce que l’agent reçoit comme consigne |
|---|---|
| **Quick** | Contrôles au vert ; compte rendu de preuve moins prescriptif. |
| **Default** | Procédure avant PR, validation axée sur des preuves, exigences de qualité des tests ; les règles du dépôt peuvent prendre le dessus. |
| **Careful** | En plus, revue indépendante du code commité puis validation en conditions réelles lue par un réviseur, avant publication selon la procédure documentée. |

**Un niveau de soin n’est pas une protection de branche.** La documentation précise que le niveau seul n’installe pas un verrou de revue ou de preuve. Des verrous distincts s’appliquent aux vérifications, à la version approuvée ou à la disponibilité de fusion ; certains peuvent être levés par l’utilisateur, les règles imposées par l’hôte restent distinctes. Une revue « indépendante » est une autre session d’agent, pas nécessairement un autre modèle ni une revue humaine. Le workflow d’attestation du dépôt Infinitary est un exemple de contrôle CI séparé, pas une règle automatiquement installée chez l’utilisateur. Conserver un lien vers la PR ou relire le diff Git, et vérifier que les preuves concernent le SHA livré. [Niveaux et verrous][rigor] · [Implémentation de la fusion][merge-code] · [CI d’Infinitary][ci]

### Automatisation, multi-machine et données

- **Planification durable, pas exécution garantie en continu.** Le planificateur enregistre l’occurrence et sa mise en file dans une transaction SQLite ; le triplet règle/révision/heure planifiée sert à éviter de remettre la même occurrence en file. Après une indisponibilité, une règle en retard se déclenche une fois et indique les occurrences manquées. Ce n’est pas une garantie d’exécution exactement une fois d’un effet externe. Les runbooks, règles périodiques ou événementielles, et panneaux personnalisés rendent le poste adaptable, mais augmentent la surface à configurer et à vérifier. [Automatisation][automation] · [Transaction du planificateur][scheduler-code] · [Runbooks][runbooks] · [Panneaux][panels]
- **Répartition personnelle.** Un ordinateur principal tient l’état ; d’autres appareils appairés peuvent contrôler la session ou exécuter des tâches selon leur rôle et leur configuration. Les appareils se reconnaissent par leurs clés sur TLS 1.3, sur un réseau joignable ; le placement peut tenir compte de la plateforme, des modèles et ressources disponibles. Le produit documente copies de secours et reprise, mais il faut tester le retour de veille, la perte de liaison et le changement de machine sur sa propre topologie. La notification mobile relayée ne remplace pas un chemin réseau vers l’hôte pour lui répondre. [Appairage et reprise][devices] · [Placement][routing] · [App Store][app-store]
- **Portabilité partielle.** Git conserve les changements publiés indépendamment d’Infinitary. L’export JSONL documenté conserve projets, tâches, événements, liens et demandes, pas les transcriptions, la base de connaissances ni le contenu des worktrees. Les transcriptions sont conservées sans élagage de taille dans cette version : surveiller espace disque, sauvegardes et accès au dossier. Ne pas assimiler export du registre, sauvegarde complète, et export des conversations vers un autre orchestrateur. [Export et rétention][retention]

## Sécurité et confidentialité

| Frontière | Garantie décrite et limite |
|---|---|
| Worktree Git | Isolation des copies de travail, **pas de sandbox système**. Les outils de développement d’un crewmate comprennent un shell pouvant sortir du worktree ; les limites du first mate et l’isolation des cartes Electron ne s’étendent pas au shell. [Architecture][architecture] · [Code des travailleurs][crew-code] · [Retour #382][issue-382] |
| Secrets | Coffre et confirmations via les moyens natifs disponibles. La politique distingue les secrets protégés et d’autres connexions stockées dans des fichiers accessibles au compte local. Un programme autorisé reçoit la valeur et doit être digne de confiance ; le coffre ne prétend pas contenir un processus malveillant opérant sous le même compte. [Modèle de menace][secrets] · [Confidentialité][privacy] |
| Trafic modèle et intégrations | Le registre est local, mais prompts, contexte, fichiers et contenus récupérés sont envoyés au fournisseur de modèle choisi quand ils sont utiles au travail. Les forges, outils MCP et services intégrés reçoivent leurs propres requêtes. Les conditions de rétention et d’entraînement du fournisseur s’appliquent. [Confidentialité][privacy] |
| Trafic Infinitary Labs | Diagnostics activés par défaut après réponse à l’avis initial, désactivables ; identifiant d’installation persistant tant qu’activés. Les contrôles de mise à jour signalent tout de même les premières vérifications journalières et mensuelles, sans identifiant d’installation. Pour les notifications iOS optionnelles, contenu scellé d’après la politique, mais métadonnées de livraison exposées au relais et à Apple selon leur rôle. [Confidentialité][privacy] |

**Configuration de départ recommandée :** compte système ou VM dédié sans accès aux secrets du poste principal ; dépôt de test ; droits Git minimaux et aucune exemption de protection de branche ; fusion manuelle ; pas de Gmail, de plugins ou de navigateur déjà connecté au départ. Conserver une CI externe et une revue humaine pour les changements sensibles. Ces mesures dépendent de l’environnement de déploiement, elles ne sont pas des propriétés offertes par un worktree.

## Retours publics : ce que les utilisateurs apprécient et ce qui coince

### Positifs

| Source | Appréciation rapportée | Limite |
|---|---|---|
| [Ken Fukuyama, publication originale sur X][ken] | Utilisateur de Firstmate : l’interface graphique résout pour lui les limites du TUI, et le compagnon iOS lui plaît. | Une journée d’essai, pas une mesure de productivité. Son message est aussi repris par l’éditeur : une seule observation. |
| [Gavin Silver, site officiel][site] | Un point de contrôle pour des dizaines de projets, plusieurs endpoints et abonnements, avec suivi de la consommation. | Témoignage sélectionné, pas d’historique ni de facture vérifiée. |
| [Roj Carranza, site officiel][site] | Usages sur trois ordinateurs : planification, implémentation, tests et revue ; qualité perçue supérieure à celle de ses outils précédents. | Pas de comparaison contrôlée ni de durée d’observation. |
| [John Zaccone, site officiel][site] | Moins de tâches perdues de vue ; peut déposer des demandes sans tenir lui-même le fil de chaque session. | Gain de coordination déclaré, pas un taux de réussite. |

### Négatifs

Tickets publics sélectionnés et **ouverts lors de la consultation**, non reproduits. Un rapport sur `0.8.13` ne prouve pas qu’il se reproduit sur `0.8.14` ; un rapport alpha n’établit pas non plus un défaut du canal stable. [Tickets publics][issues]

| Retour | Observation rapportée | Conséquence pour un essai |
|---|---|---|
| [#467 · Carte changeante][issue-467] (`0.8.14` stable) | Le bouton Discard a pris la place où l’utilisateur attendait Merge pendant une actualisation ; tâche fermée sans annulation proposée. Le commit restait accessible. | Vérifier les décisions sur une carte actualisée et conserver le SHA ou le lien de PR. |
| [#449 · Checks déclenchés par push][issue-449] (`0.8.14` stable) | Quatre vérifications vertes sur GitHub n’étaient pas visibles dans l’app sur deux PR ; fusion manuelle sur GitHub. | Tester la CI exacte du dépôt et garder la forge comme référence. |
| [#435 · CODEOWNERS][issue-435] (`0.8.13` stable) | Carte offrant Merge alors que GitHub attendait encore un avis obligatoire. GitHub bloquait la fusion. | Distinguer « prêt selon la carte » et « fusion autorisée par la forge ». |
| [#448 · Quota Codex][issue-448] (`0.8.13` stable) | Cinq tâches ont continué à réessayer sur un plan épuisé malgré un second plan disponible. La relance en nouvelles tâches a perdu les conversations d’origine. | Tester l’épuisement et mesurer le coût d’une reprise, pas seulement la qualité du routage initial. |
| [#428 · Mémoire sous Linux][issue-428] (`0.8.13` stable) | Un utilisateur compte 21 arrêts du processus principal avec une erreur de tas V8 sur une session avec plusieurs tâches et revues. | Surveiller la mémoire et vérifier la reprise ; pas d’estimation de fréquence globale. |
| [#414 · Coût de supervision][issue-414] (`0.8.13` stable) | Sur un flux Claude : médianes de 0,15 USD et 1,18 USD par réveil selon le délai, attribuées à l’expiration du cache par l’auteur ; 299 tours de statut ont représenté environ 14 % du coût sur sa fenêtre. | Mesurer le coût par résultat accepté, y compris les réveils ; ne pas généraliser le facteur d’environ 8. |
| [#411 · Dérive du périmètre][issue-411] (`0.8.13` stable) | Un chantier estimé à 500–1 500 lignes nettes atteint 7 153 lignes manuscrites de code et tests, et n’a pas de PR de fonctionnalité après 30 h 36 écoulées. L’utilisateur avait maintenu plusieurs garanties qui rendaient la tâche plus complexe. | Borne de périmètre, arrêt si le patch grossit, revue du plan par une personne. |
| [#406 · Lecture du diff][issue-406] (`0.8.13` stable) | Le résumé de changement ne remplace pas un visualiseur de diff ; la revue détaillée impose de sortir de l’app selon le rapport, sans PR à ouvrir dans le cas local. | Prévoir `git diff` ou la vue de la forge ; « moins de diffs à lire » n’est pas « aucun diff nécessaire ». |
| [#464 · Carte trop longue][issue-464] (`0.8.15-alpha.118`) | Revue passée, mais carte de fusion refusée pour longueur excessive sur un projet local. | Tester la remise d’un résultat avec preuves nombreuses avant de dépendre de l’interface seule. |
| [#386 · Transfert du poste principal][issue-386] | Après un déplacement vers une VM Linux, le Mac semblait vide ; la nouvelle adresse privée de la VM n’était pas accessible aux autres machines. Le ticket ne prouve pas une perte définitive. | Tester résolution d’adresse, joignabilité et récupération sur un espace jetable. |

**Qualité de l’échantillon :** la recherche publique a trouvé des réactions de lancement, un témoignage original recoupé, et un suivi d’incidents concret. Le subreddit officiel ne montrait qu’un message d’accueil et la fiche américaine consultée n’affichait pas de corpus d’avis exploitable. Pas de benchmark indépendant à périmètre égal, d’audit externe ni de suivi de plusieurs mois trouvé. Le site sélectionne les témoignages qu’il publie ; les tickets surreprésentent mécaniquement les problèmes. Les deux sources indiquent *quoi tester*, pas la probabilité d’un bon ou d’un mauvais résultat. [Reddit officiel][reddit] · [Fiche App Store][app-store] · [Politique de publication][privacy]

## Comparatif avec Orca

**Infinitary organise le travail autour d’un coordinateur et de ses cartes ; Orca l’organise d’abord autour de workspaces où l’on peut reprendre la main.** Les deux savent déléguer, paralléliser et faire remonter des décisions. La comparaison porte sur **Infinitary `v0.8.14`** et **Orca `v1.4.290`**, à partir de la documentation et des notes de version, sans essai côte à côte. La documentation Orca est vivante et peut devancer une version ou décrire une option encore expérimentale. [Release Infinitary][release] · [Release Orca][orca-release] · [Présentation d’Orca][orca-overview]

| Critère | Infinitary | Orca |
|---|---|---|
| **Point de départ** | On décrit un résultat au first mate, qui peut préciser la demande, découper le travail et le confier à des crewmates. [Architecture][architecture] | On ouvre un workspace et on choisit l’agent avec lequel travailler. On peut aussi partir d’un **Bot** nommé qui reçoit une demande, la délègue à un worker Git et fait remonter les arbitrages dans **Needs you**. [Worktrees][orca-worktrees] · [Bots][orca-bots] |
| **Orchestration structurée** | Le first mate et l’hôte suivent le graphe persistant ; un travail configuré `when-ready` devient admissible quand ses dépendances et blocages sont levés. [Graphe][graph] | Le `Run` donne un espace durable et une boîte de réception ; le coordinateur déclenche les tentatives et choisit leur placement. Tâches, dépendances, workers supervisés, messages et décisions explicites sont documentés via la CLI. Le guide signale une surface expérimentale et un panneau temporairement indisponible : vérifier ce qui est activable sur le runtime choisi. [Orchestration Orca][orca-orchestration] |
| **Pilotage et revue** | Les cartes synthétisent preuves et risques ; *Careful* demande une autre revue d’agent et une preuve en conditions réelles. Fusion manuelle par défaut. Le retour [#406][issue-406] illustre pourquoi conserver l’accès au diff externe. [Livraison][rigor] | Terminal ou chat selon l’agent, accès au workspace et diff intégré contre la base choisie. Revue par fichier, sélection de lignes à indexer et résolution visuelle des conflits. Les décisions des bots et les gates du coordinateur ne sont pas, à elles seules, des protections de branche. [Visualiseur de diff][orca-diff] · [Sécurité des bots][orca-bot-security] |
| **Agents et consommation** | Pi embarqué et clients dédiés pour certaines offres ; routage de crewmates par niveau, capacités et quota, avec seuil de coût estimé par famille de tâches. [Routage][routing] · [Coût][usage] | Lance les CLI d’agents, avec intégrations et modes de chat variables ; choix du modèle et de l’effort au dispatch lorsque pris en charge. Affiche quotas, soldes et estimations pour certains modèles. La bascule automatique de compte figure encore dans « Coming soon » de `v1.4.290` ; ces mesures ne sont pas un équivalent démontré du seuil par famille d’Infinitary. [Agents][orca-agents] · [Suivi de consommation][orca-usage] · [Release Orca][orca-release] |
| **Exécution distante et mobile** | Ordinateur principal et machines appairées ; iPhone/iPad pour suivre le travail et répondre aux cartes. [Appareils][devices] · [App Store][app-store] | Distingue worktree SSH piloté depuis le poste et serveur Orca auto-hébergé qui possède les sessions. Environnements jetables par workspace documentés en expérimental. Compagnon iOS/Android en bêta : terminal/chat, réponses et contrôle de source selon l’hôte. [Modes d’exécution][orca-remote] · [Mobile][orca-mobile] |
| **Permissions et données** | Le worktree n’est pas une sandbox ; coffre, approbation applicative et permissions du shell sont des frontières distinctes. Les fournisseurs de modèles reçoivent le contexte nécessaire. [Architecture][architecture] · [Confidentialité][privacy] | Le worktree n’est pas davantage une sandbox. Les modes d’approbation dépendent de l’agent et la documentation signale des lancements permissifs par défaut. Avec les bots, certains connecteurs, dont Slack, GitHub et Linear, passent par Orca Cloud : ne pas leur appliquer les hypothèses du mode local sans connecteur. [Agents et permissions][orca-agents] · [Sécurité des bots][orca-bot-security] |

**Règle de choix :** essayer **Infinitary** si le coût principal est de découper, relancer et suivre un lot de tâches jusqu’à l’arbitrage. Préférer **Orca** si le coût principal est de reprendre une session, inspecter un diff, corriger une branche ou choisir précisément où et avec quel agent le travail démarre. Si le besoin est « une seule demande, puis des résultats à valider », comparer **le first mate à un Bot Orca capable de déléguer**, pas au lancement manuel de trois terminaux : sinon le test confond niveau d’automatisation et ergonomie.

Pour le pilote ci-dessous, garder une forge sans dérogation et les mêmes critères d’acceptation dans les deux outils. Compter séparément le temps passé à **dispatcher et répondre aux demandes** et le temps passé à **inspecter ou reprendre le résultat**. Noter le mode d’autorisation de l’agent et le modèle effectivement servi ; si le routage automatique change de modèle, comparer ce passage à part plutôt que d’attribuer l’écart à l’interface.

## Autres options et pilote d’adoption

| Option | La préférer si… | Compromis |
|---|---|---|
| **Firstmate** | On apprécie la même logique de délégation, mais on veut garder un agent de terminal et des sessions visibles dans le backend de son choix. | Plus de configuration locale (CLI, backend, dépôt de règles) ; ce n’est pas le même produit ni une garantie de compatibilité des données. [Dépôt Firstmate][firstmate] |
| **Agent unique avec Git et CI** | La tâche est petite, couplée ou demande beaucoup de va-et-vient avec la personne ; le diff et la session sont les meilleurs supports de revue. | La personne reste responsable de dispatcher et suivre les rares tâches parallèles. |
| **Moteur de workflows programmable** | L’objectif est une intégration produit avec graphe explicite, contrats reproductibles et politique de reprise codée. | Ingénierie supplémentaire ; ce n’est pas une interface de délégation de tâches Git prête à l’emploi. Voir l’[étude LangGraph CLI](/studies/langgraph-cli/) pour cette autre question. |

**Pilote proposé — non exécuté.** Comparer Infinitary stable à Orca ou au flux habituel sur le même dépôt de test, avec le même fournisseur et des tâches de difficulté comparable : (1) correction avec test qui échoue avant le correctif, (2) modification visible avec preuve en conditions réelles, (3) deux petits changements indépendants qui débouchent sur une étape dépendante. Faire deux passages sur des branches jetables équivalentes, en inversant l’ordre des outils pour limiter l’effet d’apprentissage. Provoquer sur ces branches une CI rouge, un conflit, une mise en veille/reprise et une interruption ou indisponibilité de modèle contrôlée. Tester le multi-appareil séparément, sans l’ajouter d’emblée au chemin critique.

Mesurer le **temps humain actif** (cadrage, réponses, lecture du diff, corrections), le **temps total jusqu’au résultat accepté**, la **consommation** (coordination et revue comprises), les interventions et le temps de récupération. Valider chaque résultat selon les mêmes tests et une revue humaine du diff. Seuil de décision proposé : environ **20 % de temps humain gagné** sur ce lot sans dégradation de qualité ni dépassement du budget défini avant l’essai, aucune fusion non autorisée, et une reprise démontrée depuis Git si l’interface ou une session échoue. Si le gain dépend surtout d’ignorer le diff, de lever un verrou ou de recommencer des tâches, garder l’outil pour exploration et travaux à faible risque.

## Sources

Sources consultées le 4 décembre 2026. La documentation interne et le code d’Infinitary sont épinglés à `v0.8.14`, sauf indication contraire ; les guides Orca ne sont pas versionnés dans ces liens.

[site]: https://getinfinitary.com/
[repo]: https://github.com/infinitary-labs/infinitary-apps
[repo-api]: https://api.github.com/repos/infinitary-labs/infinitary-apps
[launch]: https://x.com/kunchenguid/status/2127474701236941278
[release]: https://github.com/infinitary-labs/infinitary-apps/releases/tag/v0.8.14
[alpha]: https://github.com/infinitary-labs/infinitary-apps/releases/tag/v0.8.15-alpha.118
[downloads]: https://getinfinitary.com/downloads/
[app-store]: https://apps.apple.com/us/app/infinitary/id6838484382
[privacy]: https://getinfinitary.com/privacy/
[architecture]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/architecture.md
[graph]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/task-graph.md
[seat-code]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/src/core/orchestrator/seat.ts#L324-L339
[crew-code]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/src/core/orchestrator/crewSession.ts#L323-L348
[workspace-code]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/src/core/workspace/workspaceService.ts#L683-L708
[pool-code]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/src/core/workspace/worktreePool.ts
[evidence]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/card-evidence.md
[antigravity]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/antigravity-client.md
[local-model]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/local-orchestrator.md
[routing]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/routing.md
[route-code]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/src/core/routing/routingEngine.ts#L327
[decision]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/decision-models.md
[usage]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/usage.md#the-cost-limit
[rigor]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/delivery-rigor.md
[forge]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/forge.md
[merge-code]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/src/core/orchestrator/changeMerge.ts#L440-L464
[ci]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/public-ci.md#the-careful-review-check
[automation]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/automation.md
[scheduler-code]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/src/core/orchestrator/scheduler.ts#L1045
[runbooks]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/runbooks.md
[panels]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/personal-panels.md
[devices]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/devices.md
[retention]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/task-retention.md
[secrets]: https://github.com/infinitary-labs/infinitary-apps/blob/v0.8.14/docs/secrets.md
[ken]: https://x.com/kenfdev/status/2127759097835729018
[reddit]: https://www.reddit.com/r/infinitary/
[issues]: https://github.com/infinitary-labs/infinitary-apps/issues
[issue-382]: https://github.com/infinitary-labs/infinitary-apps/issues/382
[issue-386]: https://github.com/infinitary-labs/infinitary-apps/issues/386
[issue-406]: https://github.com/infinitary-labs/infinitary-apps/issues/406
[issue-411]: https://github.com/infinitary-labs/infinitary-apps/issues/411
[issue-414]: https://github.com/infinitary-labs/infinitary-apps/issues/414
[issue-428]: https://github.com/infinitary-labs/infinitary-apps/issues/428
[issue-435]: https://github.com/infinitary-labs/infinitary-apps/issues/435
[issue-448]: https://github.com/infinitary-labs/infinitary-apps/issues/448
[issue-449]: https://github.com/infinitary-labs/infinitary-apps/issues/449
[issue-464]: https://github.com/infinitary-labs/infinitary-apps/issues/464
[issue-467]: https://github.com/infinitary-labs/infinitary-apps/issues/467
[firstmate]: https://github.com/kunchenguid/firstmate
[orca-release]: https://github.com/stablyai/orca/releases/tag/v1.4.290
[orca-overview]: https://orca.dev/docs
[orca-worktrees]: https://orca.dev/docs/model/worktrees
[orca-bots]: https://orca.dev/docs/bots
[orca-orchestration]: https://orca.dev/docs/cli/orchestration
[orca-diff]: https://orca.dev/docs/review/diff-viewer
[orca-agents]: https://orca.dev/docs/agents/supported
[orca-usage]: https://orca.dev/docs/agents/usage-tracking
[orca-remote]: https://orca.dev/docs/ways-to-run
[orca-mobile]: https://orca.dev/docs/mobile
[orca-bot-security]: https://orca.dev/docs/bots/security

- **Produit et distribution :** [site officiel][site], [dépôt et licence][repo], [métadonnées GitHub][repo-api], [annonce de Kun Chen][launch], [release stable][release], [préversion alpha][alpha], [installateurs][downloads], [application compagnon iPhone/iPad][app-store].
- **Architecture et code :** [architecture amont][architecture], [graphe SQLite][graph], [coordinateur][seat-code], [travailleur][crew-code], [création de worktree][workspace-code], [pool de worktrees][pool-code], [preuves sur les cartes][evidence].
- **Modèles et dépenses :** [routage documenté][routing], [moteur][route-code], [modèles de décision][decision], [Antigravity][antigravity], [orchestrateur local de développement][local-model], [plafond de coût][usage].
- **Livraison et exploitation :** [niveaux de soin et verrous][rigor], [forges][forge], [conditions de fusion dans le code][merge-code], [attestation en CI][ci], [automatisation][automation], [transaction du planificateur][scheduler-code], [appareils][devices], [panneaux][panels], [runbooks][runbooks], [export et rétention][retention].
- **Confidentialité :** [politique officielle][privacy], [modèle de menace du coffre][secrets].
- **Retours et comparaison :** [témoignage de Ken Fukuyama][ken], [Reddit officiel][reddit], [tickets publics][issues], [#382 shell][issue-382], [#386 migration][issue-386], [#406 diff][issue-406], [#411 périmètre][issue-411], [#414 coût][issue-414], [#428 mémoire][issue-428], [#435 CODEOWNERS][issue-435], [#448 quota][issue-448], [#449 CI][issue-449], [#464 carte longue][issue-464], [#467 action déplacée][issue-467], [Firstmate][firstmate].
- **Comparatif Orca :** [release `v1.4.290`][orca-release], [présentation du poste de travail][orca-overview], [worktrees][orca-worktrees], [bots][orca-bots], [orchestration et workers][orca-orchestration], [visualiseur de diff][orca-diff], [agents et permissions][orca-agents], [suivi de consommation][orca-usage], [modes d’exécution][orca-remote], [compagnon mobile][orca-mobile], [sécurité et données des bots][orca-bot-security].

