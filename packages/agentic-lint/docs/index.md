---
layout: home

hero:
  name: "@reliquary/agentic-lint"
  text: "An oxlint preset for agent-written TypeScript."
  tagline: The 18 anti-slop rules, value alignment and unused-import removal, in one config for oxlint.config.ts.
  actions:
    - theme: brand
      text: Guide
      link: /agentic-lint/agentic-lint
    - theme: alt
      text: Rules
      link: /agentic-lint/agentic-lint#rules

features:
  - title: Anti-slop rules
    details: "All 18 rules of anti-slop: casts need a stated invariant, no unknown parameters, no ad hoc typeof narrowing and more."
    link: /agentic-lint/agentic-lint#rules
    linkText: See the rules
  - title: Aligned values
    details: "agentic-lint/align-values aligns object, interface, type and class members, with the same result as @stylistic/key-spacing."
    link: /agentic-lint/agentic-lint#align-values
    linkText: How alignment works
  - title: Runs in oxlint
    details: "No ESLint and no typescript package. The custom rules run through oxlint's JavaScript plugin support."
    link: /agentic-lint/agentic-lint#install
    linkText: How to install
---
