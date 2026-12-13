---
sourceId: nx-console-and-github-repositories
title: "Compromissions de la chaîne logicielle : Nx Console et GitHub"
description: "Analyse de l’alerte CISA sur Nx Console et Megalodon : exposition, réponse à incident et contrôles prioritaires pour les postes de développement et GitHub Actions."
created: 2026-12-12T06:54:27Z
updated: 2026-12-12T06:54:27Z
primaryTheme: software-supply-chain-security
secondaryThemes:
  - GitHub Actions
  - Réponse à incident
sourceFingerprint: 1557861a3f7c99de82b9ec52c648ecb46808d45ff6c7309fd563f1c385b651a8
---

**Question technique :** quels contrôles permettent d’empêcher qu’une mise à jour d’extension ou qu’un changement de workflow non autorisé donne accès à des secrets de publication ou de déploiement ?

**Décision à éclairer :** traiter en priorité les expositions plausibles, puis séparer les environnements qui exécutent du code de ceux qui détiennent les droits de publication. Cette étude repose sur les sources publiques, pas sur un audit de postes ou de dépôts.

## Deux incidents, deux périmètres

L’[alerte CISA du 28 mai 2026][cisa] couvre la compromission de Nx Console et la campagne Megalodon. Elle ne démontre pas de lien causal entre les deux. La référence `CVE-2026-48027` concerne la version malveillante de Nx Console et figure au catalogue Known Exploited Vulnerabilities selon CISA ; elle ne désigne pas Megalodon.

```mermaid
flowchart TD
  subgraph NX[Cas Nx Console]
    N1[Poste d’un contributeur Nx compromis en amont] --> N2[Publication non autorisée de Nx Console]
    N2 --> N3[Mise à jour de l’extension sur un poste GitHub]
    N3 --> N4[Exfiltration de dépôts internes de GitHub]
  end
  subgraph MEG[Cas Megalodon]
    M1[Workflow non autorisé dans un dépôt public] --> M2[Exécution par GitHub Actions]
    M2 --> M3[Secrets accessibles au job potentiellement exposés]
  end
```

*Flux documentés par [Nx][nx], [GitHub][github] et [CISA][cisa] : l’exécution se produit sur le poste dans le premier cas et sur le runner dans le second.*

- **Nx Console.** La version affectée est exactement `18.95.0`, publiée sur Visual Studio Marketplace et Open VSX. La fenêtre globale à retenir est le **18 mai 2026, 12:30–13:09 UTC**. CISA indique que la mise à jour automatique a pu installer cette version sans action manuelle. L’[avis Nx][advisory] donne `18.100.0` comme première version corrigée et confirme au moins une activation depuis Cursor. Le [postmortem Nx][nx] exclut le package `nx`, les plugins officiels `@nx/*` et Nx Cloud de cet incident précis. Les téléchargements, installations et activations ne mesurent pas la même chose : ne pas les additionner ni en déduire un nombre de postes compromis.
- **GitHub.** GitHub rapporte l’exfiltration de dépôts internes et indique, dans son [point de situation des 20 et 26 mai][github], n’avoir alors aucune preuve d’impact sur les dépôts clients hébergés hors de ces dépôts internes. Certains dépôts internes contenaient toutefois des extraits d’interactions de support. La rotation de la clé publique GPG annoncée concerne **GitHub Enterprise Server**, pas **GitHub Enterprise Cloud** ; cela ne dispense pas de traiter une éventuelle exposition locale à Nx Console ou à Megalodon.
- **Megalodon.** [CISA][cisa] et [OX Security][ox] décrivent des workflows malveillants dans des dépôts publics visant les secrets CI/CD. Un fichier repéré justifie l’investigation, mais ne prouve ni l’exécution du job ni l’exfiltration. Le nom apparent d’un bot n’établit pas l’identité qui a autorisé le changement : corroborer avec les journaux d’audit, la pull request et l’historique des runs.

## Triage et réponse

| Signal | Vérification et décision |
| --- | --- |
| Nx Console `18.95.0` installée, ou mise à jour automatique active pendant la fenêtre sans historique fiable | Traiter le poste comme potentiellement compromis. L’isoler et préserver les traces en coordination avec la réponse à incident. Vérifier les indicateurs de l’[avis Nx][advisory], révoquer ou renouveler depuis un poste sain les accès qui étaient atteignables, et rechercher leur usage dans les journaux. Mettre à jour vers une version saine ; la mise à jour seule ne retire pas une éventuelle persistance. Envisager une reconstruction maîtrisée si l’intégrité du poste ne peut pas être établie. |
| Changement de workflow suspect ou run inattendu | Préserver le diff, les métadonnées des runs et les journaux d’audit, suspendre les exécutions concernées, puis rétablir un état de confiance. Identifier les secrets et rôles accessibles au job, y compris côté cloud et registres. Si une compromission est établie, révoquer ou renouveler les accès exposés et rechercher leur usage. Si un runner self-hosted a exécuté le job, l’isoler et examiner les autres jobs qui ont partagé cet environnement. [CISA][cisa] recommande notamment de revoir les changements suspects depuis le 18 mai ; cette date ne suffit pas à exclure un événement antérieur. |
| Instance GitHub Enterprise Server administrée | Vérifier le remplacement de la clé publique de signature selon la [procédure officielle GitHub][github] avant les mises à niveau signées avec la nouvelle clé. C’est une mesure distincte du triage des postes et des runners. |

## Durcissement recommandé

1. **Séparer validation et publication.** Exécuter les validations de pull requests sans secrets de publication ni droits d’écriture inutiles. Pour la publication, utiliser un environnement protégé avec approbation par une autre personne que celle qui lance le workflow. Protéger les modifications de `.github/workflows/` et de `CODEOWNERS` par des règles qui imposent la revue. [Nx][nx] rapporte avoir ajouté une approbation après l’incident ; vérifier la disponibilité et l’application effective de ces règles sur l’offre GitHub utilisée ([GitHub Actions][secure]).
2. **Limiter la portée des identifiants.** Régler `GITHUB_TOKEN` au moindre privilège et réserver les droits supplémentaires aux jobs qui en ont besoin. Pour le cloud, préférer des jetons courts via OpenID Connect (OIDC), avec une politique de confiance limitée au dépôt et au contexte de déploiement autorisés. OIDC réduit les secrets statiques ; il ne rend pas sûr un job autorisé qui exécute du code non fiable ([GitHub Actions][secure]).
3. **Vérifier que les garde-fous sur les mises à jour s’appliquent réellement.** CISA conseille d’attendre au moins trois heures avant de tirer un nouveau package et de choisir des versions de confiance. Dans le cas amont décrit par [Nx][nx], la version de pnpm réellement exécutée ignorait le réglage de délai configuré. Vérifier la version effective du gestionnaire et le résultat de la politique ; prévoir une exception revue pour les correctifs urgents. Pour les extensions IDE, préférer un déploiement progressif et un inventaire des versions à un blocage indéfini des mises à jour. Pour les actions tierces, verrouiller les dépendances lorsque possible, sinon épingler sur des SHA complets et revoir régulièrement les mises à jour ([GitHub Actions][secure]). L’épinglage ne rend pas digne de confiance une version déjà compromise.
4. **Surveiller les changements et l’accès aux secrets.** Alerter sur les modifications inattendues de workflows et de règles de protection, les suppressions de runs et les publications imprévues. Conserver assez longtemps les journaux CI/CD, GitHub et cloud pour les corréler. Dans le cas Nx, la première alerte est venue d’une notification de publication, et non d’un contrôle qui empêchait cette publication ([Nx][nx]).

**Premier essai proposé, non exécuté :** sur un dépôt de test sans secrets réels, vérifier qu’une pull request ordinaire ne peut ni modifier un workflow protégé sans revue ni lancer seule une publication. Vérifier ensuite qu’une publication de test passe après approbation indépendante et que les journaux distinguent l’initiateur, l’approbateur et le job de publication. Si une règle peut être contournée par le rôle testé ou n’est pas disponible, revoir les permissions ou isoler la publication dans un périmètre séparé avant de généraliser.

## Sources

Sources consultées le 12 décembre 2026.

- [CISA — Supply Chain Compromises Impact Nx Console and GitHub Repositories][cisa]
- [Nx — Postmortem: Nx Console v18.95.0 supply-chain compromise][nx]
- [Nx Console — GHSA-c9j4-9m59-847w / CVE-2026-48027][advisory]
- [GitHub — Investigation update: GitHub Enterprise Server signing key rotation][github]
- [OX Security — Analyse de Megalodon][ox]
- [GitHub Actions — Secure use reference][secure]

[cisa]: https://www.cisa.gov/news-events/alerts/2026/05/28/supply-chain-compromises-impact-nx-console-and-github-repositories
[nx]: https://nx.dev/blog/nx-console-v18-95-0-postmortem
[advisory]: https://github.com/nrwl/nx-console/security/advisories/GHSA-c9j4-9m59-847w
[github]: https://github.blog/security/investigating-unauthorized-access-to-githubs-internal-repositories/
[ox]: https://www.ox.security/blog/megalodon-cicd-malware-github/
[secure]: https://docs.github.com/en/actions/reference/security/secure-use

