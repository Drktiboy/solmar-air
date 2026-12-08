# Sistema de Reserva y Compra de Boletos Aéreos

## Reglas Obligatorias del Proyecto

### 1. TypeScript Estricto
- Prohibido usar `any` en backend y frontend.
- Usar tipos explícitos, `unknown` cuando sea necesario, y type guards.

### 2. Arquitectura Limpia por Capas (Backend)
```
backend/src/
├── routes/       # Definición de rutas Express
├── controllers/  # Manejo de requests/responses
├── services/     # Lógica de negocio
├── repositories/ # Acceso a datos (Prisma)
├── middlewares/  # Validación Zod, manejo global de errores
└── utils/        # Utilidades compartidas
```

### 3. Regla Crítica de Cero Sobrecompra
- **Modelo `SeatReservation`** en Prisma con restricción única compuesta:
  ```prisma
  @@unique([flightId, seatCode])
  ```
- **Dos estados de ocupación:**
  - `HELD`: Apartado temporal por 5 minutos con `expiresAt` y `holdToken`
  - `CONFIRMED`: Compra definitiva con código `pnr`
- **Todas las operaciones** (`POST /api/flights/:id/seats/hold` y `POST /api/bookings`) deben ejecutarse dentro de `prisma.$transaction`:
  1. Primero elimina registros `HELD` expirados (`expiresAt <= now`) de ese asiento
  2. Luego intenta crear/actualizar el registro
- Si Prisma lanza error `P2002` (unique constraint) o el asiento ya está ocupado/apartado por otro token, responder estrictamente con **HTTP `409 Conflict`**.

### 4. Frontend (para referencia futura)
- Diseño Mobile-First responsive
- Estética moderna de aerolínea

---

## Backend - Especificación Técnica

### Stack
- Node.js + Express + TypeScript
- Prisma ORM con SQLite (portabilidad)
- Zod para validación
- CORS habilitado

### Modelos Prisma

#### Flight
- `airline`: String
- `flightNumber`: String
- `origin`: String
- `originIata`: String
- `destination`: String
- `destinationIata`: String
- `departureTime`: DateTime
- `duration`: Int (minutos)
- `basePrice`: Float
- `totalRows`: Int (default: 20)
- `seatColumns`: String (default: "A-F")

#### SeatReservation
- `flightId`: String (relation)
- `seatCode`: String (ej: "12A")
- `passengerName`: String
- `passengerEmail`: String
- `passengerPhone`: String?
- `status`: Enum [HELD, CONFIRMED]
- `holdToken`: String? (unique cuando status = HELD)
- `expiresAt`: DateTime? (cuando status = HELD)
- `pnr`: String? (unique cuando status = CONFIRMED, 6 chars)
- `createdAt`: DateTime
- `updatedAt`: DateTime
- `@@unique([flightId, seatCode])`

### Endpoints REST

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/flights` | Lista vuelos con filtros opcionales (origin, destination, date) |
| GET | `/api/flights/:id/seats` | Mapa de 120 asientos (AVAILABLE, HELD, CONFIRMED) - limpia expirados |
| POST | `/api/flights/:id/seats/hold` | Aparta asiento 5 min, devuelve `holdToken` y `expiresAt` |
| POST | `/api/bookings` | Valida `holdToken` o aparta+confirma en transacción atómica, genera PNR 6 chars |
| GET | `/api/bookings/:pnr` | Consulta pase de abordar |

### Seed Data
- 8 vuelos realistas en México (MEX, CUN, GDL, MTY, TIJ, MID)
- Algunos asientos ya `CONFIRMED` para mapa realista

### Prueba de Concurrencia
- Ejecutar 2 peticiones simultáneas (`Promise.all`) al mismo asiento
- Verificar: una devuelve `201`, la otra `409 Conflict`