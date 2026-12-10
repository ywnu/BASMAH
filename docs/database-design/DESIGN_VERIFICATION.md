# Design verification — 10 Dec 2026

Schema reference: [Jumanah's DDL at 0a14d73](https://github.com/ywnu/BASMAH/blob/0a14d7384136fec1cad5248839c84f1d14fedca9/sql/schema/01_create_tables.sql). Design reviewed against the current schema; final team approval and integration remain pending.

## Static checks performed

| Check | Result |
|---|---|
| DDL tables / columns | 8 / 37 |
| Primary keys / foreign keys / CHECK constraints | 8 / 10 / 5 |
| Updated conceptual ERDPlus source | 8 entities / 10 relationships; includes PasswordHash |
| Updated relational ERDPlus source | All 37 column names, SQL types, PK/UK flags and nullability match; all ten FK targets match |
| Relationship cardinalities | All ten match: exactly one parent and zero or more children |
| Users.PasswordHash | VARCHAR(255) NULL, present in both updated editable diagrams and the physical schema |

## Current diagram deliverables

- [Conceptual ERDPlus](BASMAH-ER-Diagram.erdplus) and [updated SVG](BASMAH-ER-Diagram-current.svg)
- [Relational ERDPlus](BASMAH-Relational%20Schema.erdplus) and [updated SVG](BASMAH-Relational-Schema-current.svg)
- [Current Mermaid diagram](CURRENT_SCHEMA.md)
- [Database design report](DATABASE_DESIGN_REPORT.md)

The original 36-column PNG exports are retained only as historical baseline images. The report references the updated SVGs, not the old PNGs. The SVGs were rendered independently from the verified schema; native ERDPlus import/export was not executed by the author. Verify native rendering if the instructor specifically requires ERDPlus-generated images.

## Review status

On 10 Dec 2026, Jumanah reported that she reviewed commit c333ae1 in PR #4, confirmed PasswordHash in the updated ERDPlus sources and confirmed the SVGs and report match the current schema. She reported no further technical design changes were required. Her two documentation follow-ups are addressed by this update and the revised PR description.

Diyam confirmed agreement with the five current CHECK domains and ON DELETE RESTRICT / ON UPDATE CASCADE for all ten FKs. Jumanah provisionally agreed with these policies; final team-wide approval remains pending. PasswordHash is nullable and does not imply implemented authentication.

## Remaining team-level gates

- Final team approval of the domain values and FK policy.
- Clean integrated MySQL validation by the team.
- Final PR review and conflict/mergeability verification before authorized merge.

This verification is static, not an independent MySQL runtime test. No SQL or other member's branch was changed. Do not merge until the team approves.
