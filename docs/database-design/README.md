# Diyam — Database Design

**Project:** BASMAH | **Branch:** feature/database-design

Design documentation updated to the current schema-integration DDL on 10 Dec 2026. Eight entities/tables, 37 columns, eight primary keys, ten foreign keys and five domain CHECK constraints. Final team approval remains pending.

| Deliverable | File |
|---|---|
| Current relational diagram | [CURRENT_SCHEMA.md](CURRENT_SCHEMA.md) |
| Original conceptual ERD | [PNG](BASMAH-ER-Diagram.png), [editable ERDPlus](BASMAH-ER-Diagram.erdplus) |
| Original relational export (baseline) | [PNG](BASMAH-Relational%20Schema.png), [editable ERDPlus](BASMAH-Relational%20Schema.erdplus) |
| Data dictionary | [DATA_DICTIONARY.md](DATA_DICTIONARY.md) |
| Relationships and participation | [RELATIONSHIPS.md](RELATIONSHIPS.md) |
| Normalization and functional dependencies | [NORMALIZATION.md](NORMALIZATION.md) |
| Architecture | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Report section | [DATABASE_DESIGN_REPORT.md](DATABASE_DESIGN_REPORT.md) |
| Verification and pending decisions | [DESIGN_VERIFICATION.md](DESIGN_VERIFICATION.md) |

The original exports omit the optional PasswordHash column added later; use the current diagram for the physical schema. See the verification record before merging. Do not edit main directly.
