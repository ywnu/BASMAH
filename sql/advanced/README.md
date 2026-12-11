# Bayader — Views, Triggers & Indexing

**Project:** BASMAH (MySQL database course project)

**Assigned branch:** `feature/views-triggers-indexes`

## Implemented Tasks

### 1. Views — `04_views.sql`

Created `vw_ClaimEvidenceSources` to combine claims, evidence, and source information into a single view.

This view simplifies data retrieval and reduces the need to write repeated JOIN queries.

### 2. Triggers — `05_triggers.sql`

Created `trg_claim_after_insert`, an AFTER INSERT trigger on the Claims table.

The trigger automatically records the following information in the existing ActivityLogs table:

- UserID from NEW.CreatedBy.
- Action containing the newly created ClaimID.
- ActionDate using NOW().

The existing ActivityLogs schema was preserved without structural changes.

### 3. Indexes — `06_indexes.sql`

Created `idx_claims_status` on the Status column of the Claims table to support efficient filtering by claim status.

Existing primary key and foreign key indexes were reviewed to avoid duplicate indexes.

## Testing and Validation

| Test | Result |
|---|---|
| Schema compatibility | PASS |
| View creation | PASS |
| View data retrieval using test records | PASS |
| Trigger creation | PASS |
| Automatic audit log insertion | PASS |
| Transaction rollback | PASS |
| Index creation using SHOW INDEX | PASS |
| Index selection using EXPLAIN | PASS |

The EXPLAIN output confirmed that MySQL selected `idx_claims_status` when filtering claims by status.

Temporary test records were managed using transactions and rollback.

## Deliverables

- `04_views.sql`
- `05_triggers.sql`
- `06_indexes.sql`
- Testing screenshots
- Implementation documentation

## Weekly Checkpoints

- **Week 12:** Schema dependencies reviewed.
- **Week 13:** SQL implementation and local testing completed.
- **Week 14:** Final documentation, integration review, and pull request submission.

## Completion Checklist

- [x] Matches the reviewed schema and MySQL syntax.
- [x] View implemented and tested.
- [x] Trigger implemented and tested.
- [x] Index implemented and tested.
- [x] Duplicate indexes avoided.
- [x] Test results documented.
- [x] Testing screenshots organized.
- [x] SQL files and documentation committed to the assigned branch.
- [x] Pull request opened for integration review.

**Important:** Do not edit `main` directly. Coordinate shared table definitions with Jumanah and Diyam.
## Integration Testing Results - December 10, 2026

Integration testing was completed successfully using MySQL 8.0.41
in an isolated database named `BASMAH_INTEGRATION_TEST`.

The original BASMAH database and SQL implementation were preserved.

### Integration Validation

| Test | Expected Result | Actual Result | Status |
|---|---|---|---|
| Schema creation | 8 tables | 8 tables | PASS |
| Foreign keys | 10 | 10 | PASS |
| CHECK constraints | 5 | 5 | PASS |
| Seed data | All records inserted | All records inserted | PASS |
| Data quality checks | 5 empty results | 5 empty results | PASS |
| SQL queries | 19 successful queries | 19 successful queries | PASS |
| View retrieval | 16 rows | 16 rows | PASS |
| Trigger execution | 1 automatic activity log | 1 activity log | PASS |
| Claim rollback | 0 remaining records | 0 | PASS |
| Activity log rollback | 0 remaining records | 0 | PASS |
| Index creation | idx_claims_status | idx_claims_status | PASS |
| Index usage | Index selected by MySQL | Index selected | PASS |

### Final Database Verification

| Table | Final Record Count |
|---|---:|
| Users | 6 |
| Projects | 3 |
| Sources | 8 |
| Claims | 12 |
| Evidence | 16 |
| Reviews | 12 |
| Versions | 5 |
| ActivityLogs | 0 |

### Integration Testing Screenshots

- [Data Quality Checks](screenshots/05_integration_data_quality.png)
- [View Validation](screenshots/06_integration_view.png)
- [Trigger Validation](screenshots/07_integration_trigger.png)
- [Index Validation](screenshots/08_integration_index.png)
- [Final Verification](screenshots/09_integration_final_verification.png)

### Integration Conclusion

All SQL integration tests passed successfully.
The Views, Triggers, and Indexes are compatible with the reviewed
schema and seed data without changes to the original SQL implementation.

MySQL selected idx_claims_status during EXPLAIN.
Note 1003 was informational and did not indicate an error.

Database integration testing is complete.
Frontend and backend integration testing remains pending.
Final branch merging is subject to team approval.

