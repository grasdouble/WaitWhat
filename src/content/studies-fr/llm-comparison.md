---
sourceId: llm-comparison
title: Comparatif des fournisseurs de LLM
description: Comparer les API d’OpenAI, Anthropic, Google et Mistral par usage, qualité, coût et latence, et examiner les options d’auto-hébergement de Mistral.
created: 2026-12-06T21:00:34Z
updated: 2026-12-06T21:00:34Z
primaryTheme: ai-models
secondaryThemes:
  - Assistants de code
  - Évaluation des modèles
sourceFingerprint: 10e43ab9257588147cac4c0ba293a15f13c399ed1614efc1f1fa63f3cd7e0a17
---

**Question :** quelle API choisir parmi **OpenAI, Anthropic, Google et Mistral** pour le développement logiciel, le raisonnement ou l’analyse de documents ? Ce relevé de décembre 2026 compare leurs offres hébergées et examine quand l’auto-hébergement de Mistral mérite un essai. Les données sur **Qwen (Alibaba), Kimi (Moonshot AI) et DeepSeek** sont conservées [en annexe](#annexe--qwen-kimi-et-deepseek).

## Quel fournisseur essayer en premier ?

- **OpenAI — référence coût/qualité pour un essai généraliste.** Commencer par [GPT-6.2 Sol][sol-aa] ; tester [Astra][astra-aa] sur les cas où Sol échoue. Astra et Sol acceptent du texte et des images et produisent du texte. Sur l’[API OpenAI][astra], au-delà de 272 000 tokens d’entrée, les tarifs d’entrée et de cache doublent et le tarif de sortie est multiplié par 1,5 pour toute la requête.
- **Anthropic — à évaluer en priorité si l’équipe utilise Claude Code.** Essayer Opus ou Sonnet sur le code quotidien et réserver Fable aux cas dont la difficulté justifie son coût. Fable a le meilleur score AA de la sélection, mais coûte 6,6 fois plus par tâche qu’Astra à tarif unitaire identique. Aux réglages testés, Sonnet coûte presque autant qu’Opus par tâche AA malgré un tarif unitaire deux fois inférieur ; ne pas supposer qu’il est moins cher sur le projet. Pour le tri ou l’extraction, essayer Haiku à effort faible et vérifier le [palier tarifaire au-delà de 100 000 tokens d’entrée][anthropic-pricing].
- **Google — à comparer en priorité si l’audio ou la vidéo sont nécessaires.** [Gemini 4 Neon][neon] prend aussi en charge le traitement de documents ; vérifier séparément ses limites d’entrée et de sortie. Il affiche le même score AA arrondi qu’Astra, mais un coût par tâche supérieur malgré un prix unitaire inférieur. Hors tableau principal, [Gemini 3.5 Flash-Lite][flash-aa] sert de point de comparaison pour les réponses courtes : son profil AA indique 4,43 s avant le premier token de réponse. Cette mesure ne dit rien de la qualité sur vos médias.
- **Mistral — séparer le choix API du choix d’hébergement.** [Large 4][mistral-large] est le premier Mistral à essayer pour un agent de code, mais ne bat pas Sol sur l’indice général ni le coût par tâche, malgré un prix unitaire plus bas. [Small 4][mistral-small-aa] est un candidat économique pour le tri ou l’extraction avec validation : environ 25 fois moins cher par tâche que Sol sur l’index, avec un score nettement inférieur. Pour l’auto-hébergement sur une machine plus modeste, commencer par Ministral 3 14B, pas par Large 4.

**Pour démarrer :** sur un lot commun de tâches texte ou image, comparer GPT-6.2 Sol, Claude Opus 5.5, Gemini 4 Neon et Mistral Large 4 dans le même environnement. Sur les cas difficiles, tester Astra ou Fable pour voir si le gain couvre le surcoût. Pour du tri ou de l’extraction à gros volume, ajouter Small 4 ; si l’exécution locale est exigée, évaluer Ministral 3 14B sur l’infrastructure cible.

## Comparaison des API hébergées

**AA** signifie Artificial Analysis, l’organisme indépendant qui publie l’[Intelligence Index v5.0.2][index]. Une « tâche AA » est un exercice de cette batterie de tests, pas une requête de chat standard.

- **Indice AA** — agrège neuf évaluations, réparties à parts égales entre [travail professionnel, code, sciences et connaissances générales][aa-method]. Plus haut est meilleur sur cette batterie, surtout textuelle et en anglais ; 65 points ne signifie pas 65 % de tâches réussies. Le score global ne classe pas la qualité en français, en audio ou en vidéo.
- **USD / tâche AA** — coût moyen pondéré d’une tâche du benchmark, calculé à partir des entrées, des lectures et écritures de cache et des sorties (raisonnement et réponse). Ce n’est ni le prix d’une requête quelconque ni le coût par tâche réussie. Les colonnes **Entrée** et **Sortie** donnent, elles, le tarif API standard hors cache par million de tokens.
- **Min / tâche AA** — durée moyenne estimée à partir des tokens générés et du débit de bout en bout, pondérée sur la même batterie. Ce n’est ni le délai avant le premier token de réponse ni une mesure de latence en production.

| Fournisseur API | Modèle | Configuration | Contexte (tokens) | Indice AA | USD / tâche AA | Min / tâche AA | Entrée (USD / M tokens) | Sortie (USD / M tokens) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Anthropic][anthropic-pricing] | [Claude Fable 5.2][fable-aa] | Max, Default Fallback | 1 M | 65 | 26,54 | 41,6 | 8 | 40 |
| [OpenAI][astra] | [GPT-6.2 Astra][astra-aa] | Max | 1 050 000 | 62 | 4,00 | 17,8 | 8 | 40 |
| [Google][google-pricing] | [Gemini 4 Neon][neon-aa] | Xhigh | 1 048 576 | 62 | 6,44 | 26,6 | 3 | 15 |
| [Google][google-pricing] | [Gemini 4 Carbon][carbon-aa] | High | 1 048 576 | 60 | 7,76 | 36,9 | 4 | 20 |
| [Anthropic][anthropic-pricing] | [Claude Opus 5.5][opus-aa] | Max, Default Fallback | 1 M | 59 | 10,04 | 24,9 | 4 | 20 |
| [OpenAI][sol] | [GPT-6.2 Sol][sol-aa] | Max | 1 050 000 | 57 | 1,01 | 11,6 | 2 | 10 |
| [Anthropic][anthropic-pricing] | [Claude Sonnet 5.5][sonnet-aa] | Max, Default Fallback | 1 M | 55 | 10,02 | 33,4 | 2 | 10 |
| [Anthropic][anthropic-pricing] | [Claude Haiku 5.5][haiku-aa] | Max | 1 M | 37 | 0,41 | 14,8 | 0,10 | 0,50 |
| [Mistral][mistral-large] | [Mistral Large 4][mistral-large-aa] | High | 1 M | 26 | 2,06 | 13,3 | 0,70 | 2,10 |
| [Mistral][mistral-small] | [Mistral Small 4][mistral-small-aa] | Reasoning | 256 k | 4 | 0,0399 | 1,8 | 0,15 | 0,60 |
| [Mistral][ministral] | [Ministral 3 14B][ministral-aa] | Instruct | 256 k | — | — | — | 0,20 | 0,20 |

La colonne **Contexte** reprend la fenêtre totale annoncée par le fournisseur de l’API, pas le plafond de tokens d’entrée ou de sortie. Par exemple, [Astra][astra] annonce 1 050 000 tokens de contexte, dont au plus 922 000 en entrée.

**Limites de la comparaison :** `Max`, `Xhigh` et `High` ne sont pas normalisés entre fournisseurs ; `Default Fallback` fait partie de la configuration mesurée. Tester aussi un effort inférieur : [les essais de code d’Anthropic][fable-launch] montrent que le compromis qualité/coût varie avec le réglage. Un tiret indique une valeur non renseignée, pas une valeur nulle. Avant de retenir un fournisseur, vérifier aussi les limites de débit, la région de traitement, la rétention et les frais des outils ; ni la taille du contexte ni le prix au token ne prédisent la qualité ou la facture sur un lot réel.

## Développement logiciel et agents de code

Le modèle ne suffit pas à définir le résultat : l’environnement agentique détermine les fichiers lus, les outils disponibles, les droits d’exécution, le budget et les reprises. Comparer d’abord **les modèles dans le même agent**, puis **les combinaisons agent + modèle réellement utilisables** si l’intégration native compte. Ne pas lire un score mesuré dans Codex, Claude Code ou un autre environnement comme une mesure du modèle seul.

Deux mesures publiques illustrent pourquoi le classement général ne tranche pas :

- [Vals AI, Terminal-Bench 4.0][terminal] : **Fable 5.2 et Opus 5.5 à 65,15 %**, **Sonnet 5.5 à 64,14 %**, tous sous `mini-swe-agent`. Ce sont des moyennes sur trois exécutions, sur 66 tâches mêlant plusieurs disciplines, dont 18 de logiciel. L’écart d’environ un point ne justifie pas seul un surcoût, et ce n’est pas le Terminal-Bench 4.1 intégré à l’indice AA.
- [Artificial Analysis, analyse GPT-6.2 du 17 novembre][openai-aa] : dans Codex à effort maximal, Astra 6.2 ne progresse pas sur le Coding Agent Index par rapport à GPT-6 Astra ; Sol 6.2 perd trois points par rapport à Sol 6.1. Une mise à jour gagnante au score général peut donc ne pas améliorer les tâches de code du projet.

**Côté Mistral**, partir de [Large 4][mistral-large] pour un nouvel essai de code agentique : c’est le successeur recommandé dans la documentation de [Medium 3.5][mistral-medium]. [Devstral 2][devstral] et [Medium 3.5][mistral-medium] sont dépréciés côté API, respectivement depuis le 22 mai et le 31 octobre 2026 ; les [poids de Medium][medium-license] ont une licence MIT modifiée avec un seuil de chiffre d’affaires, pas la licence MIT standard. [Codestral 25.08][codestral], spécialisé dans la complétion et le remplissage au milieu du code, est lui aussi déprécié depuis le 30 novembre. Ne pas comparer ses résultats de complétion à ceux d’une réparation de dépôt menée par un agent.

## Poids publiés et auto-hébergement

Les mesures du tableau API proviennent d’inférences hébergées, **pas** d’une station de travail locale. Une licence de poids autorise certains usages, mais ne rend pas à elle seule reproductible l’entraînement. Les paramètres actifs affectent le calcul par token ; la mémoire doit aussi couvrir les poids résidents, le cache de contexte, les buffers et la concurrence.

**Options Mistral :** [Ministral 3 14B Instruct][ministral-weights] est le premier candidat Mistral à tester sur une machine plus modeste ; ses poids sont sous Apache-2.0. [Small 4][mistral-small-weights] est aussi sous Apache-2.0, mais ses 119 milliards de paramètres totaux restent à dimensionner, même si environ 6,5 milliards sont actifs. [Large 4][mistral-large-weights] monte à environ 1 100 milliards au total et 52 milliards actifs selon AA. Sa [licence Mistral Ecosystem Open-Weight][large-license] exige notamment une licence distincte pour les opérateurs de services de modèle dans les conditions définies par le texte ; l’usage interne et l’accès via les produits officiels en sont exemptés.

**Arbitrage :** si l’auto-hébergement est une exigence, commencer par Ministral 3 14B et mesurer sa qualité dans la quantification et le moteur destinés à la production. Diviser le coût mensuel complet (GPU, capacité inutilisée, mises à jour et exploitation) par le nombre de tâches acceptées. Vérifier aussi la rétention des journaux, les régions de traitement autorisées et ce que les outils connectés peuvent transmettre ; l’emplacement des poids seul ne protège pas les données.

## Essai avant adoption

1. **Constituer un lot commun de 12 tâches** : quatre corrections ou refactorings avec tests, quatre synthèses ou extractions avec réponses de référence, quatre cas difficiles du domaine. Si le français compte, l’utiliser dans ce lot. Ajouter un lot audio ou vidéo séparé, uniquement pour les offres qui prennent en charge la modalité requise. Conserver des cas non publiés ou internes autorisés pour limiter l’effet de contamination.
2. **Comparer un modèle par fournisseur** sur le lot commun. Épingler l’identifiant du modèle, l’endpoint, le niveau d’effort, les outils, l’agent et les versions ; appliquer le même budget de temps, les mêmes accès et la même consigne. Rejouer au moins une fois les cas dont l’issue change le choix, sans confondre cache froid et cache chaud. Pour une offre auto-hébergée, relever aussi le matériel, le moteur, la quantification et la longueur de contexte réellement testée.
3. **Mesurer ce qui compte** : tâche acceptée sur critères fixés avant l’essai, coût complet (échecs et reprises inclus) par tâche acceptée, durée de bout en bout et temps de correction humaine. Sur 12 tâches, publier les durées individuelles ou la médiane ; garder le p95 pour un échantillon de production plus grand. Pour le code, exiger des tests au vert et une revue sans connaître le modèle.
4. **Décider** : garder le candidat le moins cher qui passe le seuil qualité fixé à l’avance et respecte le budget de latence. Sur les cas difficiles, retenir un modèle plus coûteux seulement s’il augmente le taux d’acceptation ou économise assez de temps de revue pour justifier l’écart de prix. Un meilleur score public ne remplace pas ce critère.

Aucun appel d’inférence n’a été réalisé pour cette étude. Les mesures publiques sont un instantané : à chaque mise à jour, relever de nouveau date, version du benchmark, configuration et tarif plutôt que remplacer seulement les scores.

## Annexe : Qwen, Kimi et DeepSeek

Ces offres restent des points de comparaison hors du périmètre principal. Les données utilisent les mêmes unités et la même méthode que le tableau des quatre fournisseurs.

| Fournisseur API | Modèle | Configuration | Contexte (tokens) | Indice AA | USD / tâche AA | Min / tâche AA | Entrée (USD / M tokens) | Sortie (USD / M tokens) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Moonshot AI][kimi-pricing] | [Kimi K3.1 Pro][kimi-aa] | Max | 1 048 576 | 47 | 3,68 | 38,6 | 2 | 10 |
| [Moonshot AI][kimi-pricing] | [Kimi K3.1 Pro Highspeed][kimi-endpoints] | Variante d’API | 1 048 576 | — | 4,42 | 8,5 | 4 | 20 |
| [Alibaba Cloud][qwen-max-api] | [Qwen4 Max][qwen-max-aa] | — | 1 000 000 | 43 | 3,27 | 18,8 | 1,50 | 4,50 |
| [DeepSeek][deepseek-api] | [DeepSeek V4.1 Flash 1017][deepseek-aa] | Max | 1 M | 32 | 0,60 | 12,6 | 0,30 | 1,20 |
| [QwenCloud][qwen-35b-api] | [Qwen4-35B-A3B][qwen-aa] | Xhigh | 1 000 000 | 25 | 0,55 | 14,9 | 0,06 | 0,36 |
| [DeepSeek][deepseek-api] | [DeepSeek V4 Pro 0813][deepseek-pro-aa] | Max | 1 M | 23 | 1,77 | 19,3 | 1,32 | 3,96 |
| [Moonshot AI][kimi-pricing] | [Kimi K3][kimi-k3-aa] | Max | 1 048 576 | — | — | — | 3 | 15 |

Tarifs affichés : heures pleines pour DeepSeek, Singapour pour Alibaba Cloud et offre internationale pour QwenCloud.

- **Alibaba — une gamme multimodale à deux niveaux.** [Qwen4 Max][qwen-max-api] et [Qwen4-35B-A3B][qwen-35b-api] acceptent texte, images et vidéo. Essayer le 35B pour les volumes, Max si la qualité du 35B ne suffit pas. Le 35B est bien moins cher au token que DeepSeek Flash, mais leurs coûts par tâche AA sont proches. Tester dans la région de déploiement : le tarif de Max varie selon la région.
- **Moonshot AI — choisir d’abord le niveau de service.** Préférer `kimi-k3.1-pro` au précédent `kimi-k3` pour un nouvel essai : son [tarif][kimi-pricing] est inférieur et le profil AA de K3 Max ne publie pas de mesures composites comparables dans ce relevé. [Highspeed][kimi-endpoints] est une variante du même modèle : durée estimée nettement inférieure pour environ 20 % de surcoût par tâche AA, sans indice séparé. Les tarifs sans cache doublent, mais le prix des lectures depuis le cache reste identique. [Le retrait des K2][kimi-context] est prévu d’ici fin décembre 2026 ; ils ne sont plus ouverts aux nouveaux comptes.
- **DeepSeek — tester Flash avant Pro.** Dans le relevé AA, Flash l’emporte sur le score, le coût et la durée. L’[API DeepSeek][deepseek-api] le sert via `deepseek-flash` et accepte les images avec Flash, contrairement à Pro (`deepseek-v4-pro`). Les tarifs hors cache sont divisés par deux en heures creuses ; ne pas assimiler le coût AA à un devis pour ces créneaux.

**Poids publiés :**

- **Qwen4-35B-A3B** : [Apache-2.0][qwen], 35 milliards de paramètres dans le modèle de langage, dont 3 milliards actifs, hors embeddings n-gram et paramètres MTP. Plus volumineux que Ministral 3 14B ; l’indice disponible ne permet pas de trancher la qualité entre les deux.
- **Kimi K3.1 Pro** : [2 800 milliards de paramètres, dont 104 milliards actifs][kimi]. Sa [licence spécifique][kimi-license] prévoit un accord séparé pour certains exploitants de services d’inférence et une obligation d’affichage dans certains produits à grande échelle.
- **DeepSeek V4.1 Flash 1017** : [poids MIT][deepseek], 552 milliards de paramètres, dont 16 milliards actifs selon AA. La taille des poids reste une contrainte pour l’auto-hébergement.

## Sources

Sources consultées le 6 décembre 2026.

- Artificial Analysis : [Intelligence Index v5.0.2][index], [méthode et pondération][aa-method], [analyse de la sortie GPT-6.2][openai-aa].
- Profils Artificial Analysis : [Fable][fable-aa], [Astra][astra-aa], [Neon][neon-aa], [Carbon][carbon-aa], [Opus][opus-aa], [Sol][sol-aa], [Sonnet][sonnet-aa], [Haiku][haiku-aa], [Flash-Lite][flash-aa], [Kimi K3.1 Pro][kimi-aa], [Kimi K3.1 Pro par endpoint][kimi-endpoints], [Kimi K3][kimi-k3-aa], [DeepSeek Flash][deepseek-aa], [DeepSeek Pro][deepseek-pro-aa], [Qwen4 Max][qwen-max-aa] et [Qwen4-35B-A3B][qwen-aa].
- Tarifs et fiches éditeurs : [tarifs Anthropic][anthropic-pricing], [fenêtres Claude][claude-context] et [annonce Fable][fable-launch] ; OpenAI [Astra][astra] et [Sol][sol] ; Google [Neon][neon], [Carbon][carbon-api] et [tarifs Gemini API][google-pricing].
- API asiatiques : [modèles et tarifs DeepSeek][deepseek-api], [Qwen4 Max sur Alibaba Cloud Model Studio][qwen-max-api] et [Qwen4-35B-A3B sur QwenCloud][qwen-35b-api].
- Moonshot AI : [tarifs API standard et Highspeed][kimi-pricing], [contexte et retrait des modèles K2][kimi-context].
- Vals AI : [Terminal-Bench 4.0 et méthodologie][terminal].
- Artefacts éditeurs : [Kimi K3.1 Pro][kimi] et [sa licence][kimi-license], [DeepSeek V4.1 Flash 1017][deepseek], [Qwen4-35B-A3B][qwen].
- Mistral : fiches officielles [Large 4][mistral-large], [Small 4][mistral-small], [Ministral 3 14B][ministral], [Medium 3.5][mistral-medium], [Devstral 2][devstral] et [Codestral 25.08][codestral] ; mesures AA [Large 4][mistral-large-aa], [Small 4][mistral-small-aa], [Ministral 3 14B][ministral-aa].
- Artefacts Mistral : [Large 4][mistral-large-weights] et [sa licence][large-license], [poids Small 4][mistral-small-weights] et [Ministral 3 14B Instruct][ministral-weights], [licence Medium 3.5][medium-license].

[index]: https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index
[aa-method]: https://artificialanalysis.ai/methodology/intelligence-benchmarking
[sonnet-aa]: https://artificialanalysis.ai/models/claude-sonnet-5-5
[openai-aa]: https://artificialanalysis.ai/articles/openai-has-the-2-model-in-the-intelligence-index-with-the-release-of-gpt-6-2-astra-and-gpt-6-2-sol
[fable-aa]: https://artificialanalysis.ai/models/claude-fable-5-2
[astra-aa]: https://artificialanalysis.ai/models/gpt-6-2-astra
[neon-aa]: https://artificialanalysis.ai/models/gemini-4-neon
[carbon-aa]: https://artificialanalysis.ai/models/gemini-4-carbon
[opus-aa]: https://artificialanalysis.ai/models/claude-opus-5-5
[sol-aa]: https://artificialanalysis.ai/models/gpt-6-2-sol
[haiku-aa]: https://artificialanalysis.ai/models/claude-haiku-5-5
[flash-aa]: https://artificialanalysis.ai/models/gemini-3-5-flash-lite
[kimi-aa]: https://artificialanalysis.ai/models/kimi-k3-1-pro
[deepseek-aa]: https://artificialanalysis.ai/models/deepseek-v4-1-flash-1017
[qwen-aa]: https://artificialanalysis.ai/models/qwen4-35b-a3b
[anthropic-pricing]: https://platform.claude.com/docs/en/about-claude/pricing
[fable-launch]: https://www.anthropic.com/claude-fable-and-mythos-5-2
[astra]: https://developers.openai.com/api/docs/models/gpt-6.2-astra
[sol]: https://developers.openai.com/api/docs/models/gpt-6.2-sol
[neon]: https://aistudio.google.com/docs/models/gemini-4-neon
[google-pricing]: https://aistudio.google.com/docs/pricing
[terminal]: https://www.vals.ai/benchmarks/terminal-bench-4
[kimi]: https://huggingface.co/moonshotai/Kimi-K3.1-Pro
[kimi-license]: https://huggingface.co/moonshotai/Kimi-K3.1-Pro/blob/main/LICENSE
[deepseek]: https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1017
[qwen]: https://huggingface.co/Qwen/Qwen4-35B-A3B
[mistral-large]: https://docs.mistral.ai/models/mistral-large-4-0
[mistral-small]: https://docs.mistral.ai/models/mistral-small-4-0-26-03
[ministral]: https://docs.mistral.ai/models/ministral-3-14b-25-12
[mistral-medium]: https://docs.mistral.ai/models/mistral-medium-3-5-26-04
[devstral]: https://docs.mistral.ai/models/devstral-2-25-12
[codestral]: https://docs.mistral.ai/models/codestral-25-08
[mistral-large-aa]: https://artificialanalysis.ai/models/mistral-large-4
[mistral-small-aa]: https://artificialanalysis.ai/models/mistral-small-4
[ministral-aa]: https://artificialanalysis.ai/models/ministral-3-14b
[mistral-large-weights]: https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B
[large-license]: https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B/blob/main/LICENSE
[mistral-small-weights]: https://huggingface.co/mistralai/Mistral-Small-4-119B-2603
[ministral-weights]: https://huggingface.co/mistralai/Ministral-3-14B-Instruct-2512
[medium-license]: https://huggingface.co/mistralai/Mistral-Medium-3.5-128B/blob/main/LICENSE
[deepseek-api]: https://api-docs.deepseek.com/quick_start/pricing/
[deepseek-pro-aa]: https://artificialanalysis.ai/models/deepseek-v4-pro
[qwen-max-aa]: https://artificialanalysis.ai/models/qwen4-max
[qwen-max-api]: https://www.alibabacloud.com/help/en/model-studio/qwen4-max
[qwen-35b-api]: https://docs.qwencloud.com/models/qwen4-35b-a3b
[kimi-pricing]: https://www.kimi.ai/resources/kimi-k3-1-pro-pricing
[kimi-endpoints]: https://artificialanalysis.ai/models/kimi-k3-1-pro/providers
[kimi-k3-aa]: https://artificialanalysis.ai/models/kimi-k3
[claude-context]: https://platform.claude.com/docs/en/build-with-claude/context-windows
[carbon-api]: https://aistudio.google.com/docs/models/gemini-4-carbon
[kimi-context]: https://platform.moonshot.ai/docs/pricing

