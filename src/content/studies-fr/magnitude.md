---
sourceId: magnitude
title: Magnitude
description: Évaluation de l’inférence locale de modèles MoE avec streaming des experts entre GPU, RAM et SSD, face à Ollama et llama.cpp.
created: 2026-12-10T15:35:02Z
updated: 2026-12-10T22:38:09Z
primaryTheme: ai-tooling
secondaryThemes:
  - Inférence locale
  - MoE
  - Gestion de la mémoire
sourceFingerprint: 1ecd9cf5a1597072d411e518e5905aebaedf1c1d643796523e9f236c404d610b
---

**Question.** Sur une machine à mémoire limitée, le streaming des experts de Magnitude permet-il de faire tourner un modèle plus utile qu’un modèle résident, sans rendre un agent de code trop lent ? L’étude doit aider à décider s’il faut tester Magnitude ou conserver Ollama ou `llama.cpp`.

**Recommandation initiale : tester Magnitude si le modèle MoE visé ne tient pas en mémoire et que sa famille GGUF est prise en charge.** Si un modèle résident remplit déjà le besoin, ne pas changer de moteur sur la foi des débits publiés. Cette première passe est documentaire : le moteur n’a pas été installé ni mesuré. La version de référence est `@magnitudedev/cli@0.3.24` [2] ; les mesures citées ci-dessous portent sur `0.3.20` [6].

## Ce que le moteur change

Magnitude est un moteur d’inférence locale sous licence Apache 2.0, livré en application de bureau, CLI ou conteneur. Dans un modèle *Mixture of Experts* (MoE), le routeur n’active qu’une partie des experts pour chaque token. D’après le projet, sur un GPU à mémoire dédiée, Magnitude garde les couches partagées et les experts les plus utilisés en VRAM, place d’autres experts en RAM et lit les derniers sur SSD. Il précharge des experts qu’il prévoit d’utiliser. Ce mécanisme réduit le volume de poids à garder en mémoire ; il ne supprime ni le coût des transferts ni celui du cache KV, qui conserve l’état d’attention du contexte [1], [3].

```mermaid
flowchart LR
    Disk["SSD : experts non résidents"] -->|lecture| Host["RAM : cache d’experts"]
    Host -->|transfert| GPU["VRAM : couches partagées et experts en cache"]
    GPU --> Compute["GPU : calcul des experts sélectionnés"]
```

*Chemin des poids décrit par le projet pour un GPU à mémoire dédiée ; sur Apple Silicon, le CPU et le GPU partagent la mémoire [1], [3].*

Le *speculative decoding* est une optimisation distincte : un *drafter* propose des tokens que le modèle principal vérifie. Les courbes avec *drafter* mesurent donc le moteur dans cette configuration, pas l’effet du streaming seul [4], [6].

## Compatibilité et usage avec un agent

- **Matériel.** Metal sur Apple Silicon ; CPU sur Mac Intel ; sur Windows et Linux, CPU, NVIDIA CUDA (Ampere ou plus récent) ou GPU Vulkan 1.1+ pris en charge, sans ROCm. Le conteneur Docker sur macOS n’a pas accès au GPU Apple. Un modèle s’exécute sur un seul GPU : ne pas additionner la VRAM de plusieurs cartes pour estimer la capacité [3].
- **Modèles.** Import d’un fichier GGUF local ou téléchargement depuis Hugging Face, à condition que la famille soit prise en charge. La présence d’un fichier GGUF ne suffit pas. Les licences des poids sont distinctes de celle du moteur. Si le contexte complet ne tient pas, le moteur annonce le réduire à une puissance de deux, avec un plancher de 32K ; vérifier le contexte effectivement servi, pas seulement le maximum du modèle [3], [4].
- **API.** Le service local écoute par défaut sur `127.0.0.1:10100`. Il documente OpenAI Chat Completions et Responses sous `/inference/v1`, et Anthropic Messages sous `/inference/anthropic/v1`. L’agent garde l’historique et exécute les outils ; la compatibilité HTTP ne garantit pas que le modèle enchaîne correctement les appels d’outils [5], [10].
- **Oh My Pi.** L’intégration écrit dans `~/.omp/agent/models.yml` ; `--set-model` modifie aussi le modèle par défaut dans `~/.omp/agent/config.yml`. Pour un essai, conserver le défaut existant et sélectionner explicitement le modèle Magnitude sur un profil de test [9].

## Ce que montrent les mesures publiées

Extrait des mesures de l’éditeur sur Mac mini M2 Pro (32 Go de mémoire unifiée, SSD interne), version `0.3.20`, contexte configuré à 64K et *speculative decoding* activé [6]. Le *prefill* traite les tokens d’entrée ; le *decode* produit les tokens de sortie.

| Modèle et quantification | Poids sur disque | Prefill (tok/s) | Decode (tok/s) |
| --- | ---: | ---: | ---: |
| Inkling 2 Mini NVFP4 | 19 Go | 289 | 32 |
| Qwen 3.8 Flash Next Q2_0 | 66 Go | 222 | 24 |
| DeepSeek V4.1 Flash IQ2_XXS | 249 Go | 57 | 4 |

Ces chiffres montrent qu’un modèle dont les poids dépassent la mémoire de la machine peut produire des tokens dans la configuration publiée. Ils ne démontrent ni une meilleure qualité qu’un modèle plus petit, ni un avantage sur un autre moteur. Les modèles, quantifications et *drafters* diffèrent entre les lignes. Le contexte configuré à 64K ne renseigne pas sur la longueur précise des prompts mesurés ; la méthodologie publiée ne donne ni la latence initiale ni sa distribution sous requêtes concurrentes [6]. Les notes de `0.3.24` signalent en outre des changements sur Metal, CUDA et Vulkan : figer la version lors d’une comparaison [2].

## Quand comparer à Ollama ou llama.cpp

| Moteur | Ce que la comparaison doit établir |
| --- | --- |
| Magnitude | Si le placement automatique et le streaming SSD rendent utilisable un modèle MoE qui ne tient pas en mémoire. Mesurer les pauses et la pression mémoire autant que le débit [1], [3]. |
| Ollama | Si un modèle déjà chargé en GPU ou partagé entre CPU et GPU suffit à la tâche. `ollama ps` permet de vérifier la répartition ; aligner la taille du contexte plutôt que comparer les défauts [7]. |
| `llama.cpp` | Si un réglage explicite donne un meilleur résultat sur le même GGUF. La documentation décrit le placement CPU des poids MoE, un cache GPU d’experts, `mmap` et DirectIO. Ce n’est pas la même preuve qu’un préchargement prédictif, mais il serait faux de le décrire comme un moteur limité aux modèles entièrement résidents en VRAM [8]. |

## Essai qui tranche

1. Sur la machine cible, identifier deux fichiers : un GGUF qui tient en mémoire et un MoE qui dépasse le budget mémoire disponible. Figer les versions des moteurs, les SHA-256 des poids, le contexte effectivement servi, les prompts et la limite de sortie. Comparer le même GGUF là où il est accepté ; noter un format non pris en charge ou un échec de chargement comme un résultat, pas comme un débit nul.
2. Tester à froid puis avec le modèle chargé : un prompt court, une session longue représentative et deux sessions en parallèle. Relever le temps jusqu’au premier token, le débit par session, les pauses en génération, la pression mémoire ou VRAM et les lectures SSD. Comparer d’abord les réglages par défaut, puis faire un passage sans *drafter* quand c’est possible pour distinguer son apport du reste de la configuration.
3. Dans un profil d’agent isolé, sur un dépôt de test, demander une petite correction qui exige de lire un fichier, modifier le code et exécuter un test. Comparer la réussite de la tâche et le temps total, pas seulement les tokens par seconde. Garder l’API sur la boucle locale pour l’essai ; l’accès réseau natif est en HTTP et demande une clé [10].

Retenir Magnitude si le MoE plus grand améliore la réussite des tâches par rapport au modèle résident de référence, avec une latence et une pression mémoire acceptables sur la machine cible. Si le modèle est seulement chargeable mais que les lectures SSD rendent l’agent trop lent, conserver le modèle résident.

## Sources

[1]: https://github.com/magnitudedev/magnitude
[2]: https://github.com/magnitudedev/magnitude/releases/tag/@magnitudedev/cli@0.3.24
[3]: https://docs.magnitude.dev/hardware.md
[4]: https://docs.magnitude.dev/models.md
[5]: https://docs.magnitude.dev/api/endpoints.md
[6]: https://magnitude.dev/benchmarks
[7]: https://docs.ollama.com/faq
[8]: https://github.com/ggml-org/llama.cpp/tree/master/tools/server
[9]: https://docs.magnitude.dev/integrations/oh-my-pi.md
[10]: https://docs.magnitude.dev/api/network-access.md

Sources consultées le 10 décembre 2026.

1. [Dépôt Magnitude : licence, distributions et streaming des experts][1]
2. [Notes de publication de Magnitude CLI 0.3.24][2]
3. [Magnitude Hardware : backends, mémoire et taille de contexte][3]
4. [Magnitude Models : familles GGUF, import et drafters][4]
5. [Magnitude Endpoints : routes OpenAI et Anthropic][5]
6. [Benchmarks de Magnitude : débits publiés et méthodologie][6]
7. [FAQ d’Ollama : contexte et répartition CPU/GPU][7]
8. [Documentation de llama-server : placement des poids et options MoE][8]
9. [Guide Magnitude pour Oh My Pi][9]
10. [Magnitude Network access : écoute locale et exposition réseau][10]

