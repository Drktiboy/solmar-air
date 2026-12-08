const QR_API_URL = 'https://api.qrserver.com/v1/create-qr-code/';

export function generateQRCodeUrl(data: string, size: number = 200): string {
  const params = new URLSearchParams({
    data,
    size: `${size}x${size}`,
    margin: '10',
    format: 'svg',
    color: '000000',
    bgcolor: 'ffffff',
  });
  return `${QR_API_URL}?${params.toString()}`;
}

export function generateBoardingPassData(booking: {
  pnr: string;
  flightNumber: string;
  airline: string;
  origin: string;
  destination: string;
  departureTime: string;
  seatCode: string;
  passengerName: string;
}): string {
  return JSON.stringify({
    type: 'boarding_pass',
    pnr: booking.pnr,
    flight: booking.flightNumber,
    airline: booking.airline,
    from: booking.origin,
    to: booking.destination,
    departure: booking.departureTime,
    seat: booking.seatCode,
    passenger: booking.passengerName,
  });
}