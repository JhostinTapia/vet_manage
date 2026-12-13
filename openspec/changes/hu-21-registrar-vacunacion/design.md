## Context

- No existe ningún modelo clínico (vacunas, desparasitaciones ni historia clínica). Los permisos `vaccinations:*` ya están en el catálogo RBAC: Veterinario y Técnico Veterinario los tienen todos.
- El inventario (Módulo 3, otro grupo) tiene `Category` (nombre único), `Marca`, `Product` y `Batch`. `InventoryModule` no exporta servicios.
- Regla del proyecto: un módulo no consulta las tablas de otro dominio; se usa un servicio exportado por el dueño del dominio.
- `birth-date.ts` (HU-07) ya resuelve fechas `DD-MM-AAAA` y el «hoy» en la zona horaria de la clínica.

## Goals / Non-Goals

**Goals:**
- Registrar vacunaciones con todas las validaciones de la HU y auditoría.
- Guardar automáticamente el responsable y la fecha y hora del registro.
- Elegir la vacuna desde el inventario sin acceder a sus tablas directamente.

**Non-Goals:**
- Editar (HU-22), consultar con filtros (HU-23) o anular (HU-24) vacunaciones.
- Descontar stock del inventario o validar el lote contra los lotes del inventario: la HU no lo pide; el lote se escribe a mano.
- Historia clínica (HU de la sección 05).

## Decisions

1. **Modelo `Vaccination` (`prisma/schema/vaccinations.prisma`, tabla `vaccinations`)**
   - `id`, `patientId` (FK `patients`, Restrict), `productId` (UUID opcional, sin relación todavía). Mientras se use la lista fija queda en `null`. No se declara la relación con `products` para no modificar `inventory.prisma` (Módulo 3); el adaptador del inventario la agregará en su propio cambio.
   - `vaccineName` (150) y `laboratory` (100): copia del nombre de la vacuna y del laboratorio al momento del registro, para que el historial no cambie si el catálogo cambia.
   - `lot` (20), `doseAmount` Decimal(8,2), `doseUnit` enum `DoseUnit { ML, MG, TABLET, DOSE }`.
   - `applicationDate` Date, `nextDoseDate` Date?, `observations` (500)?.
   - `appliedById` (FK `users`, Restrict) y `createdAt` (fecha y hora del registro).
   - Índices por `patientId` y `applicationDate`. La anulación (HU-24) agregará sus columnas en su propia migración.

2. **Vacunas: lista fija temporal detrás de una interfaz (decisión del PO, 02/12/2026)**
   - El Módulo 3 todavía no expone sus productos. Mientras tanto, las vacunas salen de una lista fija en el API (`StaticVaccineCatalog`, en `src/modules/vaccinations/catalog/`), con `id`, nombre y laboratorio.
   - Los servicios dependen solo de la interfaz `VaccineCatalog` (`list()` y `findById(id)`), registrada con el token `VACCINE_CATALOG`. Cuando el Módulo 3 exporte su servicio de solo lectura (productos activos de la categoría «Vacunas» con su marca), se cambia el proveedor por un adaptador sin tocar los servicios ni la pantalla.
   - La petición envía `vaccineId`. Si no está en el catálogo: 400 «La vacuna seleccionada no está disponible».
   - En el formulario se muestra el aviso «Selección de vacuna en desarrollo: por ahora se usa una lista fija; se conectará con el inventario (Módulo 3). Este apartado no forma parte de las pruebas de QA.»

3. **Validaciones (todas antes de escribir; se devuelven los campos inválidos en `errors`)**
   - Obligatorios: `applicationDate`, `vaccineId`, `lot`, `dose` → 400 «Por favor, complete todos los campos obligatorios». El laboratorio sale del producto.
   - `applicationDate` `DD-MM-AAAA`: inexistente o mal escrita → «Fecha de aplicación inválida»; posterior a hoy (zona de la clínica) → «La fecha de aplicación no puede ser posterior a la fecha actual»; anterior a la fecha de nacimiento del paciente → «La fecha de aplicación no puede ser anterior a la fecha de nacimiento del paciente».
   - `nextDoseDate` (opcional): igual o anterior a la aplicación → «La fecha de la próxima vacuna debe ser posterior a la fecha de aplicación».
   - `dose`: `^\d{1,4}([.,]\d{1,2})?\s*(ml|mg|tableta|tabletas|dosis)$` (sin distinguir mayúsculas), cantidad > 0 y ≤ 9999,99 → si no, «La dosis debe ser una cantidad mayor a cero con su unidad (ml, mg, tableta o dosis)».
   - `lot`: `^[A-Za-z0-9-]{1,20}$` → si no, «El lote solo admite letras, números y guiones, hasta 20 caracteres».
   - `observations`: hasta 500 caracteres → si no, «Las observaciones no pueden superar 500 caracteres».

4. **Paciente**
   - 404 «Paciente no encontrado».
   - Solo pacientes `ACTIVE`: un paciente inactivo o dado de baja responde 409 «Solo se pueden registrar vacunaciones de pacientes activos» (los inactivos no están en la gestión normal y los dados de baja son de solo lectura).

5. **Responsable y fecha de registro (Esc. 8)**
   - `appliedById` = usuario de la sesión; `createdAt` = hora del servidor. El DTO no tiene esos campos y el `ValidationPipe` global rechaza con 400 si llegan.
   - La respuesta incluye el nombre del responsable; la pantalla muestra la fecha como `DD-MM-AAAA HH:mm` en la zona de la clínica.

6. **Auditoría**
   - Nuevo módulo `AUDIT_MODULES.vaccinations = 'Vacunaciones'`; acción «Registrar»; registro afectado `<vacuna> - <paciente> (<código>)`, por ejemplo «Rabia - Firulais (PAC-000001)». En la misma transacción que el registro.

7. **Frontend**
   - En la ficha del paciente: sección «Vacunaciones» (con `vaccinations:read`) con la lista ordenada por fecha de aplicación descendente, y botón «Registrar vacunación» (con `vaccinations:create` y paciente activo).
   - El formulario muestra en el encabezado el peso vigente del paciente (`weightKg`), el selector de vacuna con el laboratorio en solo lectura, y valida en el cliente las mismas reglas antes de enviar.

## Risks / Trade-offs

- [Lista fija de vacunas] → Datos de ejemplo, no reales del inventario. Se marca en pantalla como «en desarrollo» y fuera del alcance de QA; el cambio al Módulo 3 se limita a un proveedor nuevo de `VaccineCatalog`.
- [Pacientes de otro módulo del dominio] → El módulo de vacunaciones consulta el paciente mediante un servicio exportado por `PetsModule`, no leyendo su tabla.
- [Cambio de esquema compartido] → Avisar al grupo, generar la migración con `prisma migrate diff` y verificarla en una base vacía (QA).
- [Producto renombrado o inactivado después] → El registro conserva el nombre y el laboratorio copiados.

## Open Questions

- Contrato final con el Módulo 3 (servicio de solo lectura y categoría «Vacunas»): pendiente; no bloquea esta HU.
- La regla «fecha de aplicación no anterior al nacimiento del paciente» no está en la HU; se propone como valor límite lógico.
