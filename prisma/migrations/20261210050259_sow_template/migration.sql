/*
  Warnings:

  - You are about to drop the column `progress` on the `Project` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Deal" ADD COLUMN "pic" TEXT;
ALTER TABLE "Deal" ADD COLUMN "site" TEXT;
ALTER TABLE "Deal" ADD COLUMN "sowExclusions" TEXT;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Project" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "dealId" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Project_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Project" ("createdAt", "dealId", "id", "name") SELECT "createdAt", "dealId", "id", "name" FROM "Project";
DROP TABLE "Project";
ALTER TABLE "new_Project" RENAME TO "Project";
CREATE UNIQUE INDEX "Project_dealId_key" ON "Project"("dealId");
CREATE TABLE "new_SowItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "dealId" INTEGER NOT NULL,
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
INSERT INTO "new_SowItem" ("dealId", "done", "id", "task", "verified") SELECT "dealId", "done", "id", "task", "verified" FROM "SowItem";
DROP TABLE "SowItem";
ALTER TABLE "new_SowItem" RENAME TO "SowItem";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
