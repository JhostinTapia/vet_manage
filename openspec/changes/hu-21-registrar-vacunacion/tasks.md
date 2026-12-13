## 0. Coordinación (antes de programar)

- [x] 0.1 Decisión del PO (02/12/2026): usar una lista fija temporal de vacunas detrás de `VaccineCatalog` y avisar en pantalla que está en desarrollo; el contrato con el Módulo 3 queda como cambio posterior (tarea 5.1).
- [ ] 0.2 Avisar al grupo del cambio de esquema (tabla `vaccinations`).

## 1. Base de datos

- [x] 1.1 Crear `prisma/schema/vaccinations.prisma` con el modelo `Vaccination` y el enum `DoseUnit`; agregar las relaciones inversas en `Patient`, `Product` y `User` sin reformatear los demás archivos.
- [x] 1.2 Generar la migración `add_vaccinations` con `prisma migrate diff` (la verificación en una base vacía queda para QA).
  - Migración `20261202120000_add_vaccinations`. `product_id` sin FK para no tocar `inventory.prisma`.

## 2. Módulo de vacunaciones (API)

- [x] 2.1 Crear `src/modules/vaccinations/` desde `_template` y registrarlo en `app.module.ts`.
- [x] 2.2 Agregar `AUDIT_MODULES.vaccinations = 'Vacunaciones'` al catálogo de auditoría.
- [x] 2.3 Crear `services/vaccination-rules.ts` con los mensajes, las expresiones de dosis y lote, y la validación de fechas (reutilizando `birth-date.ts`).
- [x] 2.4 Crear la interfaz `VaccineCatalog` con el token `VACCINE_CATALOG`, el proveedor `StaticVaccineCatalog` (lista fija) y `GET /vaccinations/vaccines` con `vaccinations:create`.
- [x] 2.5 Crear `RegisterVaccinationService`: paciente (404 / 409 si no está activo), validación completa, vacuna disponible, responsable y fecha del servidor, transacción con auditoría.
- [x] 2.6 Crear `ListPatientVaccinationsService` y las rutas `POST` y `GET /pets/:patientId/vaccinations`; consultar el paciente con un servicio exportado por `PetsModule`.
- [x] 2.7 Pruebas unitarias:
  - positivos: registro completo, sin opcionales, responsable y fecha automáticos, lista ordenada;
  - negativos: obligatorios vacíos, fecha futura, inexistente o mal escrita, anterior al nacimiento, próxima fecha igual o anterior, dosis «0 ml» / «abc» / «1» / «-1 ml», lote «A 12#», vacuna no disponible, paciente inactivo o dado de baja, 404, auditoría que falla;
  - valor límite: fecha hoy y mañana, igual al nacimiento, próxima +1 día, dosis 0,01 y 9999,99 contra 10000, lote 20/21, observaciones 500/501;
  - permisos del controlador y catálogo de roles (`vaccinations:create` solo Veterinario y Técnico).

## 3. Frontend

- [x] 3.1 Servicio `vaccinations-api.ts` (vacunas, lista y registro) con su prueba.
- [x] 3.2 Sección «Vacunaciones» en la ficha del paciente y botón «Registrar vacunación» según permisos y estado.
- [x] 3.3 Formulario con peso vigente, selector de vacuna con laboratorio en solo lectura, aviso de «en desarrollo / fuera de QA» y validación en el cliente.
- [x] 3.4 Pruebas: visibilidad por rol y estado, peso vigente, registro exitoso, campos inválidos resaltados, error de la API y cancelar.

## 4. Verificación

- [x] 4.1 API y frontend: pruebas, lint, `tsc` y build.
  - Host: API 1097 pruebas; frontend 603 pruebas (`--maxWorkers=2`); lint, `tsc` y build sin errores.
- [ ] 4.2 Migración en base vacía y pruebas e2e: a cargo de QA (sin evaluar la selección de vacuna).

## 5. Pendiente posterior

- [ ] 5.1 Cuando el Módulo 3 exporte sus productos: crear el adaptador `InventoryVaccineCatalog`, guardar `productId` y quitar el aviso de la pantalla.
