import nodemailer from 'nodemailer';

interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

interface BoardingPassEmailData {
  pnr: string;
  passengerName: string;
  passengerEmail: string;
  airline: string;
  flightNumber: string;
  origin: string;
  originCode: string;
  destination: string;
  destCode: string;
  departureTime: Date;
  seatCode: string;
  gate: string;
}

function getEmailConfig(): EmailConfig | null {
  const user = process.env['SMTP_USER'];
  const pass = process.env['SMTP_PASS'];

  if (!user || !pass) {
    return null;
  }

  return {
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user,
      pass,
    },
  };
}

function generateBoardingPassHtml(data: BoardingPassEmailData): string {
  const departureDate = new Date(data.departureTime);
  const formattedDate = departureDate.toLocaleDateString('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const formattedTime = departureDate.toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(data.pnr)}`;

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Confirmación de Reserva - SolMar Air</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #FBF8F3; color: #1E293B;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; margin: 0 auto; background-color: #FFFFFF;">
    <!-- Header - Brand -->
    <tr>
      <td style="background: linear-gradient(135deg, #0E7490 0%, #06B6D4 100%); padding: 36px 30px; text-align: center; border-radius: 0 0 16px 16px;">
        <h1 style="margin: 0; font-size: 28px; font-weight: 700; color: #FFFFFF; letter-spacing: -0.5px;">SolMar Air</h1>
        <p style="margin: 6px 0 0; font-size: 13px; color: #E0F2FE; text-transform: uppercase; letter-spacing: 2px;">CONFIRMACIÓN DE RESERVA · OPERADO POR ${data.airline.toUpperCase()}</p>
      </td>
    </tr>

    <!-- PNR Badge -->
    <tr>
      <td style="padding: 30px; text-align: center;">
        <div style="display: inline-block; background: linear-gradient(135deg, #0E7490 0%, #06B6D4 100%); color: #FFFFFF; padding: 16px 32px; border-radius: 12px; font-size: 28px; font-weight: 700; letter-spacing: 4px; font-family: 'SF Mono', 'Fira Code', 'Fira Mono', Menlo, Consolas, monospace;">
          ${data.pnr}
        </div>
        <p style="margin: 12px 0 0; font-size: 13px; color: #78716C; text-transform: uppercase; letter-spacing: 1px;">Código de reserva (PNR)</p>
      </td>
    </tr>

    <!-- Route Visual Table (3 columns) -->
    <tr>
      <td style="padding: 0 30px 24px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #FBF8F3; border: 1px solid #E6DDD0; border-radius: 12px;">
          <tr>
            <!-- Origin Column -->
            <td width="38%" align="left" style="padding: 24px 20px;">
              <div style="font-size: 28px; font-weight: 700; color: #1E293B; font-family: 'SF Mono', 'Fira Code', 'Fira Mono', Menlo, Consolas, monospace; line-height: 1.1;">${data.originCode}</div>
              <div style="font-size: 13px; color: #57534E; text-transform: uppercase; margin-top: 6px; letter-spacing: 0.5px;">${data.origin}</div>
            </td>
            <!-- Flight Info Column -->
            <td width="24%" align="center" style="padding: 24px 16px;">
              <div style="font-size: 20px; font-weight: 600; color: #0E7490; letter-spacing: 2px; font-family: 'SF Mono', 'Fira Code', 'Fira Mono', Menlo, Consolas, monospace;">─── ✈ ───</div>
              <div style="font-size: 12px; color: #0E7490; text-transform: uppercase; margin-top: 6px; letter-spacing: 1px;">Vuelo directo</div>
              <div style="font-size: 11px; color: #78716C; margin-top: 10px;">${data.flightNumber}</div>
            </td>
            <!-- Destination Column -->
            <td width="38%" align="right" style="padding: 24px 20px;">
              <div style="font-size: 28px; font-weight: 700; color: #1E293B; font-family: 'SF Mono', 'Fira Code', 'Fira Mono', Menlo, Consolas, monospace; line-height: 1.1;">${data.destCode}</div>
              <div style="font-size: 13px; color: #57534E; text-transform: uppercase; margin-top: 6px; letter-spacing: 0.5px;">${data.destination}</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Passenger Data Grid (2 columns, label above value) -->
    <tr>
      <td style="padding: 0 30px 24px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #FFFFFF; border: 1px solid #E6DDD0; border-radius: 12px;">
          <!-- Row 1: PASAJERO | VUELO -->
          <tr>
            <td width="50%" valign="top" style="padding: 16px 18px; border-right: 1px solid #E6DDD0; border-bottom: 1px solid #E6DDD0;">
              <div style="font-size: 11px; color: #78716C; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">PASAJERO</div>
              <div style="font-size: 15px; font-weight: 700; color: #1E293B;">${data.passengerName}</div>
            </td>
            <td width="50%" valign="top" style="padding: 16px 18px; border-bottom: 1px solid #E6DDD0;">
              <div style="font-size: 11px; color: #78716C; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">VUELO</div>
              <div style="font-size: 15px; font-weight: 700; color: #1E293B;">${data.flightNumber}</div>
            </td>
          </tr>
          <!-- Row 2: ASIENTO (coral) | PUERTA DE EMBARQUE -->
          <tr>
            <td width="50%" valign="top" style="padding: 16px 18px; border-right: 1px solid #E6DDD0; border-bottom: 1px solid #E6DDD0;">
              <div style="font-size: 11px; color: #78716C; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">ASIENTO</div>
              <div style="font-size: 15px; font-weight: 700; color: #D96B43;">${data.seatCode}</div>
            </td>
            <td width="50%" valign="top" style="padding: 16px 18px; border-bottom: 1px solid #E6DDD0;">
              <div style="font-size: 11px; color: #78716C; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">PUERTA DE EMBARQUE</div>
              <div style="font-size: 15px; font-weight: 700; color: #1E293B;">${data.gate}</div>
            </td>
          </tr>
          <!-- Row 3: FECHA Y HORA DE SALIDA (full width) -->
          <tr>
            <td colspan="2" style="padding: 16px 18px;">
              <div style="font-size: 11px; color: #78716C; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">FECHA Y HORA DE SALIDA</div>
              <div style="font-size: 15px; font-weight: 700; color: #1E293B;">${formattedDate} · ${formattedTime}</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Dotted divider + QR Code framed -->
    <tr>
      <td style="padding: 0 30px 30px;">
        <!-- Dotted divider -->
        <hr style="border: none; border-top: 2px dashed #E6DDD0; margin: 0 0 24px;" />
        <!-- QR Code Frame -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" align="center">
          <tr>
            <td align="center" style="padding: 14px; background-color: #FFFFFF; border: 1px solid #E6DDD0; border-radius: 12px;">
              <img src="${qrCodeUrl}" alt="QR Code - ${data.pnr}" width="180" height="180" style="display: block; border: none; border-radius: 8px; background: #FFFFFF;" />
              <p style="margin: 12px 0 0; font-size: 12px; color: #78716C; text-align: center;">${data.pnr}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Footer -->
    <tr>
      <td style="background-color: #FBF8F3; padding: 24px 30px; border-top: 1px solid #E6DDD0; border-radius: 0 0 16px 16px;">
        <p style="margin: 0 0 8px; font-size: 13px; color: #57534E; line-height: 1.6;">Presenta este correo junto con tu identificación oficial en el aeropuerto.</p>
        <p style="margin: 0; font-size: 12px; color: #78716C;">Llega al menos 2 horas antes para vuelos nacionales, 3 horas para internacionales.</p>
      </td>
    </tr>

    <!-- Legal -->
    <tr>
      <td style="padding: 20px 30px; text-align: center;">
        <p style="margin: 0; font-size: 11px; color: #989893; line-height: 1.5;">Este es un correo automático, por favor no respondas. Si tienes dudas, contacta a SolMar Air · Atención al pasajero.</p>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

export async function sendBoardingPassEmail(data: BoardingPassEmailData): Promise<boolean> {
  const config = getEmailConfig();

  if (!config) {
    console.warn('[EmailService] SMTP credentials not configured. Skipping email send.');
    return false;
  }

  const transporter = nodemailer.createTransport(config);

  try {
    await transporter.sendMail({
      from: `"SolMar Air" <${config.auth.user}>`,
      to: data.passengerEmail,
      subject: `✈ Tu pase de abordar - ${data.airline} ${data.flightNumber} (PNR: ${data.pnr})`,
      html: generateBoardingPassHtml(data),
    });

    console.log(`[EmailService] Boarding pass email sent to ${data.passengerEmail} for PNR ${data.pnr}`);
    return true;
  } catch (error) {
    console.error('[EmailService] Failed to send boarding pass email:', error);
    return false;
  } finally {
    transporter.close();
  }
}