"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateSeatCodes = generateSeatCodes;
exports.buildSeatMap = buildSeatMap;
exports.getCabinLayout = getCabinLayout;
function generateSeatCodes(totalRows, seatColumns) {
    const columns = seatColumns.split('-');
    const startColStr = columns[0];
    const endColStr = columns[1];
    if (!startColStr || !endColStr)
        return [];
    const startCol = startColStr.charCodeAt(0);
    const endCol = endColStr.charCodeAt(0);
    const colCount = endCol - startCol + 1;
    const colLetters = [];
    for (let i = 0; i < colCount; i++) {
        colLetters.push(String.fromCharCode(startCol + i));
    }
    const seats = [];
    for (let row = 1; row <= totalRows; row++) {
        for (const col of colLetters) {
            seats.push(`${row}${col}`);
        }
    }
    return seats;
}
function buildSeatMap(totalRows, seatColumns, reservations) {
    const seatCodes = generateSeatCodes(totalRows, seatColumns);
    const now = new Date();
    const reservationMap = new Map(reservations.map((r) => [r.seatCode, r]));
    return seatCodes.map((seatCode) => {
        const reservation = reservationMap.get(seatCode);
        if (!reservation) {
            return { seatCode, state: 'AVAILABLE' };
        }
        if (reservation.status === 'CONFIRMED') {
            return {
                seatCode,
                state: 'CONFIRMED',
                pnr: reservation.pnr ?? undefined,
                passengerName: reservation.passengerName,
            };
        }
        if (reservation.status === 'HELD') {
            const expiresAt = reservation.expiresAt ? new Date(reservation.expiresAt) : null;
            const isExpired = expiresAt && expiresAt <= now;
            if (isExpired) {
                return { seatCode, state: 'AVAILABLE' };
            }
            return {
                seatCode,
                state: 'HELD',
                holdToken: reservation.holdToken ?? undefined,
                expiresAt: expiresAt ?? undefined,
            };
        }
        return { seatCode, state: 'AVAILABLE' };
    });
}
function getCabinLayout(seatColumns) {
    const columns = seatColumns.split('-');
    const startColStr = columns[0];
    const endColStr = columns[1];
    if (!startColStr || !endColStr)
        return { left: [], right: [] };
    const startCol = startColStr.charCodeAt(0);
    const endCol = endColStr.charCodeAt(0);
    const colCount = endCol - startCol + 1;
    const colLetters = [];
    for (let i = 0; i < colCount; i++) {
        colLetters.push(String.fromCharCode(startCol + i));
    }
    const mid = Math.ceil(colCount / 2);
    return {
        left: colLetters.slice(0, mid),
        right: colLetters.slice(mid),
    };
}
//# sourceMappingURL=seatMap.js.map