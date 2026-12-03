-- ============================================================
-- Esquema de la base de datos: invitacion_db
-- Ejecutar en el SQL editor (pgAdmin en localhost:5050) o con psql
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ------------------------------------------------------------
-- Invitados
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS invitados (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    token VARCHAR(12) UNIQUE NOT NULL,
    nombre_grupo VARCHAR(150) NOT NULL,
    telefono VARCHAR(30),
    cupo_maximo INTEGER NOT NULL DEFAULT 1 CHECK (cupo_maximo > 0),

    -- Seguimiento de envío
    invitacion_enviada BOOLEAN NOT NULL DEFAULT FALSE,
    fecha_envio TIMESTAMP WITH TIME ZONE,

    -- Confirmación del invitado
    estado_confirmacion VARCHAR(20) NOT NULL DEFAULT 'pendiente'
        CHECK (estado_confirmacion IN ('pendiente', 'confirmado', 'rechazado')),
    cantidad_confirmada INTEGER DEFAULT 0 CHECK (cantidad_confirmada >= 0),
    restriccion_alimentaria TEXT,
    fecha_confirmacion TIMESTAMP WITH TIME ZONE,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invitados_token ON invitados(token);

-- ------------------------------------------------------------
-- Invitados del brindis (auto-registro por link único)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS invitados_brindis (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    apellido VARCHAR(100) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    edad INTEGER NOT NULL CHECK (edad > 0),
    dni VARCHAR(20) UNIQUE NOT NULL,
    telefono VARCHAR(30) NOT NULL,

    -- Pago: siempre arranca en falso, solo el panel lo pone en true
    pago BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ------------------------------------------------------------
-- Configuración del evento de brindis (fila única, id = 1)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS event_config_brindis (
    id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    fecha_evento TIMESTAMP WITH TIME ZONE NOT NULL,
    salon VARCHAR(150),
    direccion VARCHAR(255),
    mapa_url TEXT,
    dress_code VARCHAR(250),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Datos iniciales de ejemplo (editar desde el panel admin luego)
INSERT INTO event_config_brindis (
    id, fecha_evento, salon, direccion, mapa_url, dress_code
) VALUES (
    1,
    '2026-06-13 23:00:00-03',
    'Salón de Fiestas',
    'Dirección del salón',
    'https://maps.google.com/',
    'Elegante / Vestido largo'
)
ON CONFLICT (id) DO NOTHING;

-- ------------------------------------------------------------
-- Configuración del evento (fila única, id = 1)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS event_config (
    id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    quinceanera_nombre VARCHAR(150) NOT NULL,
    fecha_evento TIMESTAMP WITH TIME ZONE NOT NULL,
    salon VARCHAR(150),
    direccion VARCHAR(255),
    mapa_url TEXT,
    dress_code VARCHAR(250),
    regalo_texto TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Datos iniciales de ejemplo (editar desde el panel admin luego)
INSERT INTO event_config (
    id, quinceanera_nombre, fecha_evento, salon, direccion, mapa_url, dress_code, regalo_texto
) VALUES (
    1,
    'Quinceañera',
    '2026-06-13 20:00:00-03',
    'Salón de Fiestas',
    'Dirección del salón',
    'https://maps.google.com/',
    'Elegante / Vestido largo',
    'Tu presencia es nuestro mejor regalo. Si deseás, el alias es: 0000000000000000'
)
ON CONFLICT (id) DO NOTHING;
