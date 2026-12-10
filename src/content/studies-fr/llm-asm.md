---
sourceId: llm-asm
title: llm.asm
description: "Évaluation de llm.asm comme outil d’inférence locale : démarrage UEFI, API de chat, performances sur RTX 3090 et limites d’exploitation."
created: 2026-12-09T23:13:00Z
updated: 2026-12-09T23:13:00Z
primaryTheme: ai-tooling
secondaryThemes:
  - Inférence GPU
  - UEFI
  - Assembleur
sourceFingerprint: 8ad437bd7548cab3e7538e77f4e060e2d500f3c47a6732d06b5bc9df9447dc40
---

## Question et décision

Que gagne-t-on à exécuter un LLM sur GPU directement depuis l’UEFI plutôt qu’à servir le même modèle sous Linux, et à quel coût en portabilité, reproductibilité et exploitation ?

**Recommandation : tester sur une RTX 3090 dédiée si le démarrage hors Linux est lui-même un objectif. Pour exposer une API d’inférence généraliste, conserver une pile Linux classique comme référence.** Le projet publie des résultats matériels intéressants sur une configuration précise, mais ils ne permettent pas d’isoler un gain dû au seul retrait de Linux ou de CUDA.

Étude documentaire au commit amont `6d3799356f1eea22c7e28828761a3c5d2a20ea40`. Les chiffres ci-dessous proviennent du projet ; aucun démarrage ni benchmark GPU n’a été reproduit pour cette étude.

## Deux modes d’exécution

| Mode | Dépendances à l’exécution | Usage pertinent |
| --- | --- | --- |
| UEFI x86-64 | Firmware UEFI, VBIOS et firmware NVIDIA GSP-RM signé. Ni noyau Linux, ni `nvidia.ko`, ni runtime CUDA. | Poste d’inférence dédié avec console locale ; API de chat sur réseau isolé si le contrôleur Ethernet est pris en charge. |
| ELF statique sous Linux x86-64 | Noyau Linux et pilote NVIDIA via `/dev/nvidia*` et ses `ioctl`. Pas de `libc` dynamique ni de `libcuda.so`. | Évaluer le moteur assembleur sans redémarrer la machine ni remplacer la pile réseau Linux. |

« Sans pilote NVIDIA » signifie ici que le mode UEFI remplace le pilote Linux : le projet implémente le pilotage du GPU, mais dépend encore du firmware signé du constructeur. La construction de l’image est documentée séparément, sur un hôte Linux, avec NASM et des outils de création de média. [1], [2], [3], [4]

## Du démarrage au chat

```mermaid
flowchart TD
    Media["Image UEFI et fichiers GGUF"] --> Loader["Chargeur x86-64 : mémoire et découverte PCIe"]
    Loader --> Gpu["GA10x : firmware GSP-RM, mémoire GPU et canaux"]
    Gpu --> Engine["Moteur Qwen : noyaux SM86 SASS"]
    Engine --> Interface["Interface du moteur : encodage, préremplissage et décodage"]
    Interface --> Local["Chat sur console locale"]
    Interface --> Network["API de chat HTTP et SSE"]
```

Chemin d’initialisation et points d’accès au moteur documentés pour le démarrage GA10x. [1], [3], [4], [5]

Le projet appelle « self-evolving » la capacité du modèle à générer du code pour des applications, enregistrer ce code en RAM et recharger une application Tiny C compilée en bytecode ou modifier une page web. Cette démonstration ne constitue ni un réentraînement du modèle ni une mise à jour persistante du noyau. [1], [3]

## Performances : ce que montrent les chiffres

Mesures publiées par le projet sur une seule RTX 3090 de 24 Gio. `pp512` mesure le traitement d’un prompt de 512 tokens ; `tg64` désigne la génération de 64 tokens. [1], [2], [7]

| Mode et modèle | Quantification | Préremplissage | Décodage publié |
| --- | --- | ---: | ---: |
| UEFI · Qwen4-35B-A3B | `UD-IQ4_XS`, fichier PLE de 11 Gio, MTP | 3 093 tok/s (`pp512`) | 145–150 tok/s à contexte court ; 134,8 tok/s à 12,2k tokens |
| UEFI · Qwen3.5-35B-A3B | `Q4_K_M` | Non publié | 194–226 tok/s |
| Linux statique · Qwen3.5-35B-A3B | `Q4_K_M` | 5 609,5 tok/s (`pp512`) | 224,55 tok/s (`tg64`) |

- **Capacité ≠ débit à pleine fenêtre.** Pour Qwen4, l’amont annonce 22 398 Mio occupés sur 24 576 Mio avec un cache KV FP16 dimensionné pour 65 536 tokens. Le débit long publié dans le tableau correspond à 12,2k tokens, pas au voisinage de la limite. [1]
- **Le comparatif avec `llama.cpp` CUDA porte sur Linux.** L’avantage annoncé de 46,3 % en décodage pour Qwen3.5 concerne le binaire statique Linux. Noyaux, chemins d’exécution et réglages peuvent varier ; ce résultat n’attribue pas le gain au démarrage UEFI. [1], [2]
- **Les preuves ne couvrent pas toutes le même périmètre.** Les transcriptions QEMU/OVMF historiques valident le démarrage et les contrôles de chargement ; elles ne remplacent pas les essais d’exécution du firmware et des noyaux sur GPU physique. [3], [4]

## Portabilité et exploitation

- **Matériel.** RTX 3090 : configuration UEFI mesurée. Les identifiants de cartes GA10x pris en charge ne garantissent ni un démarrage physique sur chaque carte ni assez de VRAM pour le même modèle. Le guide signale des chemins Linux testés séparément sur L40S et RTX 5090 ; cela ne valide pas leurs chemins UEFI. Pour changer de génération ou de constructeur, il faut adapter le démarrage du GPU et vérifier ou porter les noyaux de calcul. [2], [6]
- **API.** Le mode UEFI documente `/health`, `/v1/models` et `/v1/chat/completions` avec JSON ou SSE. Cette surface suffit pour un essai de chat, pas pour présumer la compatibilité avec l’intégralité de l’API OpenAI ni les garanties en accès concurrent. Le réseau dépend aussi du contrôleur Ethernet ; pour RTL8168H, le lien à froid reste à valider sur la machine cible. [2], [3]
- **Isolation.** Les routes protégées exigent un jeton de démarrage, mais HTTP est en clair. Les outils distants nécessitent une autorisation locale explicite et restent à désactiver pour un premier essai. Le système fonctionne en ring 0 et la découverte des tables IOMMU n’installe pas d’isolation DMA. Utiliser une machine dédiée, sans données sensibles, et un segment réseau isolé si l’API est nécessaire. [3], [4]

## Essai qui pourrait modifier la recommandation

1. Sur la même RTX 3090, utiliser le même fichier `Qwen3.5-35B-A3B Q4_K_M`, identifié par SHA-256, dans trois modes : llm.asm UEFI, llm.asm Linux statique et `llama.cpp` CUDA. Fixer les révisions, la taille et le type du cache KV, les entrées et la longueur de sortie. Documenter les réglages non équivalents et comparer les sorties sur quelques prompts à échantillonnage déterministe, avant de comparer les débits.
2. Mesurer séparément préremplissage et décodage, avec répétitions à contexte court puis près de la capacité maximale commune. Consigner médiane, dispersion et pic de VRAM. Pour l’usage API, mesurer à part le temps jusqu’au premier token et le débit en flux sur le même client ; `llama-bench` n’inclut ni la tokenisation ni l’échantillonnage. [7]
3. Vérifier qu’un démarrage à froid répété et une nouvelle session de chat fonctionnent sur la machine cible. Retenir l’UEFI uniquement si le besoin hors Linux est réel ou si un bénéfice reproductible sur la charge cible justifie le coût d’exploitation. Si les deux modes llm.asm se valent mais devancent `llama.cpp`, le moteur spécialisé est alors une piste plus solide que le démarrage UEFI pour expliquer l’écart, sans que cela identifie à lui seul l’optimisation responsable.

## Sources

Consultées le 9 décembre 2026. Les liens llm.asm sont épinglés à la révision étudiée.

[1]: https://github.com/alesha-pro/llm.asm/blob/6d3799356f1eea22c7e28828761a3c5d2a20ea40/README.md
[2]: https://github.com/alesha-pro/llm.asm/blob/6d3799356f1eea22c7e28828761a3c5d2a20ea40/00-engine/README.md
[3]: https://github.com/alesha-pro/llm.asm/blob/6d3799356f1eea22c7e28828761a3c5d2a20ea40/00-engine/baremetal/README.md
[4]: https://github.com/alesha-pro/llm.asm/blob/6d3799356f1eea22c7e28828761a3c5d2a20ea40/00-engine/baremetal/ARCHITECTURE.md
[5]: https://github.com/alesha-pro/llm.asm/blob/6d3799356f1eea22c7e28828761a3c5d2a20ea40/00-engine/baremetal/hal/llm_ops.inc
[6]: https://github.com/alesha-pro/llm.asm/blob/6d3799356f1eea22c7e28828761a3c5d2a20ea40/00-engine/PORTING_GPU.md
[7]: https://github.com/ggml-org/llama.cpp/tree/master/tools/llama-bench

1. [llm.asm : usages, mesures et démonstrations][1]
2. [Moteur GPU : modes d’exécution, matériel et API][2]
3. [Mode UEFI : réseau, préparation du média et preuves historiques][3]
4. [Architecture UEFI et périmètre de vérification][4]
5. [Code de l’interface d’inférence `llm_ops.inc`][5]
6. [Guide de portage GPU][6]
7. [Documentation de `llama-bench`][7]

