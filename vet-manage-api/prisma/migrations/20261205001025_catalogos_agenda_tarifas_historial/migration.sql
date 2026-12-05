-- Catálogos de la agenda (HU-025, HU-032 a HU-047):
--   * dirección de cada sucursal y descripción de cada servicio;
--   * una sola tarifa por servicio y sucursal, con historial de cambios.
-- Incluye la migración de los datos existentes.

-- CreateEnum
CREATE TYPE "TipoCambioTarifa" AS ENUM ('REGISTRO', 'CAMBIO_IMPORTE', 'INACTIVACION', 'REACTIVACION');

-- ---------------------------------------------------------------------
-- Sucursales: dirección obligatoria
-- ---------------------------------------------------------------------
ALTER TABLE "sucursales" ADD COLUMN "direccion" VARCHAR(255) NOT NULL DEFAULT 'Dirección por registrar';

UPDATE "sucursales" SET "direccion" = CASE "nombre"
  WHEN 'Sucursal Centro' THEN 'Calle Bolívar y 10 de Agosto, Loja'
  WHEN 'Sucursal Norte' THEN 'Av. Cuxibamba y Gran Colombia, Loja'
  WHEN 'Loja' THEN 'Av. Universitaria y Mercadillo, Loja'
  WHEN 'Vilcabamba' THEN 'Calle Bolívar y Diego Vaca de Vega, Vilcabamba'
  ELSE "direccion"
END;

ALTER TABLE "sucursales" ALTER COLUMN "direccion" DROP DEFAULT;

-- ---------------------------------------------------------------------
-- Servicios: descripción obligatoria (máximo 500 caracteres)
-- ---------------------------------------------------------------------
ALTER TABLE "servicios" ADD COLUMN "descripcion" VARCHAR(500) NOT NULL DEFAULT 'Descripción por registrar';

UPDATE "servicios" SET "descripcion" = CASE "nombre"
  WHEN 'Consulta general' THEN 'Revisión general del estado de salud del paciente.'
  WHEN 'Consulta de especialidad' THEN 'Atención de un veterinario especialista para un problema específico.'
  WHEN 'Vacunación' THEN 'Aplicación de vacunas según el calendario de vacunación del paciente.'
  WHEN 'Cirugía menor' THEN 'Procedimiento quirúrgico de baja complejidad con anestesia local o sedación.'
  WHEN 'Emergencia' THEN 'Atención inmediata de un paciente en estado urgente.'
  ELSE "descripcion"
END;

ALTER TABLE "servicios" ALTER COLUMN "descripcion" DROP DEFAULT;

-- ---------------------------------------------------------------------
-- Historial de tarifas
-- ---------------------------------------------------------------------
-- CreateTable
CREATE TABLE "historial_tarifas" (
    "id" UUID NOT NULL,
    "tarifa_id" UUID NOT NULL,
    "tipo" "TipoCambioTarifa" NOT NULL,
    "importe_anterior" DECIMAL(12,2),
    "importe_nuevo" DECIMAL(12,2),
    "fecha_hora" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "realizado_por_id" UUID,

    CONSTRAINT "historial_tarifas_pkey" PRIMARY KEY ("id")
);

-- Hasta ahora cada cambio de precio creaba una fila nueva en "tarifas".
-- Se conserva la más reciente de cada servicio y sucursal como LA tarifa y
-- las filas anteriores pasan al historial (sin responsable: no se registraba).
CREATE TEMP TABLE tarifas_ordenadas AS
SELECT t."id", t."servicio_id", t."sucursal_id", t."importe", t."fecha_vigencia",
       row_number() OVER w AS orden,
       lag(t."importe") OVER w AS importe_anterior,
       first_value(t."id") OVER (PARTITION BY t."servicio_id", t."sucursal_id"
                                 ORDER BY t."fecha_vigencia" DESC, t."creado_en" DESC) AS tarifa_final
FROM "tarifas" t
WINDOW w AS (PARTITION BY t."servicio_id", t."sucursal_id" ORDER BY t."fecha_vigencia", t."creado_en");

INSERT INTO "historial_tarifas" ("id", "tarifa_id", "tipo", "importe_anterior", "importe_nuevo", "fecha_hora")
SELECT gen_random_uuid(), tarifa_final,
       CASE WHEN orden = 1 THEN 'REGISTRO'::"TipoCambioTarifa" ELSE 'CAMBIO_IMPORTE'::"TipoCambioTarifa" END,
       CASE WHEN orden = 1 THEN NULL ELSE importe_anterior END,
       "importe", "fecha_vigencia"
FROM tarifas_ordenadas;

DELETE FROM "tarifas" WHERE "id" IN (SELECT "id" FROM tarifas_ordenadas WHERE "id" <> tarifa_final);

DROP TABLE tarifas_ordenadas;

-- CreateIndex
CREATE INDEX "historial_tarifas_tarifa_id_fecha_hora_idx" ON "historial_tarifas"("tarifa_id", "fecha_hora");

-- CreateIndex
CREATE UNIQUE INDEX "tarifas_servicio_id_sucursal_id_key" ON "tarifas"("servicio_id", "sucursal_id");

-- AddForeignKey
ALTER TABLE "historial_tarifas" ADD CONSTRAINT "historial_tarifas_tarifa_id_fkey" FOREIGN KEY ("tarifa_id") REFERENCES "tarifas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historial_tarifas" ADD CONSTRAINT "historial_tarifas_realizado_por_id_fkey" FOREIGN KEY ("realizado_por_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
