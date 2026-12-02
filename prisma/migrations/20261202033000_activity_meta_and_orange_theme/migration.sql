-- AlterTable
-- Đổi tên cột `detail` thành `meta` (giữ nguyên dữ liệu cũ).
ALTER TABLE "Activity" RENAME COLUMN "detail" TO "meta";

-- RedefineTable
-- Đổi màu mặc định của sự kiện sang cam (#ea580c). SQLite không hỗ trợ ALTER COLUMN nên phải tạo lại bảng.
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Event" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "location" TEXT,
    "startDate" DATETIME,
    "endDate" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'PLANNING',
    "budget" INTEGER,
    "color" TEXT NOT NULL DEFAULT '#ea580c',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "createdById" TEXT,
    CONSTRAINT "Event_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Event" ("budget", "color", "createdAt", "createdById", "description", "endDate", "id", "location", "name", "startDate", "status", "updatedAt") SELECT "budget", "color", "createdAt", "createdById", "description", "endDate", "id", "location", "name", "startDate", "status", "updatedAt" FROM "Event";
DROP TABLE "Event";
ALTER TABLE "new_Event" RENAME TO "Event";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
