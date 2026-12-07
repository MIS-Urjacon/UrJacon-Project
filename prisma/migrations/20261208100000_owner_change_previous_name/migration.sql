-- Owner Change: the owner's name before the change is kept with the page row (the case itself then carries the new name).
ALTER TABLE "owner_change" ADD COLUMN "previous_owner_name" TEXT;
