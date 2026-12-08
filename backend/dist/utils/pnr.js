"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generatePNR = generatePNR;
exports.generateHoldToken = generateHoldToken;
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function generatePNR() {
    let result = '';
    for (let i = 0; i < 6; i++) {
        result += CHARS.charAt(Math.floor(Math.random() * CHARS.length));
    }
    return result;
}
function generateHoldToken() {
    return `hold_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}
//# sourceMappingURL=pnr.js.map