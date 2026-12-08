# Rationale

## Context

The owner requested five features, asked for lightweight defaults and customization, reviewed recommendations and approved implementation. The existing domain model already chooses folders as databases, references by ID, local indexing and kinds as templates.

## Options considered

Full compressed snapshots reuse the sealed store without making recovery depend on an entire delta chain. Delta chains reduce size further but add damage recovery and compaction complexity. Hosted search and database services add cost and violate the offline model. Persisting a plaintext index would expose content.

## Rationale

Use automatic bounded history plus deliberate kept versions. Derive search and connections in memory. Extend existing metadata with backward compatible defaults. Use existing compact PassUI surfaces, not a redesigned header or editor. Verify in the same real window, never tests, Python or another browser, following the owner's standing instructions.
