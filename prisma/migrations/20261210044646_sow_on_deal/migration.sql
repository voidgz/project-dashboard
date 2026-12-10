/*
  Warnings:

  - You are about to drop the column `projectId` on the `SowItem` table. All the data in the column will be lost.
  - Added the required column `dealId` to the `SowItem` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_SowItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "dealId" INTEGER NOT NULL,
    "task" TEXT NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "SowItem_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_SowItem" ("done", "id", "task", "verified") SELECT "done", "id", "task", "verified" FROM "SowItem";
DROP TABLE "SowItem";
ALTER TABLE "new_SowItem" RENAME TO "SowItem";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
