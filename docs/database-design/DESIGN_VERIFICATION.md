# Design verification — 10 Dec 2026

Schema reference: [Jumanah’s DDL at 0a14d73](https://github.com/ywnu/BASMAH/blob/0a14d7384136fec1cad5248839c84f1d14fedca9/sql/schema/01_create_tables.sql), reviewed 10 Dec 2026. Current implementation, not final team approval.

## Static checks performed

| Check | Result |
|---|---|
| DDL tables / columns | 8 / 37 |
| Primary keys / foreign keys / CHECK constraints | 8 / 10 / 5 |
| ERDPlus conceptual source | 8 entities / 10 relationships |
| Original relational ERDPlus | All existing columns and SQL types match after trimming label whitespace; all ten FK targets match |
| Difference | Users.PasswordHash VARCHAR(255) NULL is absent from original diagrams; now documented in current relational schema and dictionary |

The original exports are preserved for traceability. The current Mermaid diagram is generated from the DDL. Cardinality is mandatory one parent and optional many children for every FK. No changes were made to SQL or another member's branch.

## Review gates

- Team approval of domain values and FK policy.
- Decide whether optional authentication is required (not implemented).
- Regenerate original ERDPlus PNG exports if the instructor requires identical physical-model exports; current Mermaid diagram is provided as the updated alternative.
- Independently run the team's clean integration tests; this was static verification, not MySQL execution.

## Diagram follow-up — 10 Dec 2026

Jumanah reported agreement with the design documentation and provisional acceptance of all ten RESTRICT/CASCADE rules, pending final team approval. She requested the old diagram exports be updated. The editable conceptual and relational ERDPlus JSON sources now include PasswordHash; the physical source has explicit nullability and normalized label whitespace. Static comparison passed for all 37 column names, types, PK/UK flags and nullability, all ten FK targets and all ten conceptual relationship cardinalities. Two independently rendered SVG figures have been added and the report references them. Original PNGs are retained only as historical baseline images. No native ERDPlus import or export was executed; verify in ERDPlus if native PNG output is required. No SQL or other branch changed.
