-- AlterTable
ALTER TABLE "Deal" ADD COLUMN "boqSubmittedAt" DATETIME;

-- CreateTable
CREATE TABLE "_BoqItemToWorkOrder" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,
    CONSTRAINT "_BoqItemToWorkOrder_A_fkey" FOREIGN KEY ("A") REFERENCES "BoqItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_BoqItemToWorkOrder_B_fkey" FOREIGN KEY ("B") REFERENCES "WorkOrder" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "_BoqItemToWorkOrder_AB_unique" ON "_BoqItemToWorkOrder"("A", "B");

-- CreateIndex
CREATE INDEX "_BoqItemToWorkOrder_B_index" ON "_BoqItemToWorkOrder"("B");
