-- CreateEnum
CREATE TYPE "Slot" AS ENUM ('BREAKFAST', 'LUNCH', 'ALL_DAY');

-- CreateTable
CREATE TABLE "MenuItem" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "outletId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "station" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "priceRupees" DECIMAL(10,2) NOT NULL,
    "veg" BOOLEAN NOT NULL,
    "slot" "Slot" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sourceRow" INTEGER NOT NULL,

    CONSTRAINT "MenuItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MenuItem_companyId_idx" ON "MenuItem"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "MenuItem_outletId_code_key" ON "MenuItem"("outletId", "code");

-- AddForeignKey
ALTER TABLE "MenuItem" ADD CONSTRAINT "MenuItem_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
