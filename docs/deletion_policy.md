# BASMAH – Deletion and Update Policy

**Owner:** Hanan Almutairi  
**Role:** Integrity & Transactions  
**Branch:** `feature/integrity-transactions`  
**Status:** Proposed – Pending Team Approval

## 1. Purpose

This document defines the proposed ON DELETE and ON UPDATE rules for the ten foreign key relationships in the BASMAH database.

The objective is to maintain referential integrity and protect important historical records.

## 2. Proposed Referential Actions

| Foreign Key Relationship | ON DELETE | ON UPDATE |
|---|---|---|
| Projects → Users | RESTRICT | CASCADE |
| Claims → Projects | RESTRICT | CASCADE |
| Claims → Users | RESTRICT | CASCADE |
| Evidence → Claims | RESTRICT | CASCADE |
| Evidence → Sources | RESTRICT | CASCADE |
| Reviews → Claims | RESTRICT | CASCADE |
| Reviews → Users | RESTRICT | CASCADE |
| Versions → Claims | RESTRICT | CASCADE |
| Versions → Users | RESTRICT | CASCADE |
| ActivityLogs → Users | RESTRICT | CASCADE |

## 3. Deletion Policy

RESTRICT is proposed for all ten foreign key relationships.

Reasons:
- Prevent accidental deletion of related records.
- Preserve evidence and review history.
- Protect claim versions.
- Maintain activity log records.
- Avoid losing important project information.

## 4. Update Policy

CASCADE is proposed for all ten relationships.

If a referenced primary key is updated, the corresponding foreign key values will be updated automatically.

Since primary keys use AUTO_INCREMENT, changing IDs is not expected during normal operation.

## 5. Testing Considerations

- Use disposable test records.
- Verify that deleting referenced parent records is rejected.
- Verify that historical records remain intact.
- Never perform destructive tests on important project data.

## 6. Approval

This policy is a proposal and requires team approval before modifying the database schema.

## 7. Referential Integrity and Transaction Test Results

### 7.1 ON DELETE RESTRICT

- Attempted to delete a user referenced by a project.
- MySQL rejected the deletion with Error Code 1451.
- Result: PASSED.

### 7.2 ON UPDATE CASCADE

- Updated a user's UserID.
- The related project's OwnerID was automatically updated.
- Verified that both IDs matched.
- Executed ROLLBACK to undo temporary changes.
- Result: PASSED.

### 7.3 ROLLBACK Test

- Inserted a temporary test user.
- Verified that the record existed before rollback.
- Executed ROLLBACK.
- Verified that the record no longer existed.
- Result: PASSED.

### 7.4 COMMIT Test

- Inserted a test user.
- Executed COMMIT.
- Verified that the record remained in the database.
- Result: PASSED.

### 7.5 Cleanup

- Temporary test records were rolled back where applicable.
- The COMMIT test record was retained for verification.

### Conclusion

The tested RESTRICT, CASCADE, COMMIT, and ROLLBACK behaviors worked as expected.

## 8. Integrity Constraint Test Results

The following integrity constraint tests were executed in MySQL Workbench.

### 8.1 PRIMARY KEY

- Attempted to insert a duplicate UserID (900).
- MySQL rejected the insertion with Error Code 1062.
- Result: PASSED.

### 8.2 UNIQUE

- Attempted to insert a duplicate Email address.
- MySQL rejected the insertion with Error Code 1062.
- Result: PASSED.

### 8.3 NOT NULL

- Attempted to insert a user with a NULL FullName.
- MySQL rejected the insertion with Error Code 1048.
- Result: PASSED.

### 8.4 FOREIGN KEY

- Attempted to insert a project with a non-existing OwnerID (99999).
- MySQL rejected the insertion with Error Code 1452.
- Result: PASSED.

### 8.5 Cleanup

- Checked temporary test users with UserID 900, 901, and 902.
- Two test records were found.
- Deleted the temporary users.
- Verified that no matching test records remained.
- Result: PASSED.

### Conclusion

All four tested integrity constraints behaved as expected. Temporary test records were cleaned up successfully.

## 9. Transaction Visibility and Commit/Rollback Tests

### 9.1 Test Setup

- Opened two independent MySQL connections.
- Session A: Connection ID 9.
- Session B: Connection ID 56.
- Database: BASMAH.
- Storage Engine: InnoDB.
- Both sessions accessed the same database.

### 9.2 COMMIT Visibility Test

- Started a transaction in Session A.
- Inserted a test user:
  - UserID: 1000035
  - FullName: Isolation Test 2
  - Email: isolation_test2@basmah.com
- Queried the record from Session B before COMMIT.
- The record was not visible (0 rows returned).
- Executed COMMIT in Session A.
- Queried the record again from Session B.
- The record became visible (1 row returned).

**Result: PASSED.**

### 9.3 ROLLBACK Visibility Test

- Started a new transaction in Session A.
- Inserted a temporary test user:
  - FullName: Rollback Test
  - Email: rollback_test_2026@basmah.com
- Queried the record from Session B before ROLLBACK.
- The record was not visible (0 rows returned).
- Executed ROLLBACK in Session A.
- Queried the record again from Session B.
- The record remained absent (0 rows returned).

**Result: PASSED.**

### 9.4 Conclusion

The tests demonstrated that uncommitted changes were not visible to the second database session.

After COMMIT, the inserted record became visible to Session B.

After ROLLBACK, the temporary record remained absent.

The observed results were consistent with the expected transaction visibility behavior.

**Overall Result: PASSED.**