---
version: alpha
name: Wait What?
description: Dark editorial index and long-form technical study reader.
omitted:
  - section: rounded
    reason: "Site-authored surfaces and controls use square corners; Pagefind control shapes are not specified."
colors:
  canvas: "#10191b"
  surface: "#172326"
  primary: "#79d3ae"
  text: "#e4ede7"
  heading: "#edf3ee"
  body: "#d1dcd5"
  muted: "#9fb6ae"
  quiet: "#799189"
  link: "#a7d8c2"
typography:
  editorial-body:
    fontFamily: "Georgia, 'Times New Roman', serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.8
  editorial-heading:
    fontFamily: "Georgia, 'Times New Roman', serif"
    fontSize: 25px
    fontWeight: 600
    lineHeight: 1.2
  instrument-title:
    fontFamily: "DM Mono, 'SFMono-Regular', Consolas, 'Liberation Mono', monospace"
    fontWeight: 700
    lineHeight: 0.98
    letterSpacing: "-0.09em"
  technical-label:
    fontFamily: "DM Mono, 'SFMono-Regular', Consolas, 'Liberation Mono', monospace"
    fontSize: 10px
    fontWeight: 400
    lineHeight: 1.5
spacing:
  shell-wide: 56px
  shell-medium: 28px
  shell-narrow: 16px
  section-gap: 52px
  content-inset: 24px
components:
  page:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.text}"
  search:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.body}"
  privacy-panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.body}"
  study-heading:
    textColor: "{colors.heading}"
  site-header:
    textColor: "{colors.muted}"
  study-metadata:
    textColor: "{colors.quiet}"
  study-link:
    textColor: "{colors.link}"
  privacy-actions:
    textColor: "{colors.primary}"
---

## Overview

Wait What? is a dark, text-first index of technical studies with a long-form reader. Prioritize readable research, clear study navigation, and a restrained technical-instrument frame. `src/styles/global.css` is authoritative; these tokens mirror its current reusable values and must be updated alongside it, not treated as a second theme source.

## Colors

Use the canvas for the page and the surface for inset panels. Mint is the restrained signal for links, indices, focus, and selected/latest emphasis; do not make every element an accent. Use body and muted text for reading and supporting information, and quiet text for secondary metadata. Keep rules and frames subtle against the dark canvas. The declared dark color scheme is the only theme.

## Typography

Use the Georgia editorial face for study prose, descriptions, and section headings. Use DM Mono for titles, navigation, metadata, counts, and technical labels; its stylesheet import is the font source. Large page titles are tightly tracked and responsive. Keep prose comfortable and dense metadata compact; do not substitute a generic sans-serif system.

## Layout

Center content in a 1400px maximum shell. The home page introduces the collection, then search, then its newest-first numbered study list. Study pages pair a main reading column with a table of contents; the reader's heading levels two and three populate that contents list. At widths up to 860px, stack the contents above the article; up to 560px, make its entries a single column. At 760px and below, study rows move category beneath the title and description. Preserve the existing shell gutters: 56px wide, 28px medium, and 16px narrow.

## Elevation & Depth

Use thin borders and inset dark surfaces rather than layered cards. The privacy panel alone has a broad translucent backdrop shadow to distinguish the open settings panel from the page. Do not add elevation to study rows or ordinary content.

## Shapes

Keep site-authored frames, rows, tables, and privacy buttons square-cornered. The interface uses borders, alignment, and small mint corner marks—not rounded cards or pills—to establish structure. Pagefind supplies its own controls; do not assume or prescribe their corner shape.

## Motion & Micro-interaction

Native in-page scrolling is smooth by default and becomes automatic when `prefers-reduced-motion: reduce` is active. Keep visible keyboard focus: links use a 2px mint outline; privacy controls use a 2px light outline. Hover may shift link or button color, but must not be the only indication of interaction.

## Voice & Content Strategy

Use concise, descriptive labels and an editorial, technically literate voice. Study titles and descriptions should explain the subject plainly; metadata should remain compact and factual. Do not invent status labels, categories, or page controls that the content and interface do not provide.

## Components

- **Study index row:** Keep its ordinal, linked title, short description, and theme aligned as one entry. The newest study alone receives a mint edge and “Latest study” label.
- **Study reader:** Present the title, description, theme and date metadata before the rendered study. Preserve readable heading hierarchy, paragraphs, lists, and inline links.
- **Contents:** Include only level-two and level-three study headings, link directly to their anchors, and keep the contents navigation out of search indexing.
- **Search:** Use the existing Pagefind input, summary, and results in the dark search section; do not invent filters or result controls.
- **Privacy settings:** The fixed panel offers only “Accept analytics” and “Refuse analytics,” with a separate “Privacy settings” entry point. Analytics is optional; advertising storage and advertising features remain disabled. Keep its status message announced politely and its expanded state exposed to assistive technology.
- **Study content:** Inline code uses mint on a dark inset; fenced code scrolls horizontally rather than wrapping. If Mermaid rendering fails, preserve the original escaped code block. Tables retain their borders and may scroll horizontally on narrow screens. Images remain within the reading width.

## Do's and Don'ts

- Do keep the dark editorial palette, serif reading face, and mono technical labels consistent across pages.
- Do preserve visible focus, semantic headings, and reduced-motion behavior.
- Do let long code and tables scroll within their own content areas on small screens.
- Don't add a light theme, rounded-card vocabulary, unsupported controls, or new token values without changing the authoritative stylesheet.
- Don't describe analytics as required or enable advertising features.
