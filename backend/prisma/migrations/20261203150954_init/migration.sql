-- CreateTable
CREATE TABLE "Flight" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "airline" TEXT NOT NULL,
    "flightNumber" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "originCode" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "destCode" TEXT NOT NULL,
    "departureTime" DATETIME NOT NULL,
    "duration" INTEGER NOT NULL,
    "basePrice" REAL NOT NULL,
    "totalRows" INTEGER NOT NULL DEFAULT 20,
    "seatColumns" TEXT NOT NULL DEFAULT 'A-F',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "SeatReservation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "flightId" TEXT NOT NULL,
    "seatCode" TEXT NOT NULL,
    "passengerName" TEXT NOT NULL,
    "passengerEmail" TEXT NOT NULL,
    "passengerPhone" TEXT,
    "status" TEXT NOT NULL DEFAULT 'HELD',
    "holdToken" TEXT,
    "expiresAt" DATETIME,
    "pnr" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SeatReservation_flightId_fkey" FOREIGN KEY ("flightId") REFERENCES "Flight" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Flight_flightNumber_key" ON "Flight"("flightNumber");

-- CreateIndex
CREATE INDEX "Flight_departureTime_idx" ON "Flight"("departureTime");

-- CreateIndex
CREATE INDEX "Flight_originCode_destCode_idx" ON "Flight"("originCode", "destCode");

-- CreateIndex
CREATE UNIQUE INDEX "SeatReservation_holdToken_key" ON "SeatReservation"("holdToken");

-- CreateIndex
CREATE UNIQUE INDEX "SeatReservation_pnr_key" ON "SeatReservation"("pnr");

-- CreateIndex
CREATE INDEX "SeatReservation_holdToken_idx" ON "SeatReservation"("holdToken");

-- CreateIndex
CREATE INDEX "SeatReservation_pnr_idx" ON "SeatReservation"("pnr");

-- CreateIndex
CREATE INDEX "SeatReservation_status_expiresAt_idx" ON "SeatReservation"("status", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "SeatReservation_flightId_seatCode_key" ON "SeatReservation"("flightId", "seatCode");
