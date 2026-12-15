---
sourceId: llm-comparison
title: Comparatif des fournisseurs de LLM
description: Comparer les API d’OpenAI, Anthropic, Google et Mistral par usage, qualité, coût et latence, et examiner les options d’auto-hébergement de Mistral.
created: 2026-12-06T21:00:34Z
updated: 2026-12-14T15:08:17Z
primaryTheme: ai-models
secondaryThemes:
  - Assistants de code
  - Évaluation des modèles
sourceFingerprint: 4b6db53487337c65bcf669496dbb70eea80c9ee5fd2b83cd64be4e5b6f47df0e
---

**Question :** quelle API choisir parmi **OpenAI, Anthropic, Google et Mistral** pour le développement logiciel, le raisonnement ou l’analyse de documents ? Le relevé du **14 décembre 2026** compare leurs offres hébergées et examine quand l’auto-hébergement de Mistral mérite un essai. Les données sur **Qwen (Alibaba), Kimi (Moonshot AI) et DeepSeek** figurent [en annexe](#annexe--qwen-kimi-et-deepseek).

## Quel fournisseur essayer en premier ?

- **OpenAI — commencer par Sol, réserver Astra aux cas difficiles ou multimédias.** [GPT-6.2 Sol][sol] reste le point de départ pour le texte et l’image. [GPT-6.3 Astra][astra], sorti le 11 décembre, ajoute l’audio direct dans la Responses API et l’analyse vidéo via `video_read`. À effort maximal, il gagne deux points AA sur [Astra 6.2][astra-62-aa] et termine plus vite dans l’estimation AA, mais coûte environ 53 % de plus par tâche au même tarif unitaire. [AA][openai-aa] relève aussi davantage d’hallucinations sur AA-Omniscience : rejouer les extractions factuelles avant de migrer.
- **Anthropic — commencer par Opus, surtout avec Claude Code.** [La gamme][claude-models] reste inchangée dans ce relevé. Fable garde le meilleur score AA de la sélection, mais coûte 4,3 fois plus par tâche qu’Astra 6.3 à tarif unitaire identique. Sonnet coûte presque autant qu’Opus au réglage maximal malgré un tarif unitaire deux fois inférieur : comparer aussi leurs efforts usuels. Pour le tri ou l’extraction, essayer Haiku à faible effort et surveiller le [palier au-delà de 100 000 tokens d’entrée][anthropic-pricing].
- **Google — comparer Neon et Hydrogen pour les médias et les documents.** [Gemini 4 Neon][neon] accepte notamment l’audio, la vidéo et les documents ; le comparer à Astra 6.3 sur les mêmes médias plutôt que sur l’indice général. [Gemini 4 Hydrogen][hydrogen] accepte les mêmes types d’entrée et coûte environ deux fois moins par tâche AA au réglage `Xhigh`, en contrepartie d’un score inférieur. Pour les réponses courtes, [Gemini 3.5 Flash-Lite][flash-aa] reste un point de comparaison : 4,02 s avant le premier token de réponse selon AA, sans indication de la qualité sur les médias.
- **Mistral — séparer le choix API du choix d’hébergement.** [Large 4][mistral-large] reste le premier modèle maison à essayer pour un agent de code, mais ne bat pas Sol sur l’indice général ni sur le coût AA par tâche. [Small 4][mistral-small-aa] coûte environ 25 fois moins par tâche que Sol sur l’index, avec un score nettement inférieur : le tester sur du tri ou de l’extraction avec validation. Pour l’exécution locale sur une machine plus modeste, commencer par Ministral 3 14B, pas par Large 4.

**Pour démarrer :** comparer GPT-6.2 Sol, Claude Opus 5.5, Gemini 4 Neon et Mistral Large 4 sur le même lot texte ou image. Rejouer les cas difficiles avec GPT-6.3 Astra ou Claude Fable 5.2 ; pour le tri à gros volume, ajouter Mistral Small 4. Si l’audio ou la vidéo est indispensable, comparer Neon, Hydrogen et Astra 6.3 sur un lot séparé. Pour la transcription seule, tester une API spécialisée : Google a lancé [Gemini Transcribe 1 et Gemini Transcribe Live 1][google-changelog] le 10 décembre.

## Comparaison des API hébergées

**AA** signifie Artificial Analysis, l’organisme indépendant qui publie l’[Intelligence Index v5.0.2][index]. Une « tâche AA » est un exercice de cette batterie de tests, pas une requête de chat standard.

- **Indice AA** — agrège neuf évaluations, réparties à parts égales entre [travail professionnel, code, sciences et connaissances générales][aa-method]. Plus haut est meilleur sur cette batterie, surtout textuelle et en anglais ; 65 points ne signifie pas 65 % de tâches réussies. Le score global ne classe pas la qualité en français, en audio ou en vidéo.
- **USD / tâche AA** — coût moyen pondéré d’une tâche du benchmark, calculé à partir des entrées, des lectures et écritures de cache et des sorties (raisonnement et réponse). Ce n’est ni le prix d’une requête quelconque ni le coût par tâche réussie. Les colonnes **Entrée** et **Sortie** donnent, elles, le tarif API standard hors cache par million de tokens.
- **Min / tâche AA** — durée moyenne estimée à partir des tokens générés et du débit de bout en bout, pondérée sur la même batterie. Ce n’est ni le délai avant le premier token de réponse ni une mesure de latence en production.

| Fournisseur API | Modèle | Configuration | Contexte (tokens) | Indice AA | USD / tâche AA | Min / tâche AA | Entrée (USD / M tokens) | Sortie (USD / M tokens) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Anthropic][anthropic-pricing] | [Claude Fable 5.2][fable-aa] | Max, Default Fallback | 1 M | 65 | 26,54 | 42,1 | 8 | 40 |
| [OpenAI][astra] | [GPT-6.3 Astra][astra-aa] | Max | 1 050 000 | 64 | 6,13 | 12,2 | 8 | 40 |
| [Google][google-pricing] | [Gemini 4 Neon][neon-aa] | Xhigh | 1 048 576 | 62 | 6,44 | 20,8 | 3 | 15 |
| [Google][google-pricing] | [Gemini 4 Carbon][carbon-aa] | High | 1 048 576 | 60 | 7,76 | 25,7 | 4 | 20 |
| [Anthropic][anthropic-pricing] | [Claude Opus 5.5][opus-aa] | Max, Default Fallback | 1 M | 59 | 10,04 | 25,2 | 4 | 20 |
| [OpenAI][sol] | [GPT-6.2 Sol][sol-aa] | Max | 1 050 000 | 57 | 1,01 | 10,3 | 2 | 10 |
| [Anthropic][anthropic-pricing] | [Claude Sonnet 5.5][sonnet-aa] | Max, Default Fallback | 1 M | 55 | 10,02 | 31,1 | 2 | 10 |
| [Google][hydrogen] | [Gemini 4 Hydrogen][hydrogen-aa] | Xhigh | 1 048 576 | 54 | 3,16 | 13,2 | 1,50 | 7,50 |
| [Anthropic][anthropic-pricing] | [Claude Haiku 5.5][haiku-aa] | Max | 1 M | 37 | 1,87 | 14,8 | 0,10 | 0,50 |
| [Mistral][mistral-large] | [Mistral Large 4][mistral-large-aa] | High | 1 M | 26 | 2,06 | 15,1 | 0,70 | 2,10 |
| [Mistral][mistral-small] | [Mistral Small 4][mistral-small-aa] | Reasoning | 256 k | 4 | 0,0399 | 1,6 | 0,15 | 0,60 |
| [Mistral][ministral] | [Ministral 3 14B][ministral-aa] | Instruct | 256 k | — | — | — | 0,20 | 0,20 |

La colonne **Contexte** reprend la fenêtre totale annoncée, pas le plafond d’entrée ou de sortie. [Astra 6.3][astra] accepte au plus 922 000 tokens d’entrée ; [Hydrogen][hydrogen] limite la sortie synchrone à 65 536 tokens par défaut malgré une fenêtre commune de 1 048 576 tokens.

Les tarifs du tableau sont ceux du premier palier. Pour [Astra 6.3][astra], au-delà de 272 000 tokens d’entrée, l’entrée et le cache doublent et la sortie passe à 60 USD/M tokens pour toute la requête. Pour [Haiku 5.5][anthropic-pricing], au-delà de 100 000 tokens d’entrée, les tarifs hors cache passent à 0,50 et 2,50 USD/M tokens. Google annonce aussi un [changement de facturation du cache Gemini 4][google-changelog] au 12 janvier 2027 : recalculer le coût des scénarios qui réutilisent un long préfixe.

**Limites de la comparaison :** `Max`, `Xhigh` et `High` ne sont pas normalisés entre fournisseurs ; `Default Fallback` fait partie de la configuration mesurée. Tester aussi un effort inférieur : [les essais de code d’Anthropic][fable-launch] montrent que le compromis qualité/coût varie avec le réglage. Un tiret indique une valeur non renseignée, pas une valeur nulle. Avant de retenir un fournisseur, vérifier aussi les limites de débit, la région de traitement, la rétention et les frais des outils ; ni la taille du contexte ni le prix au token ne prédisent la qualité ou la facture sur un lot réel.

## Développement logiciel et agents de code

Le modèle ne suffit pas à définir le résultat : l’environnement agentique détermine les fichiers lus, les outils disponibles, les droits d’exécution, le budget et les reprises. Comparer d’abord **les modèles dans le même agent**, puis **les combinaisons agent + modèle réellement utilisables** si l’intégration native compte. Ne pas lire un score mesuré dans Codex, Claude Code ou un autre environnement comme une mesure du modèle seul.

Deux mesures publiques illustrent pourquoi le classement général ne tranche pas :

- [Vals AI, Terminal-Bench 4.0][terminal] : **Fable 5.2 et Opus 5.5 à 65,15 %**, **Sonnet 5.5 à 64,14 %**, tous sous `mini-swe-agent`. Ce sont des moyennes sur trois exécutions, sur 66 tâches mêlant plusieurs disciplines, dont 18 de logiciel. L’écart d’environ un point ne justifie pas seul un surcoût, et ce n’est pas le Terminal-Bench 4.1 intégré à l’indice AA.
- [Artificial Analysis, analyse GPT-6.3 du 11 décembre][openai-aa] : dans Codex à effort maximal, Astra passe de 53 à 55 sur le Coding Agent Index. Antigravity CLI avec Gemini 4 Neon (59) et Claude Code avec Fable 5.2 (58) restent devant sur cet indice. Ces scores comparent des combinaisons différentes ; ils ne contredisent pas le classement de l’indice général.

**Mode `Persistent` d’Astra 6.3 :** cette [bêta de la Responses API][persistent] remplace le niveau d’effort par une échéance pouvant aller jusqu’à 24 h. [AA][openai-aa] lui attribue 63 points sur l’indice général contre 64 à `Max` ; dans Codex, il améliore de trois points le résultat sur FrontierCode-AA 2.0. Les essais AA utilisaient les échéances des évaluations et ne mesurent pas une exécution de 24 h. Ne le tester qu’en second passage, sur des tâches de code réellement longues et avec un budget distinct.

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
| [Moonshot AI][kimi-pricing] | [Kimi K3.1 Pro][kimi-aa] | Max | 1 048 576 | 47 | 3,68 | 42,0 | 2 | 10 |
| [Moonshot AI][kimi-pricing] | Kimi K3.1 Pro Highspeed | Variante d’API | 1 048 576 | — | — | — | 4 | 20 |
| [Alibaba Cloud][qwen-max-api] | [Qwen4 Max][qwen-max-aa] | — | 1 000 000 | 43 | 3,27 | 18,3 | 1,50 | 4,50 |
| [QwenCloud][qwen-35b-api] | [Qwen4-35B-A3B][qwen-aa] | Xhigh | 1 000 000 | 25 | 0,55 | 28,3 | 0,06 | 0,36 |
| [DeepSeek][deepseek-api] | [DeepSeek V4 Pro 0813][deepseek-pro-aa] | Max | 1 M | 23 | 1,77 | 17,6 | 1,32 | 3,96 |
| [DeepSeek][deepseek-api] | [DeepSeek V4.1 Flash 1214][deepseek-updates] | — | 1 M | — | — | — | 0,30 | 1,20 |
| [Moonshot AI][kimi-pricing] | [Kimi K3][kimi-k3-aa] | Low | 1 048 576 | 17 | 2,37 | 15,1 | 3 | 15 |

Tarifs affichés : heures pleines pour DeepSeek, Singapour pour Alibaba Cloud et offre internationale pour QwenCloud.

- **Alibaba — privilégier le 35B pour le volume, Max si la qualité ne suffit pas.** [Qwen4 Max][qwen-max-api] et [Qwen4-35B-A3B][qwen-35b-api] acceptent texte, images et vidéo. Dans le relevé AA, le 35B est moins cher par tâche, mais plus lent à `Xhigh`. Tester dans la région de déploiement : le tarif de Max varie selon la région. Pour l’audio en entrée, Alibaba Cloud a aussi [ajouté Qwen3.8 Omni Flash à son catalogue global][alibaba-releases] le 7 décembre.
- **Moonshot AI — commencer par `kimi-k3.1-pro`.** Son [tarif unitaire][kimi-pricing] est inférieur à celui de `kimi-k3` ; le tableau ne compare pas les deux au même effort. Essayer `kimi-k3.1-pro-highspeed` si la latence compte : cette variante double les tarifs d’entrée hors cache, de sortie et d’écriture du cache, mais pas les lectures. Mesurer le surcoût sur le même lot. [Le retrait des K2][kimi-context] reste prévu d’ici fin décembre 2026 ; ils ne sont plus ouverts aux nouveaux comptes.
- **DeepSeek — rejouer le lot Flash malgré un identifiant inchangé.** Le 14 décembre, `deepseek-flash` est [passé de 1017 à 1214][deepseek-updates] à [tarif inchangé][deepseek-api]. Flash accepte les images, contrairement à Pro. Les 32 points et 0,60 USD/tâche mesurés par [AA sur 1017][deepseek-aa] ne sont pas reportés sur 1214, sans mesure AA comparable trouvée. [DeepSeek annonce][deepseek] 61,1 % contre 39,2 % pour 1017 sur Terminal-Bench 4.1 ; le résultat de 1214 a été obtenu dans Claude Code. Ce résultat éditeur ne remplace ni l’indice AA ni un essai dans l’agent cible. Les tarifs API sont divisés par deux en heures creuses.

**Poids publiés :**

- **Qwen4-35B-A3B** : [Apache-2.0][qwen], 35 milliards de paramètres dans le modèle de langage, dont 3 milliards actifs, hors embeddings n-gram et paramètres MTP. Plus volumineux que Ministral 3 14B ; l’indice disponible ne permet pas de trancher la qualité entre les deux.
- **Kimi K3.1 Pro** : [2 800 milliards de paramètres, dont 104 milliards actifs][kimi]. Sa [licence spécifique][kimi-license] prévoit un accord séparé pour certains exploitants de services d’inférence et une obligation d’affichage dans certains produits à grande échelle.
- **DeepSeek V4.1 Flash 1214** : [poids sous licence MIT][deepseek]. Dimensionner le déploiement à partir des fichiers de cette version, du cache et de la concurrence cible ; ne pas transposer les chiffres de 1017.

## Sources

Premier relevé le 6 décembre 2026 ; catalogues et mesures AA actualisés le 14 décembre 2026.

- Artificial Analysis : [Intelligence Index v5.0.2][index], [méthode et pondération][aa-method], [analyse de la sortie GPT-6.3 Astra][openai-aa].
- Profils Artificial Analysis : [Fable][fable-aa], [Astra 6.3][astra-aa], [Astra 6.2][astra-62-aa], [Neon][neon-aa], [Carbon][carbon-aa], [Hydrogen][hydrogen-aa], [Opus][opus-aa], [Sol][sol-aa], [Sonnet][sonnet-aa], [Haiku][haiku-aa], [Flash-Lite][flash-aa], [Kimi K3.1 Pro][kimi-aa], [Kimi K3][kimi-k3-aa], [DeepSeek Flash 1017][deepseek-aa], [DeepSeek Pro][deepseek-pro-aa], [Qwen4 Max][qwen-max-aa] et [Qwen4-35B-A3B][qwen-aa].
- Tarifs et fiches éditeurs : [gamme Claude][claude-models], [tarifs Anthropic][anthropic-pricing] et [annonce Fable][fable-launch] ; OpenAI [Astra 6.3][astra], [Sol 6.2][sol] et [Persistent reasoning][persistent] ; Google [Neon][neon], [Carbon][carbon-api], [Hydrogen][hydrogen], [tarifs Gemini API][google-pricing] et [notes de version Gemini API][google-changelog].
- API asiatiques : [modèles et tarifs DeepSeek][deepseek-api], [mise à jour Flash 1214][deepseek-updates], [sorties Alibaba Cloud Model Studio][alibaba-releases], [Qwen4 Max sur Alibaba Cloud Model Studio][qwen-max-api] et [Qwen4-35B-A3B sur QwenCloud][qwen-35b-api].
- Moonshot AI : [tarifs API standard et Highspeed][kimi-pricing], [contexte et retrait des modèles K2][kimi-context].
- Vals AI : [Terminal-Bench 4.0 et méthodologie][terminal].
- Artefacts éditeurs : [Kimi K3.1 Pro][kimi] et [sa licence][kimi-license], [DeepSeek V4.1 Flash 1214][deepseek], [Qwen4-35B-A3B][qwen].
- Mistral : fiches officielles [Large 4][mistral-large], [Small 4][mistral-small], [Ministral 3 14B][ministral], [Medium 3.5][mistral-medium], [Devstral 2][devstral] et [Codestral 25.08][codestral] ; mesures AA [Large 4][mistral-large-aa], [Small 4][mistral-small-aa], [Ministral 3 14B][ministral-aa].
- Artefacts Mistral : [Large 4][mistral-large-weights] et [sa licence][large-license], [poids Small 4][mistral-small-weights] et [Ministral 3 14B Instruct][ministral-weights], [licence Medium 3.5][medium-license].

[index]: https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index
[aa-method]: https://artificialanalysis.ai/methodology/intelligence-benchmarking
[sonnet-aa]: https://artificialanalysis.ai/models/claude-sonnet-5-5
[openai-aa]: https://artificialanalysis.ai/articles/gpt-6-3-astra-new-number-two-intelligence
[fable-aa]: https://artificialanalysis.ai/models/claude-fable-5-2
[astra-aa]: https://artificialanalysis.ai/models/gpt-6-3-astra
[astra-62-aa]: https://artificialanalysis.ai/models/gpt-6-2-astra
[neon-aa]: https://artificialanalysis.ai/models/gemini-4-neon
[carbon-aa]: https://artificialanalysis.ai/models/gemini-4-carbon
[hydrogen-aa]: https://artificialanalysis.ai/models/gemini-4-hydrogen
[opus-aa]: https://artificialanalysis.ai/models/claude-opus-5-5
[sol-aa]: https://artificialanalysis.ai/models/gpt-6-2-sol
[haiku-aa]: https://artificialanalysis.ai/models/claude-haiku-5-5
[flash-aa]: https://artificialanalysis.ai/models/gemini-3-5-flash-lite
[kimi-aa]: https://artificialanalysis.ai/models/kimi-k3-1-pro
[deepseek-aa]: https://artificialanalysis.ai/models/deepseek-v4-1-flash-1017
[qwen-aa]: https://artificialanalysis.ai/models/qwen4-35b-a3b
[anthropic-pricing]: https://platform.claude.com/docs/en/about-claude/pricing
[fable-launch]: https://www.anthropic.com/claude-fable-and-mythos-5-2
[astra]: https://developers.openai.com/api/docs/models/gpt-6.3-astra
[persistent]: https://developers.openai.com/api/docs/guides/persistent-reasoning
[sol]: https://developers.openai.com/api/docs/models/gpt-6.2-sol
[neon]: https://aistudio.google.com/docs/models/gemini-4-neon
[hydrogen]: https://aistudio.google.com/docs/models/gemini-4-hydrogen
[google-changelog]: https://aistudio.google.com/docs/changelog
[google-pricing]: https://aistudio.google.com/docs/pricing
[terminal]: https://www.vals.ai/benchmarks/terminal-bench-4
[kimi]: https://huggingface.co/moonshotai/Kimi-K3.1-Pro
[kimi-license]: https://huggingface.co/moonshotai/Kimi-K3.1-Pro/blob/main/LICENSE
[deepseek]: https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214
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
[deepseek-updates]: https://api-docs.deepseek.com/updates/
[alibaba-releases]: https://www.alibabacloud.com/help/en/model-studio/newly-released-models
[deepseek-pro-aa]: https://artificialanalysis.ai/models/deepseek-v4-pro
[qwen-max-aa]: https://artificialanalysis.ai/models/qwen4-max
[qwen-max-api]: https://www.alibabacloud.com/help/en/model-studio/qwen4-max
[qwen-35b-api]: https://docs.qwencloud.com/models/qwen4-35b-a3b
[kimi-pricing]: https://www.kimi.ai/resources/kimi-k3-1-pro-pricing
[kimi-k3-aa]: https://artificialanalysis.ai/models/kimi-k3
[claude-models]: https://platform.claude.com/docs/en/models/overview
[carbon-api]: https://aistudio.google.com/docs/models/gemini-4-carbon
[kimi-context]: https://platform.moonshot.ai/docs/pricing

