# BASMAH — Database Architecture and Network Type

**Project:** BASMAH – Evidence & Source Tracking System  
**Owner:** Diyam — Database Design  
**Status:** Centralized MySQL architecture documented. Jumanah reports initial schema execution and constraint testing; the exact test host/network environment remains to be confirmed.

## 1. Database architecture

BASMAH is designed around a **centralized relational database** managed by **MySQL**. The current schema stores users, projects, claims, sources, evidence, reviews, version history, and activity logs in one database.

The current course deliverable focuses on the database schema and required SQL features: cascade behavior, triggers, transactions, indexing, and views. **A user interface or a database-to-interface connection is not required** under the instructor's updated instructions.

### Database-only logical structure

```text
[MySQL Client / SQL Editor]
            |
            v
[MySQL Database Server]
            |
            v
[BASMAH Centralized Database]
 Users | Projects | Sources | Claims
 Evidence | Reviews | Versions | ActivityLogs
```

The diagram illustrates a database administration/testing workflow. It does not imply that a custom web application, API, or distributed system has been implemented.

## 2. Network type and access model

- **Database organization:** Centralized, not distributed.
- **DBMS:** MySQL.
- **Access model:** MySQL follows a client–server model, even when the client and server run on the same computer.
- **Local development scenario:** A MySQL client or SQL editor can connect to a MySQL server on the same computer using `localhost`. This does **not** require a LAN or WAN.
- **LAN/WAN:** No LAN or WAN deployment is required for this project. If the database is later hosted on another machine, a LAN or other network connection could be configured, but that is outside the current project scope.

**Implementation verification:** The team should confirm whether the final SQL scripts were actually executed on a local MySQL server before describing `localhost` as the tested setup.

## 3. Database organization

| Functional area | Tables | Purpose |
|---|---|---|
| Identity and ownership | Users, Projects | Store users and projects they own |
| Claims and sources | Claims, Sources, Evidence | Connect claims with supporting evidence and sources |
| Review workflow | Reviews | Store review decisions |
| History and auditing | Versions, ActivityLogs | Record claim changes and user actions |

The Evidence table resolves the conceptual many-to-many association between Claims and Sources.

## 4. Integrity and SQL responsibilities

- Primary keys uniquely identify records.
- Foreign keys link related tables.
- The current schema defines `Users.Email` as UNIQUE.
- All ten FKs implement RESTRICT on delete and CASCADE on update; team approval remains pending.
- Transactions, triggers, views, and indexes have documented local tests by the assigned teammates; a clean integrated run remains pending.
- Final column names and foreign-key directions must match the approved EER diagram and the actual MySQL schema.

## 5. Scope and validation

**Designed/documented:** Centralized MySQL database structure, eight tables, relationships, and an access/network explanation. Jumanah reports executing the initial schema and constraint tests.

**Not required:** Custom frontend, API, or interface-to-database integration.

**Reported test environment:** Jumanah’s MySQL 8.0.41 / Workbench and disposable BASMAH_TEST database. Local read API smoke tests were reported on 2 Dec 2026. **Pending:** team approval and full integrated test; this design review did not independently execute MySQL.

**Related documents:** `DATA_DICTIONARY.md`, `RELATIONSHIPS.md`, `NORMALIZATION.md`.
