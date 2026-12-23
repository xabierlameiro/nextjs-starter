---
name: domain-language
description: Keep one glossary of domain terms in CONTEXT.md. Use when naming or renaming a domain concept, or when two words are used for the same thing.
---

# Domain language

Use one name per concept in code, commits and conversation. The glossary is `CONTEXT.md` at
the repository root. A repository with several bounded contexts has a `CONTEXT-MAP.md`
there instead, pointing to one `CONTEXT.md` per context.

## When to update

Add or change an entry in the same turn as the decision when:

- a new domain concept appears (an entity or a lifecycle state);
- someone picks one name over a synonym;
- a review finds two names for the same thing and one is chosen.

Fill the glossary as concepts appear, not up front. An empty glossary is better than a
wrong one.

## What belongs

Only words a domain expert, such as a customer or product owner, would recognise.

Leave out file paths, framework terms (Server Action, Route Handler, store), library
objects and class names. Those belong in code or instruction files.

## Entry format

```markdown
### <Canonical term>

<One paragraph in plain English, without implementation details.>

_Avoid_: "<rejected synonym>" (<reason>).
```

Example:

```markdown
### Booking

A confirmed reservation of a room for a date range, paid for by one guest.

_Avoid_: "Reservation" (also covers unpaid holds), "Order" (payment provider wording).
```

## When code and glossary disagree

1. Point out the mismatch.
2. Propose renaming the code or changing the glossary.
3. Wait for the decision; do not rename silently.

When a term is renamed, keep the old one under `_Avoid_` so older history stays
searchable.

Adapted from https://github.com/mattpocock/skills (MIT). See THIRD_PARTY_NOTICES.md.
