# Modelo de datos

Fuente de verdad: [`prisma/schema.prisma`](../prisma/schema.prisma). Migraciones versionadas en `prisma/migrations/`. Este documento explica el porqué; si cambias el schema, actualiza el diagrama.

## Convenciones

- **Dinero**: `Int` en céntimos de sol, con sufijo `Cents` (`priceCents`, `amountCents`). Nunca `Float`.
- **Fechas**: `DateTime` en UTC. Se muestran en `America/Lima` (UTC−5 todo el año) en la interfaz.
- **Celulares**: guardados normalizados `+519XXXXXXXX`. Un `CHECK` en SQL lo exige en `User`, `Registration` y `Order`.
- **Archivos**: solo la key del bucket (`logoKey`, `imageKeys`, `proofFileKey`), nunca una URL. Los vouchers se leen con URL firmada (HT-04).
- **IDs**: `cuid()` en texto. Excepción: `Event` usa `nanoid(5)` (link corto); las convocatorias antiguas conservan su cuid.
- **Borrado**: `Cascade` solo en hijos sin historial (`Account`, `Session`, `PasswordResetToken`, `ClubMember`, `Community`, `ProductVariant`, `OrderItem`). `Restrict` en todo lo que tiene dinero o historial. `SetNull` en los vínculos opcionales a `User`. Los clubes y convocatorias no se borran: se cancelan.

## Diagrama

```mermaid
erDiagram
  User ||--o{ Account : "tiene"
  User ||--o{ Session : "tiene"
  User ||--o{ PasswordResetToken : "recupera contraseña"
  User ||--o{ ClubMember : "es miembro"
  Club ||--o{ ClubMember : "tiene"
  Club ||--o{ Community : "agrupa"
  Club ||--o{ Event : "organiza"
  Community ||--o{ Event : "contiene"
  Event ||--o{ Registration : "recibe"
  User |o--o{ Registration : "opcional (invitado = sin user)"
  Registration ||--o{ Payment : "intentos de pago"
  Order ||--o{ Payment : "intentos de pago"
  Club ||--o{ Payment : "cobra"
  Club ||--o| MercadoPagoConnection : "cobra con"
  User |o--o{ Payment : "revisa voucher"
  Club ||--o{ Product : "vende"
  Product ||--o{ ProductVariant : "tallas"
  Club ||--o{ Order : "recibe"
  User |o--o{ Order : "opcional"
  Event ||--o{ Order : "punto de recojo"
  Order ||--o{ OrderItem : "contiene"
  ProductVariant ||--o{ OrderItem : "vendida en"

  User {
    string id PK
    string email UK
    string phone UK "+519XXXXXXXX"
    string passwordHash "solo organizadores con correo"
  }
  Club {
    string id PK
    string slug UK "convoley.pe/slug"
    string name
    string logoKey
  }
  ClubMember {
    string clubId FK
    string userId FK
    ClubRole role "admin | helper"
  }
  Community {
    string id PK
    string clubId FK
    string name "único por club"
  }
  Event {
    string id PK
    string clubId FK
    string communityId FK
    datetime startsAt "UTC"
    int priceCents
    int capacity
    EventStatus status
    CancellationOutcome cancellationOutcome "refund | balance, al cancelar"
  }
  Registration {
    string id PK
    string eventId FK
    string userId FK "null = invitado"
    string phone "único por evento"
    RegistrationStatus status
    datetime reservedUntil "HU-21: cupo reservado mientras paga con MP"
  }
  MercadoPagoConnection {
    string clubId FK,UK
    string mpUserId UK "cuenta del organizador"
    string accessTokenEncrypted "AES-256-GCM"
    string refreshTokenEncrypted "AES-256-GCM"
    string publicKey "para el SDK del navegador"
    datetime expiresAt
  }
  Payment {
    string id PK
    string registrationId FK "XOR orderId"
    string orderId FK
    int amountCents "precio + cargo por servicio"
    int serviceFeeCents
    PaymentMethod method
    PaymentStatus status
    string providerPaymentId UK "idempotencia webhook"
    string proofFileKey "voucher privado"
    CancellationOutcome cancellationOutcome "marca, no mueve dinero"
  }
  Product {
    string id PK
    string clubId FK
    int priceCents
    string[] imageKeys "máx 5"
  }
  ProductVariant {
    string id PK
    string productId FK
    string size "null = sin talla"
    int stock
  }
  Order {
    string id PK
    string clubId FK
    string pickupEventId FK
    int totalCents
    OrderStatus status
  }
  OrderItem {
    string orderId FK
    string variantId FK
    int quantity
    int unitPriceCents "precio congelado"
  }
```

`VerificationToken` (Auth.js) no tiene relaciones, no se usa todavía y se omite del diagrama. Recuperar la contraseña usa `PasswordResetToken`.

## Tablas por módulo

| Módulo | Tablas | Historias |
|---|---|---|
| `identity` | `User`, `Account`, `Session`, `VerificationToken`, `PasswordResetToken` | HU-01, HU-48 |
| `clubs` | `Club`, `ClubMember`, `ClubInvitation`, `Community` | HU-01, HU-02, HU-09, HU-30, HU-33 |
| `events` | `Event`, `RecurringEvent` | HU-03, HU-04, HU-05, HU-28 |
| `registrations` | `Registration` | HU-06, HU-07, HU-08, HU-29, HU-31, HU-48 |
| `payments` | `Payment`, `MercadoPagoConnection` | HU-08, HU-14, HU-15, HU-18, HU-19, HU-20 |
| `store` | `Product`, `ProductVariant`, `Order`, `OrderItem` | HU-23, HU-24, HU-25 |
| `plans` | `Plan`, `PlanPurchase`, `CreditUse`, `PlayerBalance`, `BalanceUse` | HU-26, HU-27, HU-30 |
| `billing` | `Subscription`, `SubscriptionPayment` | HU-35, HU-36 |

Cada módulo solo lee y escribe sus propias tablas (ver `docs/ARQUITECTURA.md`). `Event.clubId` se repite aunque se pueda sacar de la comunidad, para que `events` filtre por club sin consultar tablas de `clubs`.

## Decisiones

- **Invitado**: una `Registration` con `userId = null`. No hay tabla de invitados. En HU-48 se vincula por `phone`.
- **Inscripción duplicada**: `@@unique([eventId, phone])` la rechaza en la base incluso si llegan dos a la vez. Si alguien cancela y vuelve, se reactiva la misma fila.
- **Pagos**: una tabla para inscripciones, pedidos y compras de planes; un `CHECK` exige exactamente uno de `registrationId`, `orderId` o `planPurchaseId`. Una fila por intento: un voucher rechazado queda como historial y el siguiente es otra fila.
- **Recuperar contraseña (HU-01)**: `PasswordResetToken` guarda solo el sha256 del token del link (`tokenHash @unique`), vence en 1 hora y es de un solo uso: `usedAt` se marca con un `UPDATE ... WHERE usedAt IS NULL` en la misma transacción que cambia `passwordHash`. Pedir otro link borra los anteriores sin usar.
- **Webhook idempotente**: `providerPaymentId @unique`. Un pago en estado final (`approved`, `rejected`, `refunded`) no se vuelve a liquidar; `refund_pending` reintenta la devolución.
- **Mercado Pago por organizador (HU-18)**: `MercadoPagoConnection` guarda los tokens OAuth cifrados con `MP_TOKEN_ENCRYPTION_KEY`. Una cuenta de MP solo puede estar conectada a un club (`mpUserId @unique`). Desconectar borra la fila y conserva los pagos.
- **Cargo por servicio (HU-22)**: `Club.serviceFeeFixedCents` o `Club.serviceFeePercentBps` (puntos básicos), nunca los dos; un `CHECK` limita a S/ 50 o 20 %. Solo se suma en pagos con Mercado Pago y queda en `Payment.serviceFeeCents`; `amountCents` ya lo incluye.
- **Reserva de cupo (HU-21)**: con MP conectado, una inscripción `pending_payment` guarda `reservedUntil` (10 minutos). Vencida, no cuenta como cupo; la siguiente escritura del evento la pasa a `cancelled` y el cupo va a la lista de espera. Cualquier cambio de estado borra `reservedUntil`.
- **Planes (HU-26)**: `Plan` tiene `creditCount` (fechas; `null` = ilimitadas), `validityDays` (`null` = sin vencimiento) o ambos; un `CHECK` exige al menos uno, positivos, y precio > 0. `communityIds` es un arreglo de ids de `Community`: el plan solo vale en esas comunidades. Un plan no se edita, solo se desactiva (`isActive`), para no cambiar las condiciones de quien ya lo compró.
- **Compras de planes (HU-27)**: `PlanPurchase` guarda quién compra (celular normalizado y `userId`; comprar exige entrar con Google, y solo esa cuenta usa los créditos) y pasa de `pending_payment` a `in_review` (voucher) o a `active`. Al activarse se fijan `creditsRemaining` (`null` = ilimitadas) y `expiresAt` desde el `Plan`. Pagar una inscripción con crédito no crea `Payment` (el dinero ya se pagó con el plan): crea un `CreditUse` (`registrationId @unique`) y descuenta `creditsRemaining` en la misma transacción que marca la inscripción `paid`, bloqueando las compras del jugador (`FOR UPDATE`). Quitar la inscripción o cancelar la convocatoria borra el `CreditUse` y devuelve el crédito. Se usa primero el plan que vence antes.
- **Coorganizadores (HU-33)**: `ClubInvitation` guarda el rol y el sha256 del token del link; vence en 7 días y es de un solo uso (`UPDATE ... WHERE usedAt IS NULL` en la misma transacción que crea el `ClubMember`). Quien ya era miembro conserva su rol.
- **Recurrentes (HU-28)**: `RecurringEvent` es una plantilla semanal (día 0–6 y minuto 0–1439 en hora Lima, `publishDaysBefore` 0–13). Las fechas se crean como `Event` `published` al abrir las páginas del club, con `recurringEventId` + `recurringSlot` (inicio programado, nunca cambia) y `@@unique([recurringEventId, recurringSlot])` + `ON CONFLICT DO NOTHING`: dos visitas a la vez no duplican y una fecha editada o cancelada no se recrea. Las plantillas no se editan, solo se pausan.
- **Saldo a favor (HU-30)**: `Club.cancellationDeadlineHours` (0–168, `null` = sin política). Si el jugador cancela algo pagado con dinero antes del límite, el precio pasa a `PlayerBalance` (por club + cuenta de Google, `CHECK balanceCents >= 0`). Un invitado que cancela a tiempo no genera saldo (`guest_forfeited`): el celular no identifica a nadie. Es crédito para pagar inscripciones completas del mismo club, no dinero que Convoley guarde o devuelva. Pagar con saldo crea un `BalanceUse` (`registrationId @unique`) y descuenta con un `UPDATE ... WHERE balanceCents >= monto`. Quitar la inscripción o cancelar la convocatoria devuelve el saldo usado, igual que los créditos.
- **Equipos (HU-31)**: `Registration.gender` (`female | male`, solo se pregunta en mixtos) y `Registration.teamNumber` (1–8, `null` = sin equipo).
- **Suscripción (HU-35/36)**: `Subscription` (una por club, `clubId` como llave) guarda `trialEndsAt`, `paidUntil` y `suspendedAt`. El club es Pro hasta `max(trialEndsAt, paidUntil)` y si no está suspendido; después pasa al plan Gratis (HU-50): hasta 4 convocatorias creadas por mes calendario de Lima y sin equipos, partidos, finanzas, tienda ni planes. "Dar días Pro" mueve `trialEndsAt` y "Quitar Pro" pone ambas fechas en hoy como máximo. El cobro es manual: el dueño de Convoley registra cada pago en `/plataforma`, que crea un `SubscriptionPayment` (`CHECK amountCents > 0`) y mueve `paidUntil` 30 días desde `max(vencimiento, hoy)` con un `UPDATE ... WHERE paidUntil = <el que vio el formulario>`, para que un doble clic no sume dos meses. La migración da 30 días de prueba a los clubes que ya existían. Es dinero del club a Convoley, nunca de los jugadores.
- **Finanzas (HU-34)**: `Event.courtCostCents` (`null` = sin registrar, `CHECK >= 0`). Lo recaudado se calcula de los `Payment` `approved`; no se guarda.
- **Check-in (HU-38)**: `Registration.checkedInAt` (`null` = no marcó asistencia). Solo se marca en inscripciones que ocupan cupo.
- **Convoley no retiene dinero**: no hay cuentas internas de dinero (el saldo a favor de HU-30 es crédito dentro del club); `Payment` solo registra lo que pasó en la cuenta de Mercado Pago del organizador.
- **Cancelar una convocatoria (HU-05)**: el organizador elige `refund` (devolución) o `balance` (saldo a favor). Se guarda en `Event.cancellationOutcome` (lo que ven los inscritos) y en cada `Payment` `approved` o `in_review` aún sin marcar, en la misma transacción. Es solo una marca: la devolución la hace el organizador en Mercado Pago. HU-14 debe marcar igual un pago que se apruebe después de la cancelación.
- **Confirmados**: las inscripciones que ocupan cupo son las que no están `cancelled` (pagadas o no). Los cupos no pueden bajar de ese número.
- **Estado `full`**: se guarda en `Event.status` (HU-04). Editar los cupos lo recalcula (HU-05). El caso de uso de inscripción (HU-06) debe contar y crear dentro de una transacción que bloquee la fila del evento (`SELECT ... FOR UPDATE`), para no sobrepasar el cupo.
- **CHECKs a mano**: formato de celular y XOR de pago al final de `*_init`; montos, cupo, stock y cantidades no negativos en `*_range_checks`. Prisma no los administra, así que las migraciones futuras no los borran.
- **Consistencia entre clubes**: la base no impide que `Payment.clubId` difiera del club de su inscripción o pedido, ni que `Order.pickupEventId` sea de otro club. Lo validan los casos de uso que crean esas filas (HU-08, HU-24).

## Pendiente: lo agrega la historia que lo usa

| Qué | Historia |
|---|---|
| Posición y nivel del jugador | HU-10 |
| Lista de espera (`WaitlistEntry`) | HU-12 |
| Configuración de Yape / QR | HU-13 |

## Comandos

- `npx prisma migrate dev --name <nombre>` · nueva migración (luego `npx prisma generate`)
- `npx prisma db seed` · datos de prueba (idempotente; no corre en producción)
- `npm run test:integration` · migra y siembra una base `convoley_test` vacía
