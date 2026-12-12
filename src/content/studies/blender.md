---
sourceId: blender
title: Blender — Agent Skills and MCP
description: Compare Agent Skills, MCP servers, and the Blender CLI for inspecting, editing, rendering, and verifying scenes with an AI agent.
created: 2026-12-11T17:30:19Z
updated: 2026-12-12T00:06:25Z
primaryTheme: 3d-production-tooling
secondaryThemes:
  - Agent Skills
  - Model Context Protocol
hashtags:
  - "#Blender"
  - "#AgentSkills"
  - "#MCP"
sourceFingerprint: 8a26f29f8f92d2e5f92730b1f3f4387cd59efc4ba9bc9e72292a0226a437038d
---

**Question.** What is the smallest toolset that lets an agent modify a Blender scene and demonstrate that the result meets the brief: an Agent Skill, an MCP server, or both?

**Recommendation.** To create an asset, render it, or export it reproducibly, start with **Blender in background mode + `blender-core` and `blender-asset-qa`** if the installed version is compatible. To understand or edit **the scene currently open with an artist**, start with **Blender Lab MCP**. Try **MCP for Blender** if the community server's multi-angle and wireframe views meet a need the first option does not cover. None of these workflows was run for this study.

## What each tool offers

An **Agent Skill** provides a method: which `bpy` call to use, what to check, and how to judge the results. An **MCP server** gives the client callable tools, including ones that can access a Blender session's state. A skill does not establish that connection. Conversely, the ability to edit a scene via MCP does not tell the model whether a mesh can be exported. The **Blender CLI** is the baseline: an agent with a local shell can already run `bpy` scripts and render without a GUI or an MCP extension [1–5].

| Option | What the agent can do | When to use it |
| --- | --- | --- |
| **Blender CLI + `bpy`**, no extension | Run a script on a saved `.blend`, write outputs, and render in background mode. The CLI can report a Python exception with a nonzero exit code [1]. | Batch processing, pipelines, and scripts that can be reviewed and rerun. No access to the working session's selection or unsaved changes. |
| **`libevm/agent-skills` — `blender`** | A lightweight reference for `bpy`, `bmesh`, modes, and the dependency graph. It links its examples to the Blender docs; it is neither an execution engine nor a QA pack [2]. | For an agent that mainly writes scripts or add-ons. Check the examples against the installed version, especially extension packaging. |
| **EL4CTEO Blender Agent Skills** | `blender-core` selects specialized workflows (modeling, UVs, materials, rigging, animation, export); `blender-asset-qa` documents geometry checks and contact sheets. The background workflow does not require MCP [3–5]. | To produce and verify an asset rather than get a code snippet. The pack lists Blender 5.2 LTS or later and checks on 5.3; both skills reviewed declare version `1.2.0`. |
| **Blender Lab MCP**, a Blender developer project | The Claude connector documents inspecting the open scene and running Python. The upstream `main` catalog also lists tools for summarizing files and running tasks in background mode; do not assume every connector version exposes them all [6–8]. | To understand Geometry Nodes, inventory a material's dependencies, batch-rename objects, or work on the current state. The Anthropic workflow requires Claude Desktop and documents Blender 4.2+; confirm the minimum for the extension version actually installed. |
| **MCP for Blender** (`ahujasid`, formerly `blender-mcp`) | A Python server talks to a local add-on. The community project documents scene manipulation, Python execution, multi-angle, camera, and wireframe previews, and external asset integrations [9, 10]. | For visual iteration on an open scene with a local MCP client. PyPI lists `2.5.2` and Python 3.10+; the README lists Blender 3.0+ without guaranteeing that every tool works in every setup. |

**Compatibility to check.** The EL4CTEO pack documents a live workflow using the `look` tool. The name “Blender MCP” does not guarantee that the tool is available: check the connected client's tool list before adopting a workflow that depends on it. Otherwise, use a contact sheet rendered in background mode. An image output is useful only if the client passes the agent an image it can actually analyze [3, 5, 7, 9].

## Recommended workflow

```mermaid
flowchart LR
    Brief["Brief and measurable criteria"] --> Script["Skill: choose the operation and checks"]
    Script --> Target{"Which state needs to change?"}
    Target -->|Saved file| Batch["CLI: copy of the .blend file"]
    Target -->|Scene in progress| Live["MCP: test Blender session"]
    Batch --> Proof["Mesh measurements and review views"]
    Live --> Proof
    Proof --> Check{"Dimensions, silhouette, and export meet the brief?"}
    Check -->|No| Script
    Check -->|Yes| Review["Human approval of the copy to be delivered"]
```

*Proposed workflow, not run: numerical checks and visual review inform the same decision about whether to deliver [1, 3, 5, 7, 9].*

**API and context.** Prefer `bpy.data` to work on named objects rather than relying on the active object. `bpy.ops` calls use context, and some require an editor or a selection that does not exist in background mode. For a dimension or triangle budget affected by modifiers, check the evaluated geometry, not just the source mesh. Also verify an export in its target format: a `.glb` on disk is no guarantee that its scale and materials survived [2, 3, 5, 11].

**Limits of automated visual checks.** A topology check cannot judge proportions, framing, or shading quality. Ask for at least one camera view and one review view suited to the defect you are looking for (wireframe for topology, a second pose for a rig). For complex compositing, a rig delivered to a game engine, or a bake, review the asset in its final context rather than drawing conclusions from an attractive render [4, 5].

## Which skills do you need to make a video?

`blender-core` and `blender-asset-qa` provide a starting point for creating and verifying **3D assets**, not a complete video-production setup. Keep `blender-core`; load `blender-asset-qa` only when the agent creates or edits meshes [3, 5].

| Deliverable | Skills to add to `blender-core` |
| --- | --- |
| **3D video from an already animated scene** | `blender-rendering` to set the engine, output framing, frame range, and batch rendering [13]. |
| **New 3D animation or motion design** | `blender-animation` for keyframes, interpolation, and pacing, then `blender-rendering` for previews and final output [13, 14]. |
| **Editing existing footage or renders** | `blender-video-editing` for the Video Sequencer: assembly, titles, transitions, audio, and H.264/AAC export. `blender-animation` and `blender-rendering` are not required if the shots have already been rendered [15]. |

For a 3D video edited in Blender, combine **`blender-core`, `blender-animation`, `blender-rendering`, and `blender-video-editing`**. Review a low-resolution preview first to verify motion and pacing. For the final render, produce a PNG or EXR sequence before encoding so you can resume after an interruption. Check the frame rate, duration, and audio sync in the delivered file, not just whether the MP4 exists [13–15].

The standard rendering and editing workflow can run entirely through the CLI without MCP. However, the `track_camera.py` script in `blender-video-editing` requires a Blender window. If the agent needs to track a camera in footage, plan for a graphical session with live access rather than running that script in background mode [15].

### Test prompt: a photorealistic product shot

The deliberately simple scene lets you judge materials, lighting, and camera motion without confusing them with model complexity.

[Test result: watch the Blender render on YouTube](https://youtu.be/BKQvwI_YkJo)

**Install before running the prompt** (Blender 5.2 LTS or later) [3–5, 13, 14]:

- `blender-core`: run scripts in Blender via the CLI.
- `blender-animation`: animate the camera movement.
- `blender-rendering`: produce previews and the final image sequence.
- `blender-asset-qa`: check the meshes created for the scene.

Make sure the agent can see all four skills before copying the prompt. Neither MCP nor `blender-video-editing` is required for this single, unedited shot.

```text
Create a photorealistic 5-second product shot in Blender: an ivory glazed
ceramic espresso cup with a loop handle, filled with espresso, on a dark
walnut tabletop. Use Blender CLI and the installed blender-core,
blender-animation, and blender-rendering skills. Use blender-asset-qa
to check the meshes you create. Do not use MCP or download assets.

Art direction:
- Show the cup from a three-quarter angle, with the handle visible.
- Light it with one large, soft window source from camera left. Keep
  the highlights on the glaze controlled and the contact shadow visible.
- Use real-world scale. Give the rim and handle subtle bevels that catch
  the light. Add restrained roughness variation to the glaze and keep
  the wood grain aligned along the tabletop.
- Move the camera slowly sideways. Keep the cup in focus and avoid
  exaggerated depth of field, bloom, or lens flare.

Work in a new output directory. Never overwrite an existing .blend file.
Save the scene and the Python script used to build it.

First render the opening, middle, and closing frames in Cycles at
960×540. Inspect the actual images for floating geometry, clipping,
blown highlights, and focus. Fix any visible problems, then show me
the three frames and stop for approval.

After approval, render 5 seconds at 24 fps and 1920×1080 as a PNG
sequence, then encode it as an MP4. Verify that the video contains
120 frames and plays at the intended speed. Report the output paths.
```

In the three frames, check that the cup looks as though it rests on the wood and that the highlight on the glaze follows the curvature. Fix the scene before the final render if either looks wrong.

## Permissions, privacy, and reproducibility

- **Python is part of the execution surface.** An agent that can run Python in Blender has access to more than modeling commands. Work on a copy of the scene, keep the connection local, require approval for significant writes, and disable execution tools if the client lets you limit the workflow to inspection. Review skill scripts before running them. The community project's optional `Safe mode` analyzes the Python submitted by its MCP server; it is not a system sandbox [6, 9, 12].
- **Local does not mean private.** Blender may run locally while the model receives scene descriptions or images remotely. Use only a non-confidential `.blend` for trials, and leave asset downloads, external generation, and telemetry disabled or unconfigured until their use has been approved [6, 9, 10].
- **Pin Blender and the extensions.** For a pipeline, keep the Python script, inputs, Blender version, render engine, and export settings. Blender interprets arguments in order; set output options before triggering a render. To reproduce a live edit, keep the script or operations and the starting scene; the conversation alone is not enough [1, 3, 9].

## A pilot to make the decision

1. On a **disposable copy** of a `.blend`, prepare the same brief for each trial: create a simple stand of specified dimensions in a dedicated collection, keep the existing objects, and deliver a `.blend`, a `.glb`, and a PNG render. Prepare a checklist outside the prompt: dimensions and units, maximum evaluated triangle count, no open geometry on the part, collection name, and preservation of the reference objects.
2. Compare **CLI alone** with **CLI + `blender-core` and `blender-asset-qa`** in two fresh sessions using the same Blender version, model, client, brief, starting file, and budget. Measure rework and human interventions. Reopen the outputs, check scale and materials in the `.glb`, and inspect the rendered views. Keep the skills if they prevent rework or catch otherwise missed defects without making verification more burdensome.
3. If the use case includes live collaboration, add a separate trial: on an open copy with an unsaved change, ask the agent to identify the selection, produce a preview, and then modify only the authorized object. Compare **Blender Lab MCP** and **MCP for Blender** using the same client where possible. Check that the agent sees the correct state and the original remains intact; count the rounds of feedback before approval. Keep MCP only if access to live state or visual feedback genuinely speeds up this use case.

## Sources

Sources accessed on December 11, 2026. For sources on `main`, the features described are not a guarantee for every release.

1. [Blender 5.3 Manual — Command Line Arguments](https://docs.blender.org/manual/en/latest/advanced/command_line/arguments.html): background mode, Python, rendering, and argument order.
2. [libevm — `blender` skill](https://github.com/libevm/agent-skills/blob/main/skills/blender/SKILL.md): API, context, modes, and examples.
3. [EL4CTEO — `blender-core` 1.2.0](https://github.com/EL4CTEO/blender-skills/blob/main/skills/blender-core/SKILL.md): compatibility, execution workflow, and validation.
4. [EL4CTEO — Blender Agent Skills](https://github.com/EL4CTEO/blender-skills): scope and selective installation.
5. [EL4CTEO — `blender-asset-qa` 1.2.0](https://github.com/EL4CTEO/blender-skills/blob/main/skills/blender-asset-qa/SKILL.md): checks, profiles, and visual limitations.
6. [Claude Academy — Using the Blender Connector in Claude](https://academy.claude.com/tutorials/using-the-blender-connector-in-claude): installation, prerequisites, and the active scene.
7. [Blender Projects — Blender Lab MCP tool catalog](https://projects.blender.org/lab/blender_mcp/src/branch/main/readme_tools.rst): tools listed on `main`, accessed through the search index.
8. [Blender Projects — Blender Lab MCP repository](https://projects.blender.org/lab/blender_mcp): project, server, and Blender extension, accessed through the search index.
9. [ahujasid — MCP for Blender](https://github.com/ahujasid/mcp-for-blender): rename, add-on, previews, services, and telemetry.
10. [PyPI — `mcp-for-blender`](https://pypi.org/project/mcp-for-blender/): package version and requirements.
11. [Blender Python API — Using Operators](https://docs.blender.org/api/current/info_gotchas_operators.html): operator and context limitations.
12. [MCP for Blender — `Safe mode` source code](https://github.com/ahujasid/mcp-for-blender/blob/main/src/blender_mcp/safe_mode.py): scope of validation.
13. [EL4CTEO — `blender-rendering` 1.2.0](https://github.com/EL4CTEO/blender-skills/blob/main/skills/blender-rendering/SKILL.md): previews, batch rendering, and image sequences, accessed December 12, 2026.
14. [EL4CTEO — `blender-animation` 1.2.0](https://github.com/EL4CTEO/blender-skills/blob/main/skills/blender-animation/SKILL.md): keyframes, Actions, and motion review, accessed December 12, 2026.
15. [EL4CTEO — `blender-video-editing` 1.2.0](https://github.com/EL4CTEO/blender-skills/blob/main/skills/blender-video-editing/SKILL.md): Video Sequencer, export, and tracking in a graphical session, accessed December 12, 2026.

