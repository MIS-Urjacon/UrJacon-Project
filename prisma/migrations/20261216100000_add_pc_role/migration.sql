-- PC has full operational page/data access, while Settings remains admin-only.
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'pc';
