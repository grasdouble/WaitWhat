---
sourceId: nx-console-and-github-repositories
title: "Software Supply Chain Compromises: Nx Console and GitHub"
description: "Analysis of the CISA alert on Nx Console and Megalodon: exposure, incident response, and priority controls for developer workstations and GitHub Actions."
created: 2026-12-12T06:54:27Z
updated: 2026-12-12T06:54:27Z
primaryTheme: software-supply-chain-security
secondaryThemes:
  - GitHub Actions
  - Incident Response
hashtags:
  - "#SupplyChainSecurity"
  - "#GitHubActions"
  - "#IncidentResponse"
sourceFingerprint: 1557861a3f7c99de82b9ec52c648ecb46808d45ff6c7309fd563f1c385b651a8
---

**Technical question:** What controls prevent an extension update or an unauthorized workflow change from granting access to publishing or deployment secrets?

**Decision to inform:** Triage plausible exposures first, then separate the environments that run code from those with publishing permissions. This study draws on public sources, not an audit of workstations or repositories.

## Two incidents, two scopes

The [May 28, 2026 CISA alert][cisa] covers the Nx Console compromise and the Megalodon campaign. It does not establish a causal link between the two. According to CISA, `CVE-2026-48027` covers the malicious Nx Console release and is listed in the Known Exploited Vulnerabilities catalog; it does not refer to Megalodon.

```mermaid
flowchart TD
  subgraph NX[Nx Console incident]
    N1[Upstream compromise of an Nx contributor workstation] --> N2[Unauthorized Nx Console release]
    N2 --> N3[Extension update on a GitHub workstation]
    N3 --> N4[Exfiltration of internal GitHub repositories]
  end
  subgraph MEG[Megalodon campaign]
    M1[Unauthorized workflow in a public repository] --> M2[Execution by GitHub Actions]
    M2 --> M3[Potential exposure of secrets available to the job]
  end
```

*Flows documented by [Nx][nx], [GitHub][github], and [CISA][cisa]: execution takes place on the workstation in the first case and on the runner in the second.*

- **Nx Console.** The affected version is exactly `18.95.0`, published on Visual Studio Marketplace and Open VSX. The overall exposure window was **May 18, 2026, 12:30–13:09 UTC**. CISA says automatic updates could have installed this version without user action. The [Nx advisory][advisory] identifies `18.100.0` as the first fixed version and confirms at least one activation from Cursor. The [Nx postmortem][nx] excludes the `nx` package, the official `@nx/*` plugins, and Nx Cloud from this specific incident. Downloads, installations, and activations measure different things: do not add them together or use them to infer how many workstations were compromised.
- **GitHub.** GitHub reports the exfiltration of internal repositories and states in its [May 20 and May 26 updates][github] that it had no evidence at that time of an impact on hosted customer repositories outside those internal repositories. Some internal repositories did contain excerpts from support interactions. The announced GPG public-key rotation applies to **GitHub Enterprise Server**, not **GitHub Enterprise Cloud**. It does not remove the need to address possible local exposure to Nx Console or Megalodon.
- **Megalodon.** [CISA][cisa] and [OX Security][ox] describe malicious workflows in public repositories targeting CI/CD secrets. Finding a suspicious file warrants investigation, but proves neither that a job ran nor that data was exfiltrated. A bot's displayed name does not establish who authorized the change: corroborate it with audit logs, the pull request, and run history.

## Triage and response

| Signal | Verification and decision |
| --- | --- |
| Nx Console `18.95.0` installed, or automatic updates enabled during the exposure window without a reliable update history | Treat the workstation as potentially compromised. Isolate it and preserve evidence in coordination with incident response. Check the indicators in the [Nx advisory][advisory], use a clean workstation to revoke or rotate credentials that were accessible to the affected machine, and look for their use in the logs. Update to a known-good version; the update alone does not remove any persistence. Consider a controlled rebuild if workstation integrity cannot be established. |
| Suspicious workflow change or unexpected run | Preserve the diff, run metadata, and audit logs, suspend the affected runs, then restore a trusted state. Identify the secrets and roles available to the job, including in cloud services and registries. If compromise is confirmed, revoke or rotate exposed credentials and look for their use. If a self-hosted runner executed the job, isolate it and examine other jobs that shared the environment. [CISA][cisa] recommends reviewing suspicious changes dating back to May 18; that date alone does not rule out earlier activity. |
| An instance of GitHub Enterprise Server under your administration | Verify that the public signing key has been replaced according to the [official GitHub procedure][github] before installing upgrades signed with the new key. This is separate from workstation and runner triage. |

## Recommended hardening

1. **Separate validation from publishing.** Run pull request checks without publishing secrets or unnecessary write permissions. For publishing, use a protected environment with approval from someone other than the person who starts the workflow. Protect changes to `.github/workflows/` and `CODEOWNERS` with rules that require review. [Nx][nx] reports adding an approval requirement after the incident; verify that these rules are available and enforced on the GitHub plan you use ([GitHub Actions][secure]).
2. **Limit credential scope.** Configure `GITHUB_TOKEN` for least privilege and grant additional permissions only to jobs that need them. For cloud access, prefer short-lived tokens through OpenID Connect (OIDC), with a trust policy limited to the authorized repository and deployment context. OIDC reduces reliance on static secrets; it does not make an authorized job that runs untrusted code safe ([GitHub Actions][secure]).
3. **Verify that update safeguards are actually enforced.** CISA recommends waiting at least three hours before pulling a newly released package and choosing trusted versions. In the upstream case described by [Nx][nx], the version of pnpm that actually ran ignored the configured delay. Verify the package manager version in use and the policy outcome, and allow for a reviewed exception for urgent fixes. For IDE extensions, prefer a phased rollout and version inventory over indefinitely blocking updates. For third-party actions, lock dependencies where possible; otherwise pin to full SHAs and review updates regularly ([GitHub Actions][secure]). Pinning does not make an already compromised version trustworthy.
4. **Monitor changes and access to secrets.** Alert on unexpected workflow or protection-rule changes, deleted runs, and unplanned releases. Keep CI/CD, GitHub, and cloud logs long enough to correlate them. In Nx's case, the first alert came from a release notification, not from a control that prevented the release ([Nx][nx]).

**Proposed first test, not run:** In a test repository with no real secrets, verify that an ordinary pull request cannot change a protected workflow without review or trigger a release on its own. Then verify that a test release succeeds after independent approval and that logs distinguish the initiator, the approver, and the publishing job. If the role being tested can bypass a rule or the rule is unavailable, revise permissions or isolate publishing in a separate environment before rolling out more widely.

## Sources

Sources accessed on December 12, 2026.

- [CISA — Supply Chain Compromises Impact Nx Console and GitHub Repositories][cisa]
- [Nx — Postmortem: Nx Console v18.95.0 supply-chain compromise][nx]
- [Nx Console — GHSA-c9j4-9m59-847w / CVE-2026-48027][advisory]
- [GitHub — Investigation update: GitHub Enterprise Server signing key rotation][github]
- [OX Security — Megalodon analysis][ox]
- [GitHub Actions — Secure use reference][secure]

[cisa]: https://www.cisa.gov/news-events/alerts/2026/05/28/supply-chain-compromises-impact-nx-console-and-github-repositories
[nx]: https://nx.dev/blog/nx-console-v18-95-0-postmortem
[advisory]: https://github.com/nrwl/nx-console/security/advisories/GHSA-c9j4-9m59-847w
[github]: https://github.blog/security/investigating-unauthorized-access-to-githubs-internal-repositories/
[ox]: https://www.ox.security/blog/megalodon-cicd-malware-github/
[secure]: https://docs.github.com/en/actions/reference/security/secure-use

