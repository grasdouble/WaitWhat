---
sourceId: mcp-tool-annotations
title: Annotations MCP et confirmation des outils
description: Comparer quand les hôtes MCP tiennent compte de readOnlyHint et destructiveHint pour demander une confirmation avant l’appel.
created: 2026-12-04T01:18:46Z
updated: 2026-12-04T01:18:46Z
primaryTheme: ai-tooling
secondaryThemes:
  - Model Context Protocol
  - Sécurité des agents
sourceFingerprint: 9cf68ce900eca228902d562465f5cce85bda141ae2b0bef54baf9991333fb35b
---

**Question :** à outil et configuration identiques, changer `readOnlyHint` ou `destructiveHint` suffit-il à faire disparaître la confirmation avant l’appel ? L’étude doit aider à décider quand automatiser les consultations et où imposer une approbation indépendante des déclarations du serveur.

## Ce que déclare le serveur

Dans les révisions MCP [`2026-07-28`](https://modelcontextprotocol.io/specification/2026-07-28/schema#toolannotations) et [`2025-11-25`](https://modelcontextprotocol.io/specification/2025-11-25/schema#toolannotations), le serveur fournit ces annotations facultatives dans `tools/list` :

- `readOnlyHint: true` déclare que l’outil ne modifie pas son environnement. Par défaut : `false`.
- `destructiveHint: true` signale que l’outil peut effectuer des modifications destructives. Par défaut : `true`. `false` annonce des modifications seulement additives, pas une lecture. Ce champ n’a de sens que si `readOnlyHint` vaut `false`.

La [spécification des outils](https://modelcontextprotocol.io/specification/2025-11-25/server/tools#tool) exige de traiter les annotations comme non fiables si le serveur ne l’est pas. Elle recommande de laisser l’utilisateur refuser un appel, sans imposer une interface d’approbation commune. Elle distingue les responsabilités suivantes :

```mermaid
sequenceDiagram
    participant H as Hôte MCP
    participant U as Utilisateur
    participant S as Serveur MCP
    H->>S: tools/list
    S-->>H: Outils et annotations déclarées
    opt La politique de l’hôte exige un accord
        H->>U: Demande de confirmation
        U-->>H: Accord ou refus
    end
    alt Appel permis par l’hôte
        H->>S: tools/call
        S->>S: Vérifie les droits et les arguments
        S-->>H: Résultat ou refus serveur
    else Appel bloqué par l’hôte
        Note over H: Aucun tools/call envoyé
    end
```

*Flux de principe : l’hôte décide d’envoyer l’appel ; le serveur contrôle séparément ce que l’appelant est autorisé à faire.*

## Comparatif des hôtes

| Hôte et périmètre examiné | Effet sur la confirmation avant l’appel | Niveau de preuve |
| --- | --- | --- |
| **VS Code, intégration MCP du harnais Local** | Hors sandbox du serveur, `readOnlyHint: true` supprime la demande préalable générée par cette intégration. `destructiveHint` n’intervient pas dans cette branche. `openWorldHint: true` peut demander une validation du résultat, donc après l’exécution. | [Code VS Code à `230f18f3`](https://github.com/microsoft/vscode/blob/230f18f395ecb2af893170a91b741e6f859ce971/src/vs/workbench/contrib/mcp/common/mcpLanguageModelToolContribution.ts), `prepareToolInvocation`. Ne pas généraliser aux [autres harnais VS Code](https://code.visualstudio.com/docs/agents/run/approvals). |
| **Codex, serveurs MCP configurés** | Le mode `writes` demande une confirmation pour les outils non marqués en lecture seule. En mode `auto`, le changement amont donne la priorité à `readOnlyHint: true` sur les autres annotations pour le contrôle fondé sur les annotations. `prompt` et la révision automatique stricte conservent leurs contrôles. | [Configuration MCP Codex](https://learn.chatgpt.com/docs/extend/mcp?surface=cli#other-configuration-options) et [PR fusionnée #60638](https://github.com/openai/codex/pull/60638). Vérifier que la version déployée contient ce changement. |
| **OpenAI Responses API, serveur MCP distant** | Par défaut, l’API demande une approbation avant de transmettre les données au serveur ; `readOnlyHint: true` n’en dispense pas. L’application appelante peut modifier ce comportement avec `require_approval`. | [Guide Responses API, approbations](https://developers.openai.com/api/docs/guides/tools-connectors-mcp#approvals). La demande est renvoyée à l’application ; l’API n’impose pas de boîte de dialogue. |
| **Claude Code / Claude Agent SDK** | Claude Code documente des [règles `allow` / `ask` / `deny`](https://code.claude.com/docs/en/permissions) et une [métadonnée propre à Anthropic pour demander une interaction](https://code.claude.com/docs/en/mcp#require-approval-for-a-specific-tool). Le SDK documente `readOnlyHint` pour l’exécution parallèle d’outils sans effets de bord. Cela ne démontre ni dispense de confirmation ni absence d’effet dans Claude Code. | [Guide des outils du Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/custom-tools). Effet isolé sur l’approbation à mesurer. |
| **Oh My Pi (OMP), outils fournis par un serveur MCP** | Les deux annotations sont sans effet sur la décision d’approbation : le pont classe tous ces outils au niveau interne `write`. À politique identique, `always-ask` et `always-ask-cached` demandent une confirmation, tandis que `write` et `yolo` les approuvent automatiquement. Une règle par outil peut changer ce résultat. `readOnlyHint` est conservé pour le parcours préparatoire (`prewalk`), pas pour choisir le niveau d’approbation. | [Pont MCP](https://github.com/can1357/oh-my-pi/blob/95ebe3e61da61c2d6e1bfaee8e95f604db5312f0/packages/coding-agent/src/mcp/tool-bridge.ts#L897-L934) et [modes d’approbation](https://github.com/can1357/oh-my-pi/blob/95ebe3e61da61c2d6e1bfaee8e95f604db5312f0/docs/approval-mode.md#L1-L31) à `95ebe3e`. |
| **OpenCode v2.1.4, outils MCP du noyau** | Avant l’appel au serveur, OpenCode vérifie la permission sur l’action `<serveur>_<outil>` et la ressource `*`. La règle `allow`, `ask` ou `deny` détermine si l’appel passe, demande confirmation ou est bloqué ; ni `readOnlyHint` ni `destructiveHint` n’entre dans cette décision. | [Contrôle d’appel dans le code v2.1.4](https://github.com/anomalyco/opencode/blob/v2.1.4/packages/core/src/tool/mcp.ts) et [documentation des permissions v2](https://opencode.ai/docs/permissions/#actions). |

## Protocole de vérification proposé

Aucun essai d’exécution n’a été réalisé. Pour isoler la décision de l’hôte, utiliser un serveur de test sans accès métier, un outil inoffensif et une trace des `tools/call` reçus. Garder nom, description, schéma, handler et arguments identiques. Tester séparément l’absence d’annotations, puis les trois variantes suivantes avec `openWorldHint: false` :

| Variante | `readOnlyHint` | `destructiveHint` | Comparaison |
| --- | --- | --- | --- |
| Lecture | `true` | `false` | Avec la variante additive : isoler `readOnlyHint`. |
| Écriture additive | `false` | `false` | Avec la variante destructive : isoler `destructiveHint`. |
| Écriture potentiellement destructive | `false` | `true` | Distinguer une confirmation de toute écriture d’une confirmation réservée aux écritures potentiellement destructives. |

Pour chaque version, transport et mode de permissions, repartir sans approbation mémorisée et vérifier que l’hôte a rechargé le catalogue. Noter séparément la confiance initiale accordée au serveur, la confirmation avant l’appel, la réception effective de l’appel et la validation éventuelle du résultat. Si le modèle ne propose pas l’outil, ne pas compter le cas comme un refus. Lorsque l’hôte demande une confirmation, la refuser sur un essai et vérifier que le serveur ne reçoit pas l’appel. Pour comparer à une CLI, exposer la même opération et mesurer les confirmations dans le même hôte.

## Décision proposée

Utiliser les annotations pour décrire les outils et, après vérification sur les versions déployées, réduire la friction des consultations. Ne pas s’en servir pour accorder des droits : limiter le compte de lecture aux opérations nécessaires, séparer les accès d’écriture et imposer une approbation explicite pour les actions sensibles. Une opération sans écriture peut toujours divulguer des données ou transmettre ses arguments à un serveur distant. Le test décisif avant de supprimer une confirmation est de vérifier que le service refuse toute écriture avec le compte de lecture, indépendamment de ce qu’affiche l’hôte.

## Sources

- MCP : [schéma du 25 novembre 2025](https://modelcontextprotocol.io/specification/2025-11-25/schema#toolannotations), [schéma du 28 juillet 2026](https://modelcontextprotocol.io/specification/2026-07-28/schema#toolannotations) et [spécification des outils et de leur modèle d’interaction](https://modelcontextprotocol.io/specification/2025-11-25/server/tools#tool).
- VS Code : [code de préparation des appels MCP à `230f18f3`](https://github.com/microsoft/vscode/blob/230f18f395ecb2af893170a91b741e6f859ce971/src/vs/workbench/contrib/mcp/common/mcpLanguageModelToolContribution.ts) et [approbations par harnais](https://code.visualstudio.com/docs/agents/run/approvals).
- OpenAI : [configuration MCP de Codex](https://learn.chatgpt.com/docs/extend/mcp?surface=cli#other-configuration-options), [changement d’approbation de Codex #60638](https://github.com/openai/codex/pull/60638) et [approbations MCP de la Responses API](https://developers.openai.com/api/docs/guides/tools-connectors-mcp#approvals).
- Anthropic : [permissions de Claude Code](https://code.claude.com/docs/en/permissions), [interaction obligatoire pour un outil MCP](https://code.claude.com/docs/en/mcp#require-approval-for-a-specific-tool) et [annotations du Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/custom-tools).
- Oh My Pi (`95ebe3e`) : [pont d’enregistrement MCP](https://github.com/can1357/oh-my-pi/blob/95ebe3e61da61c2d6e1bfaee8e95f604db5312f0/packages/coding-agent/src/mcp/tool-bridge.ts#L897-L934) et [modes d’approbation](https://github.com/can1357/oh-my-pi/blob/95ebe3e61da61c2d6e1bfaee8e95f604db5312f0/docs/approval-mode.md#L1-L31).
- OpenCode : [contrôle de permission des appels MCP en v2.1.4](https://github.com/anomalyco/opencode/blob/v2.1.4/packages/core/src/tool/mcp.ts) et [actions de permission MCP en v2](https://opencode.ai/docs/permissions/#actions).

