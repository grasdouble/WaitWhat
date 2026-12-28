---
sourceId: context-window
title: "Context window : définition, limites et taille à utiliser"
description: Définir la context window d’un LLM, vérifier si Anthropic recommande de ne pas exploiter le 1M et choisir une politique de compaction pour les agents de code.
created: 2026-12-27T02:57:05Z
updated: 2026-12-27T03:07:03Z
primaryTheme: context-engineering
secondaryThemes:
  - Agents de code
  - Modèles IA
sourceFingerprint: 7025902cf20dc34835cd7a8b2297a1105f19ec07f1f8b8821e07f54354222d72
---

**Question.** Qu’est-ce que la context window d’un LLM, et faut-il exploiter tout le 1M de tokens annoncé par les modèles récents ?

**Décision à éclairer.** Quelle taille de contexte et quelle politique de compaction adopter pour des agents de code ?

**Affirmation vérifiée.** « Anthropic recommande d’utiliser une context window réduite plutôt que le 1M complet. »

## Verdict : partiellement confirmé

**C’est vrai pour Claude Code, depuis décembre 2026.** Les modèles conservent leur fenêtre de 1M, mais Claude Code résume désormais la conversation bien avant de la remplir. La [documentation officielle](https://code.claude.com/docs/en/model-config#compaction-near-400k-on-a-1m-model) décrit ce réglage, nommé `auto`, et le recommande :

> By default, your session uses `auto`, an auto-compact window that Anthropic tunes per model for the best cost and performance. On current models with a native 1M context window, `auto` is 400K […]. Your later requests are smaller when compaction runs sooner, so long sessions use fewer tokens.
>
> `auto` is the recommended setting, so you can keep working as you are.

**Ce n’est pas une recommandation générale.** Aucune source officielle consultée ne conseille de choisir un modèle à fenêtre plus petite, ni ne fixe 400K comme plafond pour l’API ou claude.ai. Le conseil commun à toutes les surfaces porte sur le contenu : ne garder que les tokens utiles.

**La raison avancée est d’abord le coût.** Le message affiché par Claude Code dit « to lower the cost of long sessions ». La baisse de qualité dans les longs contextes est reconnue ailleurs par Anthropic, mais aucune mesure publiée trouvée ne montre un seuil de qualité à 400K.

**Recommandation.** Garder `auto` dans Claude Code, repartir d’une session neuve à chaque tâche et réserver le 1M aux travaux qui ont besoin de tout voir simultanément. Les exceptions figurent dans [Quelle politique adopter](#quelle-politique-adopter).

## Qu’est-ce que la context window ?

La context window est tout le texte que le modèle peut consulter pour produire une réponse, **réponse comprise**. Anthropic la compare à une « working memory », distincte du corpus d’entraînement ([documentation API](https://platform.claude.com/docs/en/build-with-claude/context-windows)). Elle se mesure en tokens, des fragments de texte. Avec le tokenizer apparu avec Opus 4.7, 1M de tokens représente environ 555 000 mots, contre 750 000 pour les modèles antérieurs ([modèles](https://platform.claude.com/docs/en/models/overview)).

```mermaid
flowchart LR
    subgraph IN["Entrée renvoyée à chaque requête"]
        S["System prompt et instructions"]
        T["Définitions de tools"]
        H["Historique et tool results"]
        K["Thinking antérieur, selon le modèle"]
    end
    subgraph OUT["Sortie de la requête"]
        R["Thinking et réponse"]
    end
    IN --> W["Context window : entrée + sortie"]
    OUT --> W
    R -->|"rejoint l’historique"| H
    M["Mémoire externe : fichiers, notes"] -.->|"seulement si relue"| H
    P["Prompt caching"] -.->|"réduit le prix, pas la place"| IN
```

*Ce qui occupe la fenêtre d’un modèle Claude, d’après la [documentation API](https://platform.claude.com/docs/en/build-with-claude/context-windows).*

| À ne pas confondre | Différence |
|---|---|
| **Max output** | Plafond de la réponse, inclus dans la fenêtre. Opus 5.6 : 1M de contexte, 128K de sortie maximum sur l’API synchrone ([modèles](https://platform.claude.com/docs/en/models/overview)). |
| **Connaissances d’entraînement** | Présentes dans le modèle, sans occuper la fenêtre. Leur date limite n’a aucun lien avec sa taille. |
| **Mémoire** | Fichiers conservés hors de la fenêtre et relus au besoin ([memory tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool)). |
| **Prompt caching** | Le contenu en cache coûte moins cher, mais occupe toujours la fenêtre : le cache « changes what you pay for those tokens, not whether they count » ([documentation API](https://platform.claude.com/docs/en/build-with-claude/context-windows)). |
| **Auto-compact window** | Réglage de Claude Code qui fixe le moment du résumé. Le modèle garde sa fenêtre de 1M. |

Si l’entrée seule dépasse la fenêtre, l’API Claude renvoie une erreur 400. Si la limite est atteinte pendant la génération, les modèles Claude 4.5 et suivants s’arrêtent avec `model_context_window_exceeded` ([documentation API](https://platform.claude.com/docs/en/build-with-claude/context-windows#context-window-overflow-behavior)).

## Ce qu’Anthropic a dit, et quand

| Date | Source et portée | Citation | Nature |
|---|---|---|---|
| 29 sept. 2025 | [Blog d’ingénierie](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents), équipe Applied AI ; agents en général | « find the smallest set of high-signal tokens that maximize the likelihood of your desired outcome » | Principe officiel, sans taille |
| 13 mars 2026 | [Annonce du 1M](https://claude.com/blog/1m-context-ga) ; Opus 4.6 et Sonnet 4.6, API et Claude Code | « The engineering work, lossy summarization, and context clearing that long-context work previously required are no longer needed. » | Annonce produit, **favorable au 1M** |
| 15 avril 2026 | [Guide des sessions](https://claude.com/resources/articles/using-claude-code-session-management-and-1m-context), Thariq Shihipar ; Claude Code | « using context has a slight impact on performance, which is often called context rot » | Guide officiel, sans seuil |
| 16 avril 2026 | [Post X](https://x.com/trq212/status/2044653085415604473) de Thariq Shihipar, alors membre de l’équipe Claude Code | « You can also set your autocompact threshold yourself and effectively lower your context window if you'd prefer. For example, 400k context is a good compromise » | **Suggestion individuelle** |
| 14 août 2026 | [Guide d’optimisation](https://claude.com/resources/articles/maximizing-the-value-of-your-claude-code-sessions), Lydia Hallie ; Claude Code | « if you're on a 1M model and would rather have the auto-compact safety net where it used to be, /autocompact 200k puts it back » | Option proposée |
| 1<sup>er</sup> déc. 2026 | [Changelog](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md), Claude Code 2.1.334 | « Changed auto-compact's per-model auto setting to near 400K on most current 1M models, `-p` and SDK runs too (rolling out […]) » | **Réglage par défaut**, déployé progressivement |
| 2 déc. 2026 | [Post X](https://x.com/lydiahallie/status/2127937350835806672) de Lydia Hallie, équipe Claude Code | « This should help with your usage if you run longer sessions. You can still keep the full 1M window » | Annonce du défaut |
| Consultée le 27 déc. 2026 | [Documentation Claude Code](https://code.claude.com/docs/en/model-config#compaction-near-400k-on-a-1m-model), page non datée | « `auto` is the recommended setting » | **Recommandation officielle** |

Trois évolutions comptent :

- **Le discours a changé.** L’annonce de mars présentait la compaction comme devenue inutile. En septembre, Claude Code [allait encore](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md) jusqu’à la limite du 1M (version 2.1.260). Le défaut est passé à 400K en décembre.
- **Les modèles sortis depuis n’ont pas inversé ce choix.** Opus 5.6 et Sonnet 5.6 (version 2.1.354, 21 décembre) restent concernés. Anthropic [précise toutefois](https://code.claude.com/docs/en/model-config#compaction-near-400k-on-a-1m-model) qu’il « continues to evaluate `auto` for future models and can set a different window ».
- **La gestion agressive n’est plus conseillée non plus.** Les [best practices](https://code.claude.com/docs/en/best-practices#what-you-can-stop-doing) classent « The context window is your main constraint, manage it aggressively » parmi les anciens conseils. Elles gardent `/clear` entre deux tâches, « because a focused context gets you better answers and costs less ».

**Le chiffre « 300-400k ».** Des [reprises tierces](https://howborisusesclaudecode.com/) situent le début du context rot vers 300 000 à 400 000 tokens et l’attribuent à l’article X de Thariq Shihipar. Cet article n’était lisible que par extrait de moteur de recherche. L’extrait ajoute « highly dependent on the task- not a fast rule » ; la version publiée par Anthropic ne contient pas le chiffre. Il ne faut donc pas en faire un seuil officiel.

### Portée exacte selon le produit

| Surface | Comportement documenté |
|---|---|
| **Claude Code** | Auto-compact à 400K sur Fable, Sonnet 5+, Haiku 5.5 et Opus 4.7+, déclenché vers 367K. Avec `/autocompact 1M`, vers 967K. [Exceptions](https://code.claude.com/docs/en/model-config#sessions-that-run-past-400k-on-auto) : versions antérieures à 2.1.334, certaines tâches planifiées, reprise d’une session déjà au-delà de 400K, ou plus de 180K environ d’instructions et de tools. |
| **API Claude** | 1M sur les modèles actuels, sans compaction imposée. La [compaction à un seuil](https://platform.claude.com/docs/en/build-with-claude/compaction-threshold), à activer en bêta, démarre par défaut à 150K. C’est un défaut technique, pas un conseil de taille. |
| **claude.ai, plans payants** | [1M, 500K ou 200K](https://support.claude.com/en/articles/8606394-how-large-is-the-context-window-on-paid-claude-plans) selon le modèle et le produit. Ce sont des limites, non des recommandations. |

## Le context rot : ce que montrent les preuves

**Établi : une grande fenêtre n’est pas exploitée uniformément.**

- [Lost in the Middle](https://arxiv.org/abs/2307.03172) (2023) observe de meilleurs résultats quand l’information est au début ou à la fin du contexte, et une baisse nette au milieu.
- [NoLiMa](https://arxiv.org/abs/2502.05167) (2025) retire les correspondances littérales entre question et réponse. À 32K, 11 des 13 modèles testés tombent sous 50 % de leur score en contexte court.
- [Chroma](https://www.trychroma.com/research/context-rot) (juillet 2025) teste 18 modèles. Leur fiabilité baisse quand l’entrée s’allonge, surtout avec des informations proches mais trompeuses. En revanche, la position n’a pas d’effet notable dans son test de recherche d’information : le « milieu perdu » n’est pas une loi universelle.

**Établi : les résultats varient selon le modèle.** Dans la [system card d’Opus 4.6](https://assets.claude.com/6a5fa276ac68b9aeb0c8b6af5fa36326e0e166dd.pdf) (tableau 2.18.A), Opus 4.6 obtient 91,9 sur la variante 256K de MRCR v2 à 8 éléments, contre 10,8 pour Sonnet 4.5. Sur la variante 1M, Opus 4.6 obtient 78,3. Les deux variantes utilisent des problèmes différents : cet écart ne mesure pas à lui seul l’effet de la longueur. Anthropic précise aussi que le résultat 1M n’est pas reproductible par l’API publique, car certains problèmes dépassent sa limite ; le score sur ceux qui y tiennent reste à moins d’un point.

**Non établi : un point de rupture à 400K pour les modèles actuels.** Les études ci-dessus portent sur des modèles plus anciens et souvent sur des tâches synthétiques. Anthropic décrit « a performance gradient rather than a hard cliff » ([blog d’ingénierie](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)).

**Un autre risque : arriver au bout sans le savoir.** Dans la [system card d’Opus 5.6](https://www.anthropic.com/document/claude-opus-5-6-sonnet-5-6-system-card) (section 8.10), ProgramBench donne une seule fenêtre de 1M. Opus 5.6 l’épuise avant de rendre son travail dans 52 % des tâches et obtient 78,6 %. Quand le programme affiche les tokens restants, il atteint 95,4 %. Ce résultat montre l’intérêt de connaître son budget ; il ne mesure pas le context rot.

### Compacter a aussi un coût

La compaction remplace l’historique par un résumé et peut perdre des détails.

- [Benchmarks Are Surprisingly Compaction-Friendly](https://arxiv.org/abs/2610.31778) (prépublication, 2026) fait varier le seuil de 160K à 380K dans OpenCode. Le score d’Opus 4.6 et de GPT-5.4 ne change pas de façon mesurable. Sur ProgramBench, le premier résumé perd pourtant environ un tiers des règles anti-triche. Dans des sessions réelles, les consignes de méthode et les interdictions disparaissent environ six fois plus que les spécifications.
- L’étude **ne teste pas** de seuil proche de 1M : elle ne prouve pas que 400K vaut mieux que 1M.
- [Beyond Token Savings](https://arxiv.org/abs/2609.32961) (prépublication, 2026) trouve que des politiques utilisant environ trois fois moins de tokens peuvent être 20 à 80 % plus lentes que l’agent sans compression. Ce résultat concerne Qwen, un modèle à poids ouverts, sur Terminal-Bench 1.0.

**Retour de terrain, non reproduit.** Un ingénieur de Fin rapporte des [tests A/B sur plus de 700 utilisateurs de Claude Code](https://x.com/brian_scanlan/status/2128059784196997587) : passer de 320K à 500K coûte 10 % de plus et divise par deux les compactions, « 400k seemed to be a sweet spot ». Le protocole n’est pas publié. À l’inverse, un client cité dans l’[annonce du 1M](https://claude.com/blog/1m-context-ga) dit consommer moins de tokens après être passé de 200K à 500K. Un seuil trop bas n’est donc pas toujours économique.

## Coût, cache, limites et latence

Un agent renvoie toute la conversation à chaque requête. La taille du contexte se paie donc à chaque appel d’outil, même quand rien de nouveau n’y figure.

Les [tarifs API](https://platform.claude.com/docs/en/about-claude/pricing) d’Opus 5.6 sont de 4 $ par million de tokens en entrée, 5 $ en écriture de cache de 5 minutes, 8 $ en écriture de cache d’une heure, 0,20 $ en lecture de cache et 20 $ en sortie. Le prix unitaire ne change pas jusqu’à 1M. Le calcul suivant s’en déduit :

| Contexte renvoyé | Cache actif, par requête | Cache expiré, réécrit pour 5 minutes | Cache expiré, réécrit pour une heure |
|---:|---:|---:|---:|
| 200K | 0,04 $ | 1,00 $ | 1,60 $ |
| 367K | 0,07 $ | 1,84 $ | 2,94 $ |
| 967K | 0,19 $ | 4,84 $ | 7,74 $ |

*Calcul propre à cette étude, hors nouveaux tokens et sortie. Sonnet 5.6 coûte moitié moins.*

- **Haiku 5.5 est l’exception.** Au-delà de 100K tokens en entrée, cache compris, [toute la requête est facturée cinq fois plus cher](https://platform.claude.com/docs/en/about-claude/pricing#long-context-pricing). Le seuil `auto` de 400K dépasse largement ce palier.
- **Le cache expire.** Dans Claude Code, il dure [une heure avec un abonnement et cinq minutes avec une clé API](https://code.claude.com/docs/en/prompt-caching#which-ttl-each-request-gets) par défaut. Mieux vaut compacter avant une longue pause qu’après.
- **Compacter casse le cache de la conversation**, alors que `/rewind` revient à un préfixe déjà en cache ([documentation](https://code.claude.com/docs/en/prompt-caching#compacting-the-conversation)).
- **Limites de débit.** Sur l’API, les lectures de cache [ne comptent pas](https://platform.claude.com/docs/en/api/rate-limits#cache-aware-itpm) dans les tokens d’entrée par minute par défaut. Avec un abonnement, elles [entament tout de même le quota](https://claude.com/resources/articles/maximizing-the-value-of-your-claude-code-sessions).
- **Latence.** Google indique qu’une requête plus longue a [généralement un délai de premier token plus élevé](https://ai.google.dev/gemini-api/docs/long-context). Aucune mesure officielle par taille de contexte n’a été trouvée pour Claude.

## Que disent OpenAI et Google ?

| | Position documentée | Incitation à rester sous le maximum |
|---|---|---|
| **OpenAI** | Codex utilise par défaut [272K pour GPT-6.3 Astra et 500K pour GPT-6.2 Sol](https://developers.openai.com/codex/models), configurables jusqu’à 872K. | Au-delà de 272K en entrée, [toute la requête](https://developers.openai.com/api/docs/pricing) passe au tarif long : entrée × 2, sortie × 1,5. |
| **Google** | La documentation invite à fournir [toutes les informations pertinentes d’emblée](https://ai.google.dev/gemini-api/docs/long-context), tout en disant : « if you don't need tokens to be passed to the model, it is best to avoid passing them ». Elle signale une précision moindre quand il faut retrouver plusieurs éléments. | Gemini CLI [compresse par défaut à 50 %](https://github.com/google-gemini/gemini-cli/blob/main/docs/reference/configuration.md) du contexte. Gemini 3.1 Pro Preview coûte [plus cher au-delà de 200K](https://ai.google.dev/gemini-api/docs/pricing). |

Les trois fournisseurs vendent une grande fenêtre, mais leurs agents de code n’en utilisent qu’une partie par défaut. Ces réglages relèvent du produit et du prix ; ils ne prouvent pas une limite commune de qualité.

## La compaction évite-t-elle le milieu d’une tâche ?

**Non, aucune garantie de ce type n’est documentée.** `auto` choisit une taille, pas un bon moment. La [documentation](https://code.claude.com/docs/en/prompt-caching#compacting-the-conversation) conseille même de compacter soi-même « at a natural break in your work, such as between tasks, instead of waiting for auto-compaction to trigger mid-task ».

### Comment le seuil est choisi

- **La valeur est réglée par Anthropic**, « per model for the best cost and performance » ([documentation](https://code.claude.com/docs/en/model-config#compaction-near-400k-on-a-1m-model)). Ni la méthode ni les résultats n’ont été trouvés. Le chiffre n’est donc pas présenté comme arbitraire, mais sa justification n’est pas vérifiable.
- **Aujourd’hui, c’est le même nombre partout** : 400K pour tous les modèles actuels à fenêtre native de 1M, y compris Haiku 5.5, dont le tarif change pourtant à 100K.
- **Il s’ajuste à la taille, pas à la tâche.** Au-delà d’environ 180K tokens d’instructions et de tools, la fenêtre est [relevée pour la conversation](https://code.claude.com/docs/en/model-config#sessions-that-run-past-400k-on-auto), car une fenêtre plus petite « can refill right after each compaction ».

### Quand elle se déclenche

| Constat | Niveau de preuve |
|---|---|
| Le critère décrit est le remplissage : la compaction arrive quand la conversation [approche de la fenêtre configurée](https://code.claude.com/docs/en/how-claude-code-works#when-context-fills-up). Les [types publics des mods](https://github.com/anthropics/claude-code/blob/main/mods/types/claude-code.d.ts) définissent aussi `auto` par la taille : « the engine at its threshold or on a prompt too long ». | Documenté |
| Elle peut survenir **pendant un tour**, donc entre deux étapes d’un même travail. La [page des erreurs](https://code.claude.com/docs/en/errors) évoque le cas où « Claude Code compacted the conversation mid-turn » ; le [changelog](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md) aussi. | Documenté |
| Sur 224 compactions relevées par un utilisateur, 84,8 % arrivent après au moins 11 messages de Claude depuis la dernière saisie humaine ([issue #77509](https://github.com/anthropics/claude-code/issues/77509), août 2026). | Témoignage : une seule machine, usage intensif de subagents, avant le passage à 400K |
| La demande d’attendre la fin du tour ([issue #90323](https://github.com/anthropics/claude-code/issues/90323)) a été fermée en « not planned » par un robot, pour inactivité. | Observé ; ne vaut pas refus d’Anthropic |
| Le binaire local 2.1.352 contient des noms comme `tengu_turn_end_compaction_point` et `tengu_auto_compact_after_turn`. | Indice faible : le code n’est pas lisible, leur rôle et leur activation sont inconnus |

Le dernier indice interdit d’affirmer qu’aucune logique de fin de tour n’existe ou n’est à l’essai. De plus, une fin de tour n’est pas une fin de tâche. L’instant exact du contrôle dans la boucle de Claude Code n’est pas documenté. **Hypothèse :** il a lieu entre deux requêtes au modèle, une fois les tool results reçus.

L’API est plus explicite. La [compaction à un seuil](https://platform.claude.com/docs/en/build-with-claude/compaction-threshold#server-tools) n’accepte qu’un déclencheur en tokens ; avec les server tools, il est vérifié « at the start of each sampling iteration ». La [compaction à la demande](https://platform.claude.com/docs/en/build-with-claude/compaction-on-demand#when-to-compact) laisse l’application choisir, après un tour terminé. `pause_after_compaction` permet de réinsérer les derniers messages, mais ne retarde pas le déclenchement. Quant au décompte de tokens restants, la [context awareness](https://platform.claude.com/docs/en/build-with-claude/context-windows#context-awareness) automatique ne concerne que Sonnet 4.5 et Haiku 4.5. Les [task budgets](https://platform.claude.com/docs/en/build-with-claude/task-budgets), en bêta, aident le modèle à doser son travail ; ils ne planifient pas la compaction.

### Ce qui réduit les dégâts

- **Résumé préparé en arrière-plan.** [`precomputeCompactionEnabled`](https://code.claude.com/docs/en/settings-reference#precomputecompactionenabled) réduit l’attente. La documentation ne promet ni meilleur résumé ni meilleur moment. Actif par défaut sur Pro, Max, Ultra et Team, dans certaines sessions.
- **Compaction au repos.** [`idleCompaction`](https://code.claude.com/docs/en/settings-reference#idlecompaction) agit après environ une heure d’inactivité, dès 200K tokens et avec le cache d’une heure. Elle vise le coût ; une pause peut tomber au milieu d’une tâche.
- **Rechargement.** Le `CLAUDE.md` racine, l’auto memory et le plan écrit en plan mode sont [relus depuis le disque](https://code.claude.com/docs/en/context-window#what-survives-compaction). Pour les fichiers modifiés, Claude ne reçoit que cinq chemins au plus.

Le risque demeure : selon le [guide des sessions](https://claude.com/resources/articles/using-claude-code-session-management-and-1m-context), « bad compacts can happen when the model can’t predict the direction your work is going ». Il ajoute que, à cause du context rot, le modèle est alors « at its least intelligent point ».

### Garder la main sur le moment

1. **Compacter à chaque jalon**, tests passés et avant une nouvelle étape longue : `/compact garde le plan, les décisions et les tests restants`. C’est le moyen le plus simple ; `/context` montre la place restante. Pour garder les derniers échanges intacts, choisir un message dans `/rewind`, puis [« Summarize up to here »](https://code.claude.com/docs/en/checkpointing#rewind-and-summarize).
2. **Tenir un fichier de plan** avec l’étape en cours, les décisions et les interdictions. Une compaction imprévue devient alors récupérable.
3. **Guider le résumé automatique** par une section « Compact instructions » dans `CLAUDE.md`, ou par un hook `PreCompact` : son stdout [devient une consigne de résumé](https://code.claude.com/docs/en/hooks#precompact-output). Un hook `SessionStart` avec le matcher `compact` peut [réinjecter l’état](https://code.claude.com/docs/en/hooks-guide#re-inject-context-after-compaction) ensuite.
4. **Bloquer seulement pour une courte phase critique.** Un hook `PreCompact` avec `"matcher": "auto"` qui sort avec le code 2 [fait sauter la compaction préventive](https://code.claude.com/docs/en/hooks#precompact), et la conversation continue. Sans ce matcher, il bloque aussi `/compact`. `auto` couvre également la compaction au repos. Aucune reprogrammation en fin de tâche n’est documentée. Si l’API a déjà refusé la requête pour dépassement, le blocage fait échouer cette requête.
5. **Relever la fenêtre pour une tâche indivisible** avec `/autocompact 1M`, puis revenir à `auto`. Désactiver l’auto-compact oblige à surveiller soi-même la limite.
6. **Automatiser en fin de tour avec un mod** (piste non testée). `$.session.compact({ instructions })` compacte « between turns » et échoue si un tour est en cours ([types des mods](https://github.com/anthropics/claude-code/blob/main/mods/types/claude-code.d.ts)). Un hook `turn.complete` peut l’appeler après avoir écarté les subagents (`e.agentId`) et comparé `context.tokens` à un seuil, par exemple 300K. Ne pas reprendre tel quel l’exemple à 85 % des types : `percent` se rapporte à la fenêtre du modèle, soit 850K sur 1M, bien après le déclenchement vers 367K. Une fin de tour reste distincte d’une fin de tâche, et un utilisateur signale qu’une compaction bloquée [ne peut pas être interrompue par le mod](https://github.com/anthropics/claude-code/issues/120661).

## Quelle politique adopter

```mermaid
flowchart TD
    A["Nouvelle demande"] --> B{"Même tâche ?"}
    B -->|Non| C["/clear : session neuve"]
    B -->|Oui| D{"Beaucoup de sortie, dont seule la conclusion compte ?"}
    D -->|Oui| E["Subagent"]
    D -->|Non| F{"Mauvaise piste ?"}
    F -->|Oui| G["/rewind"]
    F -->|Non| H{"Fin d’étape ou longue pause ?"}
    H -->|Oui| I["/compact avec consigne"]
    H -->|Non| J["Continuer ; auto-compact vers 367K"]
```

*Politique proposée pour Claude Code, à partir du [guide des sessions](https://claude.com/resources/articles/using-claude-code-session-management-and-1m-context) et du réglage `auto`.*

| Situation | Réglage conseillé |
|---|---|
| **Développement courant**, modèle 1M | `auto` (400K), sans surcharge |
| **Besoin de relier des éléments dispersés** : audit transversal, gros diff, longue migration dont l’historique reste utile | `/autocompact 1M` pour cette tâche, puis `/autocompact auto` |
| **Budget serré ou tâches courtes** | Essayer `/autocompact 200k` ; surveiller les relectures de fichiers et les oublis |
| **Haiku 5.5 à fort volume** | `/autocompact 100k`, pour viser le tarif de base ; vérifier l’usage réel |
| **Passerelle limitée à 200K** | `CLAUDE_CODE_AUTO_COMPACT_WINDOW=200000` |
| **Agent maison sur l’API** | Choisir un seuil explicite. Anthropic conseille la [compaction à la demande](https://platform.claude.com/docs/en/build-with-claude/compaction) quand elle est disponible. |

Les valeurs 100K et 200K sont des points de départ de cette étude, pas des recommandations d’Anthropic. `CLAUDE_CODE_DISABLE_1M_CONTEXT=1` impose une fenêtre de 200K : à réserver à une contrainte stricte.

Deux précautions valent quel que soit le seuil :

- **Placer les règles hors de la conversation.** Le `CLAUDE.md` racine est [relu après compaction](https://code.claude.com/docs/en/context-window#what-survives-compaction). Une interdiction critique doit devenir un hook ou une règle de permission.
- **Écrire l’état utile dans des fichiers** : plan, décisions, tests restants. Sur l’API, le memory tool joue ce rôle. Le [context editing](https://platform.claude.com/docs/en/build-with-claude/context-editing) retire les anciens tool results, au prix d’une invalidation partielle du cache.

## La plus petite expérience utile

1. **Vérifier que la question se pose.** Relever la taille maximale du contexte sur une semaine de sessions. Si presque aucune ne dépasse 367K, 400K et 1M se comportent de la même façon : garder `auto`.
2. **Sinon, comparer sur trois tâches réelles longues.** Partir du même commit et lancer chaque tâche trois fois à 400K et trois fois à 1M, avec le même modèle et le même effort. Donner au départ, dans la conversation, une interdiction vérifiable.
3. **Mesurer** les tests réussis, le respect de l’interdiction, le coût total, la durée et le nombre de compactions.

**Ce qui changerait la recommandation :** passer à 1M si 400K fait échouer des tâches ou oublier l’interdiction de façon répétée, pour un surcoût acceptable. Essayer 200K si la qualité reste identique et que le coût total baisse. Dix-huit exécutions ne détectent que de gros écarts.

## Incertitudes

- **Effet propre du seuil.** Aucune comparaison publique trouvée n’oppose 400K à 1M sur Opus 5.6 ou Sonnet 5.6, à qualité et coût mesurés.
- **Données internes d’Anthropic.** L’expression « best cost and performance » n’est accompagnée d’aucun résultat publié dans les pages consultées.
- **Stabilité.** `auto` peut changer avec un modèle ou une version. Le changelog de la version 2.1.334 annonçait un déploiement progressif : le défaut a pu ne pas atteindre tous les comptes. Lancer `/autocompact` sans valeur affiche le réglage actif.
- **Moment de la compaction.** Aucune détection de fin de tâche n’est documentée, mais son absence n’est pas prouvée : le code de Claude Code n’est pas lisible et certains réglages viennent du serveur.
- **Aucun essai réalisé ici.** Les comportements décrits viennent de la documentation, non d’une observation directe. Seules des chaînes de texte du binaire 2.1.352 ont été inspectées, sans lancer de session.

## Sources

Consultées le 27 décembre 2026. Dernière version de Claude Code au changelog : 2.1.358. Modèles Claude de référence : Opus 5.6, Sonnet 5.6, Haiku 5.5 et Fable 5.2. Les posts X ont été vérifiés par le service d’intégration officiel de X, sauf l’article X signalé dans le texte.

- Anthropic, API : [context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows), [modèles](https://platform.claude.com/docs/en/models/overview), [tarifs](https://platform.claude.com/docs/en/about-claude/pricing), [rate limits](https://platform.claude.com/docs/en/api/rate-limits), [compaction](https://platform.claude.com/docs/en/build-with-claude/compaction), [compaction à un seuil](https://platform.claude.com/docs/en/build-with-claude/compaction-threshold), [compaction à la demande](https://platform.claude.com/docs/en/build-with-claude/compaction-on-demand), [context editing](https://platform.claude.com/docs/en/build-with-claude/context-editing), [task budgets](https://platform.claude.com/docs/en/build-with-claude/task-budgets) et [memory tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool).
- Anthropic, Claude Code : [configuration des modèles](https://code.claude.com/docs/en/model-config), [context window](https://code.claude.com/docs/en/context-window), [prompt caching](https://code.claude.com/docs/en/prompt-caching), [best practices](https://code.claude.com/docs/en/best-practices), [fonctionnement](https://code.claude.com/docs/en/how-claude-code-works), [référence des réglages](https://code.claude.com/docs/en/settings-reference), [hooks](https://code.claude.com/docs/en/hooks), [guide des hooks](https://code.claude.com/docs/en/hooks-guide), [erreurs](https://code.claude.com/docs/en/errors), [checkpointing](https://code.claude.com/docs/en/checkpointing), [types des mods](https://github.com/anthropics/claude-code/blob/main/mods/types/claude-code.d.ts) et [changelog](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md), daté par les [publications npm](https://registry.npmjs.org/@anthropic-ai/claude-code).
- Anthropic, claude.ai : [context window des plans payants](https://support.claude.com/en/articles/8606394-how-large-is-the-context-window-on-paid-claude-plans).
- Anthropic, articles : [context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents), [disponibilité du 1M](https://claude.com/blog/1m-context-ga), [sessions et 1M](https://claude.com/resources/articles/using-claude-code-session-management-and-1m-context) et [optimisation des sessions](https://claude.com/resources/articles/maximizing-the-value-of-your-claude-code-sessions).
- Anthropic, system cards : [Opus 4.6](https://assets.claude.com/6a5fa276ac68b9aeb0c8b6af5fa36326e0e166dd.pdf) et [Opus 5.6 et Sonnet 5.6](https://www.anthropic.com/document/claude-opus-5-6-sonnet-5-6-system-card).
- Témoignages d’utilisateurs sur GitHub : [issue #77509](https://github.com/anthropics/claude-code/issues/77509), [issue #90323](https://github.com/anthropics/claude-code/issues/90323) et [issue #120661](https://github.com/anthropics/claude-code/issues/120661).
- Posts identifiés : [Thariq Shihipar](https://x.com/trq212/status/2044653085415604473), [Lydia Hallie](https://x.com/lydiahallie/status/2127937350835806672) et [Brian Scanlan](https://x.com/brian_scanlan/status/2128059784196997587).
- OpenAI : [modèles Codex](https://developers.openai.com/codex/models) et [tarifs API](https://developers.openai.com/api/docs/pricing).
- Google : [long context](https://ai.google.dev/gemini-api/docs/long-context), [tarifs Gemini](https://ai.google.dev/gemini-api/docs/pricing) et [configuration de Gemini CLI](https://github.com/google-gemini/gemini-cli/blob/main/docs/reference/configuration.md).
- Recherche : [Lost in the Middle](https://arxiv.org/abs/2307.03172), [NoLiMa](https://arxiv.org/abs/2502.05167), [Context Rot, Chroma](https://www.trychroma.com/research/context-rot), [Benchmarks Are Surprisingly Compaction-Friendly](https://arxiv.org/abs/2610.31778) et [Beyond Token Savings](https://arxiv.org/abs/2609.32961).
- Reprise tierce, citée pour le chiffre « 300-400k » : [How Boris Uses Claude Code](https://howborisusesclaudecode.com/).
