# InvitacionVirtual

Aplicación de invitaciones digitales con confirmación de asistencia, más un módulo de brindis con auto-registro público. Incluye un panel administrativo protegido para gestionar invitados, el evento y exportar datos.
<img width="1340" height="607" alt="image" src="https://github.com/user-attachments/assets/03e0a4e2-a548-4149-9ed0-92e6169f8080" />


## Características

- **Invitaciones con link único** por grupo (token `nanoid(8)`), con cupos máximos y estados: `pendiente`, `confirmado`, `rechazado`.
- **Confirmación en línea** con cantidad de asistentes y restricción alimentaria (validada en el backend contra el cupo).
- **Panel admin protegido** con JWT: login con rate limit y sesión de 7 días.
- **Gestión de invitados**: crear, editar, marcar como enviada y exportar a CSV.
- **Módulo de brindis**: auto-registro público por link único (DNI único), con control de pago y export a CSV.
- **Configuración del evento editable** desde el panel: fecha, salón, dirección, mapa, dress code y texto de regalo.

## Stack tecnológico

| Backend | Frontend |
| --- | --- |
| Express | React 18 |
| PostgreSQL (`pg`) | Vite 6 |
| JSON Web Token (`jsonwebtoken`) | Tailwind CSS |
| Helmet, CORS, `express-rate-limit` | Framer Motion |
| Vercel (despliegue) | React Router 6 |
| | Vercel (despliegue) |

## Estructura del proyecto

```
InvitacionVirtual/
├── backend/
│   ├── api/               # Entrada para Vercel
│   ├── src/
│   │   ├── middleware/    # Auth JWT
│   │   ├── models/        # Acceso a datos
│   │   ├── routes/        # Rutas públicas y admin
│   │   ├── scripts/       # seed.js, check-db.js
│   │   ├── app.js
│   │   ├── db.js
│   │   └── server.js
│   ├── seed.sql           # Esquema de la base de datos
│   ├── vercel.json
│   └── .env.example
└── frontend/
    ├── public/
    ├── src/
    │   ├── api/           # Cliente HTTP
    │   ├── components/    # Formularios, listas, KPIs
    │   ├── pages/         # Invitación, brindis, login, panel
    │   ├── App.jsx
    │   └── main.jsx
    ├── vite.config.js
    ├── vercel.json
    └── .env.example
```

## Requisitos previos

- Node.js 18 o superior
- PostgreSQL (Docker local en puerto 5436, o Supabase en producción)
- pgAdmin (opcional, para explorar la base en `localhost:5050`)

## Variables de entorno

### Backend — `backend/.env.example`

| Variable | Descripción |
| --- | --- |
| `DB_HOST` | Host de PostgreSQL (`localhost` en Docker) |
| `DB_PORT` | Puerto (`5436` en Docker local, `6543` en Supabase pooler) |
| `DB_USER` | Usuario (`postgres` en local, `postgres.<ref>` en Supabase) |
| `DB_PASSWORD` | Contraseña de la base |
| `DB_NAME` | Nombre de la base (`invitacion_db` en local, `postgres` en Supabase) |
| `DB_SSL` | `false` en local, `true` en producción |
| `ADMIN_PASSWORD` | Clave de acceso al panel admin |
| `JWT_SECRET` | Secreto para firmar los tokens |
| `ALLOWED_ORIGIN` | Origen permitido por CORS (ej: `http://localhost:5173`) |
| `PORT` | Puerto del servidor (`3001`) |

> **Supabase:** usar el *Session pooler* (puerto `6543`), no la conexión directa (IPv6, falla en muchas redes locales).

### Frontend — `frontend/.env.example`

| Variable | Descripción |
| --- | --- |
| `VITE_API_URL` | URL base de la API. Vacío en desarrollo = proxy de Vite (`/api` → `localhost:3001`); en producción: `https://tu-backend.vercel.app/api` |
| `VITE_PUBLIC_BASE_URL` | Base pública para armar links de invitación (copiar link / WhatsApp). Vacío = `window.location.origin` |

## Puesta en marcha

### 1. Base de datos

Crear las tablas ejecutando `backend/seed.sql` en el SQL editor (pgAdmin o psql):

```bash
psql -h localhost -p 5436 -U postgres -d invitacion_db -f backend/seed.sql
```

### 2. Backend

```bash
cd backend
cp .env.example .env   # completar valores
npm install
npm run dev            # http://localhost:3001
```

### 3. Frontend

```bash
cd frontend
cp .env.example .env   # completar valores
npm install
npm run dev            # http://localhost:5173
```

En desarrollo el proxy de Vite redirige `/api` a `localhost:3001`, por lo que `VITE_API_URL` puede quedar vacío.

## Scripts disponibles

| Comando | Ubicación | Descripción |
| --- | --- | --- |
| `npm run dev` | backend | Servidor con recarga automática (`node --watch`) |
| `npm start` | backend | Servidor en modo producción |
| `npm run db:seed` | backend | Carga datos de ejemplo |
| `npm run db:check` | backend | Verifica la conexión a la base |
| `npm run dev` | frontend | Servidor de desarrollo Vite |
| `npm run build` | frontend | Build de producción |
| `npm run preview` | frontend | Previsualiza el build |

## Endpoints de la API

### Públicos

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| GET | `/api/invitacion/:token` | Datos del invitado + configuración del evento |
| POST | `/api/invitacion/:token/confirmar` | Confirma asistencia `{ cantidad_confirmada, restriccion_alimentaria? }` |
| GET | `/api/brindis` | Configuración del evento de brindis |
| POST | `/api/brindis/registro` | Auto-registro `{ apellido, nombre, edad, dni, telefono }` (DNI duplicado → 409) |

### Admin (Bearer JWT)

| Método | Ruta | Descripción |
| --- | --- | --- |
| POST | `/api/admin/login` | Login `{ password }` → token JWT (rate limit: 10 intentos / 15 min) |
| GET | `/api/admin/invitados` | Lista + totales + restricciones agrupadas |
| POST | `/api/admin/invitados` | Crea invitado (token de 8 caracteres) |
| PUT | `/api/admin/invitados/:id` | Editar datos/cupos |
| PATCH | `/api/admin/invitados/:id/enviado` | Marca como enviada |
| DELETE | `/api/admin/invitados/:id` | Eliminar |
| GET | `/api/admin/event_config` | Configuración del evento |
| PUT | `/api/admin/event_config` | Actualizar configuración del evento |
| GET | `/api/admin/export` | Export CSV de invitados |
| GET | `/api/admin/brindis/invitados` | Lista + totales del brindis |
| PUT | `/api/admin/brindis/invitados/:id` | Editar datos del brindis |
| PATCH | `/api/admin/brindis/invitados/:id/pago` | Marcar/desmarcar pago `{ pago: boolean }` |
| DELETE | `/api/admin/brindis/invitados/:id` | Eliminar |
| GET | `/api/admin/brindis/event_config` | Configuración del brindis |
| PUT | `/api/admin/brindis/event_config` | Actualizar configuración del brindis |
| GET | `/api/admin/brindis/export` | Export CSV del brindis |

## Rutas del frontend

| Ruta | Página |
| --- | --- |
| `/i/:token` | Invitación pública |
| `/brindis` | Auto-registro de brindis |
| `/admin/login` | Login del panel admin |
| `/admin` | Panel administrativo (protegida) |

## Despliegue

- **Frontend y backend** se despliegan en **Vercel**. El backend usa `vercel.json` con rewrite de `/api/*` a `api/index.js`.
- **Base de datos** en **Supabase** (producción): usar el Session pooler en el puerto `6543` y `DB_SSL=true`.
- El CORS del backend se configura con `ALLOWED_ORIGIN` apuntando al dominio del frontend.
