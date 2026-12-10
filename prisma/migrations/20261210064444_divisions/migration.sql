/*
  Divisions. Existing deals, SOW tasks and BoQ items are moved to INFRASTRUCTURE
  (change a deal's divisions on its Overview); each deal's SOW exclusions move to DealDivision.
*/
-- AlterTable
ALTER TABLE "User" ADD COLUMN "division" TEXT;

-- CreateTable
CREATE TABLE "DealDivision" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "dealId" INTEGER NOT NULL,
    "division" TEXT NOT NULL,
    "sowExclusions" TEXT,
    CONSTRAINT "DealDivision_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Backfill: every existing deal becomes an Infrastructure deal, keeping its SOW exclusions.
INSERT INTO "DealDivision" ("dealId", "division", "sowExclusions") SELECT "id", 'INFRASTRUCTURE', "sowExclusions" FROM "Deal";

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_BoqItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "dealId" INTEGER NOT NULL,
    "division" TEXT NOT NULL,
    "partNo" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "qty" INTEGER NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'pcs',
    "unitPrice" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "BoqItem_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_BoqItem" ("dealId", "division", "description", "id", "partNo", "qty", "unit", "unitPrice") SELECT "dealId", 'INFRASTRUCTURE', "description", "id", "partNo", "qty", "unit", "unitPrice" FROM "BoqItem";
DROP TABLE "BoqItem";
ALTER TABLE "new_BoqItem" RENAME TO "BoqItem";
CREATE TABLE "new_Deal" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "title" TEXT NOT NULL,
    "customer" TEXT NOT NULL,
    "site" TEXT,
    "pic" TEXT,
    "boqSubmittedAt" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "ownerId" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Deal_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Deal" ("boqSubmittedAt", "createdAt", "customer", "id", "ownerId", "pic", "site", "status", "title") SELECT "boqSubmittedAt", "createdAt", "customer", "id", "ownerId", "pic", "site", "status", "title" FROM "Deal";
DROP TABLE "Deal";
ALTER TABLE "new_Deal" RENAME TO "Deal";
CREATE TABLE "new_SowItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "dealId" INTEGER NOT NULL,
    "division" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "phase" TEXT NOT NULL DEFAULT '',
    "group" TEXT,
    "task" TEXT NOT NULL,
    "assignee" TEXT,
    "startDate" DATETIME,
    "days" INTEGER,
    "issue" TEXT,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "SowItem_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_SowItem" ("division", "assignee", "days", "dealId", "done", "group", "id", "issue", "phase", "position", "startDate", "task", "verified") SELECT 'INFRASTRUCTURE', "assignee", "days", "dealId", "done", "group", "id", "issue", "phase", "position", "startDate", "task", "verified" FROM "SowItem";
DROP TABLE "SowItem";
ALTER TABLE "new_SowItem" RENAME TO "SowItem";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "DealDivision_dealId_division_key" ON "DealDivision"("dealId", "division");
