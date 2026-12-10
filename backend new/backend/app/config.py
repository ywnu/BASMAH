"""Settings read from the .env file + allowed values.

The allowed values below are PROVISIONAL (the schema does not fix them yet).
When Jumanah / Diyam confirm the final values, change them here only.
"""
import os
from dotenv import load_dotenv

load_dotenv()

DB_HOST = os.getenv("DB_HOST", "127.0.0.1")
DB_PORT = int(os.getenv("DB_PORT", "3306"))
DB_USER = os.getenv("DB_USER", "root")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")
DB_NAME = os.getenv("DB_NAME", "BASMAH")
DB_POOL_SIZE = int(os.getenv("DB_POOL_SIZE", "5"))

# Provisional allowed values (same as used in sql/operations/02_seed_data.sql)
CLAIM_STATUSES = ["Pending", "Verified", "Disputed", "Rejected"]
EVIDENCE_TYPES = ["Study", "Expert Statement", "Reference Data", "Social Media Post"]
REVIEW_DECISIONS = ["Approve", "Reject", "NeedsMoreEvidence"]
USER_ROLES = ["Admin", "Researcher", "Reviewer"]
SOURCE_TYPES = ["Article", "Report", "Website", "Book", "Dataset"]
