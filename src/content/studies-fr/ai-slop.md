---
sourceId: ai-slop
title: AI Slop
description: Comprendre les mécanismes de l’AI Slop, analyser le Slop Manifesto et évaluer des contrôles adaptés au Web, aux médias et aux contributions logicielles.
created: 2026-12-15T14:16:57Z
updated: 2026-12-15T14:34:40Z
primaryTheme: ai-content-quality
secondaryThemes:
  - Provenance des contenus
  - Modération
  - Revue de code
sourceFingerprint: 278df65257495d51d07aa2e21e2080fe6baa9a515a5fa7e108946c6d8dcd04f3
---

**Question.** Comment limiter la diffusion de contenus générés de faible qualité sans écarter les contributions utiles assistées par IA ni déplacer tout le coût de vérification vers les lecteurs, les modérateurs ou les mainteneurs ?

**Recommandation.** Juger le résultat sur des critères observables et proportionnés à son usage. Automatiser les contrôles vérifiables, réserver la revue humaine aux cas ambigus ou à fort impact, et traiter la provenance comme une information distincte. Ne pas rejeter un contenu sur la seule base d’un score de détection d’IA.

## Trois questions distinctes

Merriam-Webster définit *slop* comme un contenu numérique de faible qualité produit par IA, généralement en quantité [1]. La quantité est un facteur d’amplification, pas un critère suffisant. Pour prendre une décision sur un contenu, séparer trois questions :

- **Qualité :** le résultat répond-il au besoin, et peut-on vérifier ce qui compte ? Une image de fiction explicitement présentée comme telle peut être réussie ; la même image présentée comme preuve d’un événement demande une corroboration.
- **Provenance :** que sait-on de sa création, de ses transformations et de qui en atteste ? Une traduction assistée, relue et fidèle n’a pas le même statut qu’un article rempli de références inventées.
- **Diffusion :** s’agit-il d’un cas isolé ou d’un comportement répété qui sature un canal ? Le spam peut être humain ; une erreur factuelle peut être involontaire. Ni l’intention de tromper ni l’usage d’IA ne se déduisent de la seule mauvaise qualité.

## Comment le slop se forme et se propage

### Défaillances observables

Ces exemples illustrent des motifs de correction, pas des indices d’origine. Un texte humain peut présenter les mêmes défauts ; un résultat assisté par IA peut n’en présenter aucun.

| Défaillance | Exemple | Coût transféré au destinataire |
| --- | --- | --- |
| Affirmation non étayée | Un comparatif cite un rapport réel qui ne contient pas le chiffre annoncé. | Retrouver la preuve, ou corriger une décision déjà prise sur ce chiffre. |
| Faible apport | Des pages pour plusieurs villes répètent le même texte sans informations locales. | Parcourir plusieurs résultats pour trouver une information qui n’y est pas. |
| Apparence de décision | Une synthèse de réunion présente une option débattue comme une décision actée. | Relire les échanges et rétablir qui a décidé quoi. |
| Travail techniquement plausible, mais inutile ou fragile | Une pull request introduit une abstraction et des tests de structure pour traiter un seul cas métier. | Distinguer le changement utile du refactoring, retrouver le contrat et vérifier qu’une régression serait détectée. |
| Contexte trompeur | Une image de synthèse est présentée comme une photographie d’un événement réel. | Retrouver le contexte original et corroborer l’événement. |

Un texte long n’est pas nécessairement du slop : détailler une décision difficile peut réduire les allers-retours. À l’inverse, une phrase courte, catégorique et impossible à vérifier peut coûter une heure. Une erreur de génération est un défaut ; le risque augmente quand elle est diffusée comme un résultat vérifié ou recopiée dans un document de référence. Une fraude ou une campagne de désinformation relève en plus d’autres critères, notamment la tromperie, et ne doit pas être ramenée à un simple défaut éditorial.

### Économie de la production et de la revue

**Transfert de coût.** Si la génération réduit le temps de rédaction sans réduire celui de vérification, le débit peut augmenter sans gain collectif. Pour une équipe, compter séparément le temps de préparation de l’auteur, celui des relecteurs, les allers-retours et les corrections après livraison. Une heure économisée à l’écriture et deux heures ajoutées en revue ne constituent pas un gain, même si le document arrive plus vite. Un grand changement peut au contraire être justifié si le bénéfice est clair et si les preuves rendent la revue moins coûteuse.

**Amplification.** Quand un canal récompense le nombre de livrables ou l’engagement, il peut valoriser la visibilité sans mesurer l’utilité. Le manifeste ajoute une hypothèse de cumul : un mauvais résumé conservé dans une base de connaissances peut fournir un contexte erroné au prochain agent, dont la réponse peut à son tour être copiée [10, points 7–9]. Cette boucle de réutilisation ne suppose pas de réentraîner le modèle. Pour la couper, corriger la fiche de référence et ses dérivés, pas seulement la dernière réponse.

### Ce que montrent deux études de terrain

- **Travail de bureau.** BetterUp Labs et Stanford Social Media Lab appellent *workslop* des livrables générés qui paraissent aboutis mais reportent le travail sur leurs collègues. Dans leur enquête en ligne auprès de 1 150 employés de bureau à temps plein aux États-Unis en septembre 2025, 40 % des répondants disent en avoir reçu le mois précédent ; le temps moyen annoncé est d’environ deux heures par incident [11]. Ce sont des déclarations et des estimations, pas des durées observées ni un effet causal de l’IA sur la productivité.
- **Réseaux sociaux.** DiResta et Goldstein ont étudié 125 pages Facebook ayant chacune publié au moins 50 images générées. Certaines images non étiquetées ont été recommandées à des personnes qui ne suivaient pas ces pages. Les auteurs distinguent spam, escroquerie et autres créateurs, plutôt que d’attribuer la même intention à tout l’échantillon [12]. Cet échantillon ciblé ne mesure ni la part d’AI Slop sur Facebook ni l’effet causal de la génération sur l’engagement.

## No AI Slop: A Manifesto

Rédigé par des intervenants et des participants de l’AIE Code Summit 2026, le manifeste reprend la forme du *Agile Manifesto* : des valeurs mises en opposition, suivies de 22 points qui mêlent constats, hypothèses et engagements [10]. Là où Merriam-Webster décrit un contenu de faible qualité produit par IA [1], le manifeste insiste sur le **transfert d’effort** : l’auteur investit moins d’effort que ce qu’il demande au destinataire pour comprendre le résultat [10, points 2–5]. Ce critère est utile pour repérer les coûts évitables, mais ce n’est pas un seuil de classement : un avis concis d’expert peut légitimement demander plus de temps d’étude qu’il n’en a pris à rédiger.

### Les cinq valeurs, appliquées

Les formulations en anglais sont celles du manifeste [10] ; les décisions à droite sont des applications proposées par cette étude.

| Valeur | Décision concrète |
| --- | --- |
| **Outcomes** over output | Pour une documentation, vérifier qu’un lecteur réussit la tâche visée. Pour un correctif, établir quel comportement a changé. Ne pas prendre le nombre de pages ou de pull requests pour une mesure du résultat. |
| **Understanding** over speed | Avant de soumettre un changement, savoir expliquer le contrat et l’effet du diff sur les appelants. Une livraison plus rapide n’est pas utile si le relecteur doit reconstituer ces deux éléments. |
| **Our own thinking** over a model's first draft | Formuler son diagnostic ou sa question avant de reprendre une réponse du modèle. Confronter les points décisifs aux sources, aux décisions déjà prises ou au comportement réellement observé. |
| **Better work** over easier work | Utiliser l’IA pour explorer des options ou éclaircir un document, puis supprimer ce qui n’aide pas le destinataire. Une sortie facile à obtenir ne dispense pas de choisir ce qui mérite d’être conservé. |
| **Improving the system** over patching the output | Si plusieurs changements échouent sur la même règle vérifiable, la rendre explicite dans un test ou un contrôle partagé. Si elle relève du jugement, clarifier le critère de revue plutôt que d’inventer un contrôle automatique de style. |

### Lecture des 22 points

- **1–5 — Asymétrie et responsabilité.** Les agents peuvent soumettre du travail bien plus vite qu’un humain ne peut l’examiner. Les auteurs ne tiennent pas l’outil pour responsable de ce qui est livré : c’est à la personne qui transmet le résultat d’en évaluer la qualité et de le rendre intelligible. Le coût de la revue qui « reste constant » au point 5 est une image : une revue bien outillée peut devenir moins coûteuse, et un mauvais diff peut la rendre plus longue.
- **6–9 — Accumulation et incitations.** Le texte relie les contournements successifs, le biais vers l’ajout de code, la pression à produire et la réutilisation de mauvais contenus à une dégradation du système de travail. Ce sont des mécanismes proposés, pas un effet mesuré dans le manifeste. Ils invitent à chercher pourquoi le même problème revient : source erronée, règle implicite ou objectif de volume mal choisi.
- **10–13 — Protéger l’attention et clarifier l’intention.** Les signataires veulent améliorer le travail plutôt que produire à moindre effort. Ils préconisent des outils qui facilitent à la fois l’expression du besoin et la compréhension du résultat. Avant de générer, explorer le code, la documentation et les solutions existantes permet de décider ce qu’il faut réellement changer.
- **14–16 — Assumer, déclarer, relire.** Les signataires assument l’intention et les conséquences de ce qu’ils livrent, signalent les éléments rédigés par un agent et vérifient ce qui compte avant l’envoi. Côté réception, le texte recommande un retour bienveillant demandant à l’auteur de reprendre le travail. La demande devient actionnable si elle nomme le défaut : « quelle source soutient ce chiffre ? », plutôt que « ça ressemble à de l’IA ».
- **17–18 — Choisir l’objet de la revue.** Il reste utile de relire quelque chose : le plan, la conception, le code ou le résultat, selon l’enjeu. Les revues par agent, linters et vérificateurs complètent ce jugement sans le remplacer. Pour une règle métier ambiguë, la bonne cible de revue est souvent le contrat ; un contrôle statique ne tranche pas ce que le produit doit faire.
- **19–22 — Mesurer l’effet et ajuster les règles.** Le manifeste privilégie l’usage réel sur les lignes de code, tokens ou agents mobilisés. Il ne condamne pas toute sortie non relue : un brouillon privé et jetable n’a pas les mêmes conséquences qu’une documentation de référence. Il préconise des contrôles pour les erreurs récurrentes et ne présente pas ses résolutions comme une politique valable partout.

### Du manifeste à une politique applicable

Pour une **pull request**, demander un contrat court, ce que l’auteur a vérifié et ce qui reste incertain. Adapter ensuite la revue : un changement de libellé se vérifie sur le résultat affiché ; une modification de règle métier se vérifie contre des cas attendus définis indépendamment du diff [9]. Si un agent a rédigé une partie substantielle du changement, une déclaration contextualisée aide à cibler les questions, mais ne remplace ni les preuves ni la responsabilité de l’auteur.

**Exemple plus strict : Ghostty.** Sa politique impose aux contributeurs externes de déclarer tout usage d’IA avec l’outil et l’étendue de l’assistance, d’être capables d’expliquer leur code sans l’IA et de relire et éditer les textes générés avant de les soumettre dans les issues ou discussions. Elle interdit les médias générés et exempte les mainteneurs de ces règles [13]. Ces exigences relèvent d’un choix de gouvernance local ; elles ne découlent pas toutes du manifeste. La politique documente ce que Ghostty exige, pas l’effet de ces règles sur son temps de revue.

**Limite.** Le manifeste est une prise de position professionnelle. Il ne fixe ni seuil de risque ni mode de contrôle de la déclaration, et ne démontre pas qu’une équipe gagne du temps en appliquant ses résolutions. Transformer ses valeurs en règles locales explicites, puis mesurer leurs effets sur les auteurs et les destinataires.

## Contrôles selon le canal

| Canal | Première vérification | Quand approfondir et avec quelle limite |
| --- | --- | --- |
| Articles et pages Web | Vérifier les affirmations importantes dans leurs sources ; rapprocher les quasi-doublons pour examiner leur apport réel. | Un lien qui répond ne prouve pas qu’il soutient l’affirmation. La similarité sert au triage : une traduction ou une mise à jour peut légitimement reprendre du contenu. |
| Images et vidéos | Vérifier la légende, la source et, si disponibles, les Content Credentials ; chercher une confirmation indépendante si le média sert de preuve. | Une signature valide ne prouve pas que la scène est réelle ou que la légende est exacte. L’absence de métadonnées n’établit pas non plus une génération [5]. |
| Pull requests | Exiger un objectif, un diff limité au besoin et des résultats de CI pertinents ; relire les changements par rapport au contrat. | Une CI verte ne suffit pas si les assertions répètent la même erreur que l’implémentation. Pour un parcours important, vérifier un résultat observable dérivé du contrat, pas du code produit [9]. |

**Règle documentée, pas mesure d’efficacité.** Google Search définit le *scaled content abuse* par la production de nombreuses pages visant principalement à manipuler le classement plutôt qu’à aider les utilisateurs, quelle que soit la méthode de création [2]. Cela illustre une règle fondée sur le comportement de publication, pas une interdiction générale du contenu généré.

**Retour de terrain : curl.** En janvier 2026, Daniel Stenberg rapporte que la part de signalements de sécurité confirmés, auparavant au-dessus de 15 %, est passée sous 5 % à partir de 2025. curl met fin à son bug bounty, mais conserve un canal de signalement [6]. En octobre, Stenberg rapporte que les signalements fantaisistes ont pratiquement disparu depuis le printemps, alors que le projet doit désormais absorber un volume élevé de rapports utiles, souvent verbeux [7]. La politique du projet demande des explications brèves et claires [8]. C’est un cas local, pas une mesure de la part de rapports générés ni une preuve que la suppression des primes explique à elle seule l’évolution. Il montre pourquoi la qualité et le temps de triage doivent être mesurés séparément.

## Ce que les outils peuvent établir

**Détecteurs de texte.** OpenAI a retiré son classificateur en juillet 2023 pour manque de fiabilité. Sur son jeu d’évaluation en anglais, il identifiait 26 % des textes générés et classait à tort 9 % des textes humains comme générés [3]. Liang et al. ont observé que les détecteurs étudiés classaient à tort des textes humains rédigés en anglais par des personnes non natives [4]. Ce sont des résultats datés et propres aux outils et corpus évalués, pas des taux attendus pour un détecteur actuel ni pour le français. Même une attribution correcte ne dit pas si le contenu est utile ou exact.

**Content Credentials.** C2PA 2.3 permet de valider la signature et l’intégrité d’un manifeste lié cryptographiquement au fichier, puis d’évaluer la confiance dans le signataire. Les déclarations peuvent décrire des modifications ou le recours à l’IA ; elles ne certifient ni leur exhaustivité ni la véracité de ce que montre le média. L’adoption est facultative et certaines transformations peuvent rompre la continuité de la provenance [5, sections 6–7]. Consigner « provenance inconnue » quand aucune preuve exploitable n’est disponible, pas « généré par IA ».

## Triage proposé

```mermaid
flowchart TD
    Intake["Contenu soumis"] --> Checks["Contrôles vérifiables selon le canal"]
    Checks --> Decision{"Contrôles concluants et risque faible ?"}
    Decision -->|Oui| Accept["Publier ou accepter"]
    Decision -->|Non| Review["Revue humaine des preuves et de l’impact"]
    Review -->|Critères remplis| Accept
    Review -->|Écart corrigeable| Revision["Demander une correction motivée"]
    Revision --> Intake
    Review -->|Écart non résolu| Hold["Ne pas diffuser et documenter le motif"]
```

*Flux proposé, non testé : le niveau de revue dépend du risque et des preuves disponibles, pas d’une attribution automatique à l’IA.*

Sur un canal public à fort volume, utiliser les quasi-doublons et les pics de soumissions pour prioriser la revue. Une limite de débit peut préserver la capacité de triage, mais elle peut aussi retarder des contributions légitimes ; conserver un moyen de demander un réexamen. En amont, demander des pièces vérifiables adaptées au format, pas une déclaration générique selon laquelle « tout a été vérifié ».

## Expérience minimale avant adoption

Sur un seul canal, rejouer **30 soumissions récentes** avec les règles actuelles et le triage proposé, sans modifier les décisions réelles. Tirer un échantillon aléatoire du flux et ajouter quelques cas difficiles (contenu assisté mais utile, texte humain faible, provenance absente, quasi-doublon légitime). Rapporter ces cas ajoutés séparément pour ne pas fausser les taux du flux. Faire établir une référence par deux relecteurs indépendants, sans score d’attribution, en documentant les désaccords.

Comparer le **temps humain total de triage** entre les deux parcours, puis compter séparément les contenus acceptables retenus à tort et les défauts bloquants laissés passer. Utiliser des relecteurs différents pour un même dossier et alterner qui applique chaque méthode, afin de limiter les effets de mémoire et d’expérience. Fixer avant l’essai un seuil de gain utile au canal, par exemple 20 % de temps gagné, et ne pas automatiser l’acceptation si le parcours laisse passer un défaut grave dans cet échantillon. Un essai de cette taille peut invalider une règle manifestement mauvaise, pas démontrer qu’un défaut rare est maîtrisé. Si le gain vient surtout du rapprochement des doublons, conserver ce contrôle sans ajouter de détecteur d’IA.

Pour tester une mesure du manifeste qui modifie la préparation du travail, compléter le rejeu par un essai **sur de nouvelles soumissions** : comparer le processus actuel à un formulaire qui demande l’objectif et une preuve pertinente, sans modifier simultanément d’autres règles. Répartir les deux modes entre soumissions comparables. Mesurer aussi le temps de préparation des auteurs, les demandes de clarification et les abandons : une baisse du temps de revue n’est pas un gain collectif si elle coûte davantage en préparation ou empêche des contributions utiles d’aboutir.

## Sources

Sources externes consultées le 15 décembre 2026.

1. Merriam-Webster, [2025 Word of the Year: Slop](https://www.merriam-webster.com/wordplay/word-of-the-year-2025) — définition du terme.
2. Google Search Central, [Spam policies for Google web search — Scaled content abuse](https://developers.google.com/search/docs/essentials/spam-policies#scaled-content-abuse) — règle applicable à Google Search.
3. OpenAI, [New AI classifier for indicating AI-written text](https://openai.com/index/new-ai-classifier-for-indicating-ai-written-text/) — évaluation en anglais et note de retrait (2023).
4. Liang et al., [GPT detectors are biased against non-native English writers](https://arxiv.org/abs/2304.02819) — étude expérimentale (2023).
5. C2PA, [C2PA and Content Credentials Explainer, version 2.3](https://spec.c2pa.org/specifications/specifications/2.3/explainer/Explainer.html) — fonctionnement, modèle de confiance et limites.
6. Daniel Stenberg, [The end of the curl bug-bounty](https://daniel.haxx.se/blog/2026/01/26/the-end-of-the-curl-bug-bounty/) — taux de confirmation rapportés et décision de janvier 2026.
7. Daniel Stenberg, [“ignore the slop”](https://daniel.haxx.se/blog/2026/10/22/ignore-the-slop/) — évolution du volume et de la qualité des signalements en octobre 2026.
8. curl, [Vulnerability Disclosure Policy](https://curl.se/dev/vuln-disclosure.html) — règles de signalement et exigences de concision.
9. Étude interne, [Tester le code généré par IA](/studies/testing-ai-generated-code/#loracle-doit-venir-du-contrat) — indépendance de l’oracle de test.
10. Intervenants et participants de l’AIE Code Summit 2026, [No AI Slop: A Manifesto](https://slopmanifesto.com/) — définition par le coût de compréhension et engagements de responsabilité et de revue.
11. BetterUp Labs et Stanford Social Media Lab, [Workslop: The Hidden Cost of AI-Generated Busywork](https://www.betterup.com/workslop) — résultats déclaratifs de l’enquête de septembre 2025.
12. Renée DiResta et Josh A. Goldstein, [How spammers and scammers leverage AI-generated images on Facebook for audience growth](https://misinforeview.hks.harvard.edu/article/how-spammers-and-scammers-leverage-ai-generated-images-on-facebook-for-audience-growth/) — étude observationnelle (2024).
13. Ghostty, [AI Usage Policy](https://github.com/ghostty-org/ghostty/blob/main/AI_POLICY.md) — politique de contribution sur la branche `main` à la date de consultation.

