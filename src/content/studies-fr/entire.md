---
sourceId: entire
title: Entire
description: "Évaluation d’Entire CLI et de la forge Entire : traçabilité des sessions d’agents, revue avec Trails et compromis de stockage Git."
created: 2026-12-10T15:35:02Z
updated: 2026-12-10T15:35:02Z
primaryTheme: developer-tooling
secondaryThemes:
  - Git
  - Traçabilité des agents
  - Revue de code
sourceFingerprint: e3b0cd3d16b37ed9e11298425df1aeb0f7efc695c9d8ca00fc637cae80df8ef0
---

**Question.** Peut-on retrouver l’intention et les décisions derrière un commit produit avec un agent sans migrer de forge ni élargir inutilement l’accès aux conversations ? Si la capture apporte de la valeur, est-ce que Trails ou un miroir GitHub en apportent assez pour justifier une dépendance au service hébergé ?

**Recommandation initiale : tester Entire CLI en local, sans envoi de sessions, avant d’essayer la forge.** Le CLI Go est sous licence MIT et la capture fonctionne dans un dépôt Git existant, sans compte Entire. Le miroir, Trails et la recherche hébergée sont des décisions distinctes, pas des prérequis à la capture [1], [2], [6], [7], [9]. Cette première passe est documentaire : ni installation ni compte créé. La dernière version stable identifiée est `v0.13.6` [3] ; les guides de stockage et de confidentialité déclarent avoir été vérifiés avec `0.10.2` [4], [5].

## Du commit à la session

`entire enable` installe des hooks Git et des hooks pour les agents sélectionnés. Quand un commit inclut du travail d’agent, Entire relie le commit à un **checkpoint** avec un trailer `Entire-Checkpoint`. Le checkpoint garde les prompts, la transcription et des métadonnées comme les chemins des fichiers touchés. Il ne fait pas partie de la branche de code : le backend par défaut des nouvelles activations depuis `0.10.0` stocke une ref par checkpoint sous `refs/entire/checkpoints/`. Les anciennes activations peuvent encore utiliser la branche `entire/checkpoints/v1` ; changer de backend ne migre pas les anciens checkpoints [2], [4], [5].

```mermaid
flowchart LR
    Session["Session de l’agent"] --> Hooks["Hooks Entire et Git"]
    Hooks --> Commit["Commit de code avec trailer Entire-Checkpoint"]
    Hooks --> Filter["Masquage de la transcription et des métadonnées"]
    Filter --> Ref["Checkpoint dans une ref Git dédiée"]
    Commit -.->|identifiant| Ref
    Ref -->|si le push de sessions est activé| Remote["Dépôt Git configuré pour les checkpoints"]
```

*Chemin documenté d’un checkpoint avec le backend par refs ; le dépôt de destination peut être distinct de celui du code [2], [4], [5].*

La qualité de la trace dépend de l’agent. Claude Code et Codex documentent la transcription complète, l’import et la reprise, mais Codex ne capture que les sous-agents qui changent des fichiers. Cursor documente l’import mais pas la reprise. Pi est listé ; la matrice ne confirme pas Oh My Pi. Un agent absent de la matrice peut être intégré via l’Agent Integration Protocol, mais les capacités restent à vérifier [8]. Un transcript explique ce qui a été dit et exécuté, pas si la décision était correcte ; les décisions durables doivent rester dans leur support de référence.

## Choisir le périmètre d’adoption

| Mode | Ce qu’il apporte | Dépendance ou limite |
| --- | --- | --- |
| CLI seul | Retrouver la session derrière un commit et tester la reprise avec un agent pris en charge. | Hooks locaux à maintenir ; avec l’envoi désactivé, pas de partage des checkpoints entre machines [2], [4], [8]. |
| Miroir GitHub | Cloner ou récupérer le code depuis un cluster Entire ; garder GitHub comme source de vérité. | Entire GitHub App requise ; les pushes vers les branches GitHub restent soumis aux droits et règles GitHub. Pas de Git LFS natif sur le miroir [2], [6]. |
| Forge Entire et Trails | Lier l’intention, plusieurs branches et dépôts, les sessions, les findings des agents de revue, la CI et les validations humaines. | Chaque changement est revu et fusionné séparément. Sur un miroir, une PR GitHub liée reste nécessaire pour la CI et le merge ; une approbation Entire ne remplace pas celle de GitHub [7]. |
| Agentic Search et Continuous Memory | Agentic Search interroge les index Entire pour le code, les commits et les sessions ; `entire-brain` réunit décisions, docs et sessions, et `entire-graph` cartographie le code. | La recherche hébergée ne lit pas le working tree local. Brain s’installe séparément et peut fonctionner sans synchronisation hébergée ; l’extraction de mémoires peut transmettre des contenus au fournisseur du modèle [9], [10]. |

Dans Trails, les **Gates** peuvent imposer les validations humaines, les checks CI et le traitement des findings. Garder les tests déterministes et une approbation humaine comme conditions de fusion : une note d’eval n’a pas valeur de preuve. Les agents de revue tournent dans des sandboxes cloud et les intégrations CI partenaires sont annoncées en *public preview* ; vérifier les données transmises et les checks réellement bloquants [1], [7].

## Confidentialité : gouverner les transcriptions séparément du code

- **Le défaut peut publier des sessions.** Les checkpoints sont envoyés au dépôt de code par défaut et lisibles par les personnes qui ont accès à ce dépôt, y compris tout le monde s’il est public. Pour un premier essai, désactiver l’envoi ; pour un partage contrôlé, choisir un dépôt privé dédié et vérifier la destination avec `entire status` et le contenu sortant avec `entire checkpoint list --outgoing` [2], [4], [5].
- **Le masquage n’est pas une garantie.** Malgré la promesse de la page commerciale, la documentation décrit une détection par motifs et entropie qui ne couvre pas tout : les chemins de fichiers restent en clair, et les images inline ou externalisées ne sont pas analysées dans la version documentée. Les *shadow branches* locales peuvent contenir des snapshots bruts du working tree ; ne pas les pousser manuellement [5], [11].
- **Supprimer un checkpoint ne suffit pas à effacer une session.** Plusieurs checkpoints peuvent porter la transcription complète. Avant ouverture à une équipe, vérifier qui accède aux refs, la rétention, l’effacement des copies et des index, et le comportement si l’accès à un miroir est retiré. La présence d’un cluster régional ne démontre pas à elle seule où sont traités tous les index et les evals [5], [6], [7].

## Ce que les chiffres permettent de conclure

Entire annonce 418 pushes/s contre 4,7 pour GitHub, soit environ 89× dans sa comparaison ForgeMark. Le banc mesure des opérations Git concurrentes, pas les temps de review, de CI ou de merge. Son README distingue explicitement le mode Entire natif du miroir en écriture qui transmet à GitHub : ne pas appliquer le facteur annoncé à un miroir [12], [13].

Pour Agentic Search, l’éditeur rapporte 81 réponses correctes sur 90 contre 70 sur 90 depuis l’historique Git et le CLI GitHub : neuf questions internes répétées dix fois. C’est une mesure de recherche d’historique, pas une preuve de réduction généralisée du coût des agents ni de qualité de leurs modifications [9].

## Essai qui tranche

1. Sur un dépôt jetable sans données réelles, utiliser la version stable et un agent pris en charge. Sans activer l’envoi, produire une modification avec une décision identifiable et un marqueur fictif à masquer. Depuis le commit, ouvrir le checkpoint, vérifier le masquage et s’assurer qu’aucune ref de checkpoint n’apparaît sur le remote après un push de code.
2. Rejouer le flux avec deux worktrees et des hooks Git déjà présents. Inclure un commit manuel dans un worktree sans session, puis un squash représentatif du workflow habituel. Vérifier qu’aucune session du worktree voisin n’est attribuée au commit manuel et que la décision reste retrouvable depuis le commit fusionné. Mesurer le temps ajouté aux commits. Ces cas comptent : `v0.13.6` corrige notamment une attribution à un worktree voisin inactif [3].
3. Comparer à une PR avec critères d’acceptation, décisions écrites et CI existante. Si le CLI aide mais que la revue reste dispersée, essayer un miroir privé avec un Trail, une approbation obligatoire et un check qui échoue volontairement. Vérifier que le merge reste bloqué et que le flux GitHub fonctionne après retrait d’Entire. Mesurer les clones et fetches seulement si leur coût motive le miroir.

Adopter le CLI si la trace permet de retrouver des décisions utiles sans publier de données imprévues, casser les hooks ni perdre le lien au moment du merge. N’essayer Trails que si la revue de changements liés dans plusieurs dépôts reste un problème ; ne pas migrer pour un benchmark de push seul.

## Sources

[1]: https://docs.entire.com/
[2]: https://github.com/entireio/cli
[3]: https://github.com/entireio/cli/releases/tag/v0.13.6
[4]: https://docs.entire.com/guides/checkpoints/checkpoint-storage.md
[5]: https://docs.entire.com/security.md
[6]: https://docs.entire.com/guides/repositories/mirrors.md
[7]: https://docs.entire.com/guides/trails/overview.md
[8]: https://docs.entire.com/agents/overview.md
[9]: https://docs.entire.com/guides/search/overview.md
[10]: https://docs.entire.com/guides/brain/overview.md
[11]: https://entire.com/features/sessions
[12]: https://entire.com/features/code-hosting
[13]: https://github.com/entireio/forgemark

Sources consultées le 10 décembre 2026.

1. [Documentation Entire : périmètre de la forge et intégrations CI][1]
2. [Dépôt Entire CLI : installation, licence et commandes][2]
3. [Notes de publication d’Entire CLI v0.13.6][3]
4. [Session Storage : backends Git et destinations][4]
5. [Security & Privacy : masquage, publication et effacement][5]
6. [Mirrors : accès, synchronisation et Git LFS][6]
7. [Trails : revue, Gates et lien avec les PR GitHub][7]
8. [Agent Integrations : matrice de capture et de reprise][8]
9. [Agentic Search : index, périmètre et benchmark][9]
10. [entire-brain : installation, mémoire locale et extraction][10]
11. [Page produit Sessions : promesses de traçabilité et confidentialité][11]
12. [Page produit Code Hosting : débits annoncés][12]
13. [ForgeMark : méthodologie et distinction natif/miroir][13]

