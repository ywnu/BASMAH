# BASMAH — Database Design Section (Draft for Final Report)

**Project:** BASMAH – Evidence & Source Tracking System  
**Section owner:** Diyam — Database Design  
**Document status:** Updated design baseline matched to current schema-integration DDL; pending team approval. Schema reference: [Jumanah’s DDL at 0a14d73](https://github.com/ywnu/BASMAH/blob/0a14d7384136fec1cad5248839c84f1d14fedca9/sql/schema/01_create_tables.sql), reviewed 10 Dec 2026. Current implementation, not final team approval.

## 1. Introduction and Database Design Overview

BASMAH is a proposed relational database system for organizing projects, claims, supporting sources, evidence, review decisions, and change history. The database design aims to make each claim traceable to its project, author, evidence, source, and reviewer while reducing unnecessary duplication of data. MySQL is the database management system used for the team's initial schema implementation.

## Problem Statement

Projects that collect claims and supporting references need a consistent way to record which source supports which claim, who submitted or reviewed it, and how it changed over time. Without structured relational records, these links can become difficult to trace and review. BASMAH proposes a centralized database to organize these connections. This is the project's intended problem to address, not a claim about a measured existing deployment.

## Objectives

1. Design a relational schema that organizes users, projects, claims, sources, evidence, reviews, and history.
2. Define clear primary keys, foreign keys, and relationships to support traceability and referential integrity.
3. Reduce avoidable duplication by separating information into related tables and documenting normalization considerations.
4. Support recording review decisions and claim changes in dedicated tables.
5. Provide a schema that the team can implement and validate using MySQL, including the SQL features required by the instructor.

## 2. Entities and Attributes

The proposed schema consists of eight entities:

| Entity | Primary Key | Main attributes | Purpose |
|---|---|---|---|
| Users | UserID | FullName, Email, PasswordHash (optional), Role | Store users and their roles |
| Projects | ProjectID | ProjectName, Description, OwnerID (FK) | Store projects owned by users |
| Sources | SourceID | Title, URL, SourceType | Store reference sources |
| Claims | ClaimID | ProjectID (FK), CreatedBy (FK), ClaimText, Status | Store statements to be supported and reviewed |
| Evidence | EvidenceID | ClaimID (FK), SourceID (FK), EvidenceText, EvidenceType | Link claims to sources with supporting evidence |
| Reviews | ReviewID | ClaimID (FK), ReviewerID (FK), Decision, ReviewDate | Record review decisions |
| Versions | VersionID | ClaimID (FK), ChangedBy (FK), PreviousText, ChangedAt | Record previous claim text and editor |
| ActivityLogs | LogID | UserID (FK), Action, ActionDate | Record user activity |

The current schema's types, nullability, keys, and constraints are documented in `DATA_DICTIONARY.md`.

## 3. Relationships and Cardinalities

The design currently specifies ten one-to-many (1:N) relationships:

1. Users → Projects (owns)
2. Users → Claims (creates)
3. Projects → Claims (contains)
4. Claims → Evidence (has evidence)
5. Sources → Evidence (provides)
6. Claims → Reviews (receives)
7. Users → Reviews (performs)
8. Claims → Versions (has versions)
9. Users → Versions (changes)
10. Users → ActivityLogs (generates)

The conceptual many-to-many (M:N) relationship between Claims and Sources is resolved through the associative entity Evidence. Each Evidence row refers to one Claim and one Source, and may include evidence-specific text and type. These cardinalities are represented in the current ER diagram and relational schema. See `RELATIONSHIPS.md` for the detailed descriptions and foreign-key targets.

## 4. Normalization

The proposed schema was organized to support the first three normal forms:

- **1NF:** Tables use primary keys, atomic column values, and separate rows for repeated evidence, reviews, and version events.
- **2NF:** Each proposed table uses a single-column primary key, so no partial dependency on a subset of that primary key can exist. Other candidate keys must still be considered.
- **3NF:** User, project, and source facts are stored in their respective tables rather than repeatedly copied into claims, evidence, or reviews. Formal 3NF verification requires checking all functional dependencies and business rules.

Under the declared candidate keys and explicitly documented functional-dependency assumptions, the eight relations satisfy 3NF. Unmodeled business-rule dependencies remain subject to team review. Detailed reasoning and caveats are in `NORMALIZATION.md`.

## 5. Database Architecture and Network Type

BASMAH uses a **centralized MySQL database design**. The project scope is database modeling, SQL implementation, and testing; a custom interface or interface-to-database connection is **not required** under the instructor's updated guidance.

```text
MySQL Client / SQL Editor
            |
            v
     MySQL Server
            |
            v
BASMAH Centralized Database
```

MySQL uses a **client–server access model**. If the client and server run on the same computer using `localhost`, no LAN or WAN is required. A networked deployment is not part of the current project requirements. The actual testing environment must be confirmed by the implementation team before describing it as completed. See `ARCHITECTURE.md`.

## 6. Integrity and Design Considerations

- Every proposed table has a primary key.
- Ten foreign-key columns represent the documented relationships.
- Users.Email is UNIQUE in the initial MySQL schema.
- Foreign keys are NOT NULL in the initial MySQL schema; the current DDL implements ON DELETE RESTRICT and ON UPDATE CASCADE on all ten FKs, pending team approval.
- Deletion policies should protect review, evidence, and change history.
- Five domain CHECK constraints are implemented; see DATA_DICTIONARY.md. PasswordHash is nullable and no login is implemented. Domain values and FK policy still await team approval.

## 7. ER Diagram and Relational Schema

The current ER diagram shows eight entities, their attributes and keys, and ten relationships. The relational schema shows the corresponding eight tables and ten foreign keys. The design has been checked against Jumanah's initial MySQL schema, including `Reviews.ReviewDate` as `DATETIME` and `Versions.PreviousText` as required.

### ER Diagram

![BASMAH updated ER Diagram](BASMAH-ER-Diagram-current.svg)

Editable source: [BASMAH-ER-Diagram.erdplus](BASMAH-ER-Diagram.erdplus)

### Current relational schema (37 columns)

```mermaid
erDiagram
    Users {
        INT UserID PK
        VARCHAR(100) FullName
        VARCHAR(150) Email UK
        VARCHAR(255) PasswordHash "nullable"
        VARCHAR(30) Role
    }
    Projects {
        INT ProjectID PK
        VARCHAR(150) ProjectName
        TEXT Description "nullable"
        INT OwnerID FK
    }
    Sources {
        INT SourceID PK
        VARCHAR(200) Title
        VARCHAR(500) URL "nullable"
        VARCHAR(50) SourceType
    }
    Claims {
        INT ClaimID PK
        INT ProjectID FK
        INT CreatedBy FK
        TEXT ClaimText
        VARCHAR(30) Status
    }
    Evidence {
        INT EvidenceID PK
        INT ClaimID FK
        INT SourceID FK
        TEXT EvidenceText
        VARCHAR(30) EvidenceType
    }
    Reviews {
        INT ReviewID PK
        INT ClaimID FK
        INT ReviewerID FK
        VARCHAR(30) Decision
        DATETIME ReviewDate
    }
    Versions {
        INT VersionID PK
        INT ClaimID FK
        INT ChangedBy FK
        TEXT PreviousText
        DATETIME ChangedAt
    }
    ActivityLogs {
        INT LogID PK
        INT UserID FK
        VARCHAR(100) Action
        DATETIME ActionDate
    }
    Users ||--o{ Projects : owns
    Projects ||--o{ Claims : contains
    Users ||--o{ Claims : creates
    Claims ||--o{ Evidence : has_evidence
    Sources ||--o{ Evidence : provides
    Claims ||--o{ Reviews : receives
    Users ||--o{ Reviews : performs
    Claims ||--o{ Versions : has_versions
    Users ||--o{ Versions : edits
    Users ||--o{ ActivityLogs : generates
```

### Updated relational schema figure (37 columns)

![BASMAH updated Relational Schema](BASMAH-Relational-Schema-current.svg)

Editable source: [BASMAH-Relational Schema.erdplus](BASMAH-Relational%20Schema.erdplus)

**Note:** The updated ERDPlus sources and SVG figures include PasswordHash. The original PNGs remain historical baseline images. The five CHECK domains are recorded in the data dictionary. Jumanah confirmed design alignment and provisionally accepted the FK policy on 10 Dec 2026 (reported team feedback); final team approval remains pending. Native ERDPlus rendering has not been tested.

## 8. Conclusion

The current BASMAH design documents an eight-entity relational model with explicit keys and relationships. Its separation of users, projects, claims, evidence, sources, reviews, and history provides a foundation for implementing a traceable evidence-management database. The ER diagram and relational schema are prepared and have been checked against the team's initial MySQL DDL. Static review confirms the current 8 tables, 37 columns, 8 PKs, 10 FKs and five CHECK constraints. Final approval depends on agreeing on business rules and verifying the team's final MySQL scripts.

## Related design files

- `DATA_DICTIONARY.md` — detailed table/column definitions
- `RELATIONSHIPS.md` — relationship meanings, cardinalities, foreign keys
- `NORMALIZATION.md` — 1NF, 2NF, and 3NF analysis
- `ARCHITECTURE.md` — centralized architecture and network type
