---
sourceId: noodle
title: Noodle
description: Independent review of an open-source development-agent orchestration framework built around skills, written in Go.
created: 2026-11-09
updated: 2026-12-04
primaryTheme: ai-orchestration
secondaryThemes:
  - Development agents
  - Backlog management
sourceFingerprint: a869159eb9c9d3e413ff06d0a4347fa4af22404c3be22235d87f5dc756e6773e
---

Independent study of [Noodle](https://github.com/poteto/noodle), an open-source agent orchestration framework built around skills, written in Go.

## Scope

This study covers Noodle as a standalone project. It assumes no relationship with Jarvis or any other product. It does not involve installing, configuring, or modifying another project.

## Initial assessment

Noodle describes a loop in which a planner reads the project state and backlog, produces work orders, and launches agents to execute skills in isolated Git worktrees. Its documentation presents planning, execution, and integration stages. Supervised and manual modes leave completed changes for human review; automatic mode can integrate them without that step.

Potential value: reproducibly coordinating development agents on bounded backlog tasks, with one worktree per task and a visible workflow.

Questions to investigate before adoption:

- Does Noodle support the agent command interfaces, models/providers, and authentication required in the target environment?
- How reliable are planning, cancellation, retries, change integration, and backlog synchronization in practice?
- What permissions are granted to agent processes and adapter scripts, and what protections exist beyond Git worktrees?
- What are the token/API costs, operational overhead, and failure modes at realistic concurrency?
- Does the workflow complement existing development practices or duplicate them?

Initial position: evaluate Noodle with a small supervised trial before considering regular use. Do not treat worktree isolation as a security sandbox; do not enable automatic integration until adequate review and recovery controls have been established.

## Evidence and limitations

This initial note draws on the repository README, `INSTALL.md`, the getting-started guide, and the configuration reference, reviewed on November 9, 2026. This is a documentary review only: Noodle was not installed or run, and no claims about compatibility, security, reliability, or cost were independently verified. Repository metadata reviewed indicated Go and an MIT license; star and issue counts change over time and are not evidence of adoption.

## Sources

- [GitHub repository](https://github.com/poteto/noodle)
- [Installation instructions](https://raw.githubusercontent.com/poteto/noodle/main/INSTALL.md)
- [Getting started guide](https://poteto.github.io/noodle/getting-started)
- [Configuration reference](https://poteto.github.io/noodle/reference/configuration)

## Study notes

Add dated notes here as evidence is collected. Distinguish observed behavior from documentation claims and assumptions.

