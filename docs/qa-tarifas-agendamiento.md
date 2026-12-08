# Verificación de tarifas de Agendamiento

Matriz para Cristian y Marylin. Rama de verificación local `integracion/tarifas-joseph`. La base compartida de las cinco ramas es `origin/development` en `bfddd86`. La antigua `origin/feat/hu-025-rates` ya forma parte de esa base. Revisar e integrar en este orden.

| Orden | Rama local | Implementación y pruebas | Verificación | Dependencia |
| --- | --- | --- | --- | --- |
| 1 | `feat/hu-025-actualizar-tarifas` | `beaab7f` | `0aa7cd8` | Usa los modelos y el historial de `development`. |
| 2 | `feat/hu-032-consultar-catalogo-tarifas` | `faef3ee` | `f90a68c` | Incorpora HU-025 y conserva la edición en el catálogo filtrado. |
| 3 | `feat/hu-033-registrar-tarifa` | `484a584` | `f45f6dd` | Incorpora HU-032 y usa el catálogo para registrar la tarifa. |
| 4 | `feat/hu-035-inactivar-reactivar-tarifa` | `8248197` | `340e574` | Incorpora HU-033 y registra las transiciones sobre el mismo par. |
| 5 | `feat/hu-034-consultar-historial-tarifas` | `4c1235c` | `1644e84` | Incorpora HU-035 y presenta los movimientos de alta, cambio y estado. |

## Datos y navegación

Usar una base local de pruebas. Iniciar con `make up` o `make up-podman` y abrir `http://localhost:5174`. La API usa `http://localhost:3080/api/v1`. Los roles de prueba Gerente, Recepcionista y Veterinario están en `vet-manage-api/seed/identity.seed.ts`. Para Administrador usar la cuenta inicial configurada en el entorno local.

Preparar Loja y Vilcabamba activas, cada una con un consultorio disponible, un veterinario con horario activo y un cliente con paciente. Se usaron Sofía Herrera, Valentina Ruiz y horarios de lunes. Elegir una fecha futura con espacios libres. Crear las tarifas iniciales por **Agenda › Tarifas › Registrar tarifa** como Gerente. Inactivar Vacunación en Vilcabamba desde su fila. Los procesos de alta de servicios, sucursales y consultorios pertenecen a sus respectivos módulos. En QA se usaron los servicios sembrados por `agendamiento.seed.ts` y filas locales en `sucursales`, `salas` y `horarios_base`.

| Sucursal | Servicio | Tarifa de inicio |
| --- | --- | --- |
| Loja | Consulta general | USD 20,00 activa |
| Loja | Vacunación | USD 15,00 activa |
| Loja | Cirugía menor | Sin tarifa |
| Vilcabamba | Consulta general | Sin tarifa |
| Vilcabamba | Vacunación | USD 15,00 inactiva |
| Vilcabamba | Cirugía menor | USD 110,00 activa |

La secuencia permite conservar los datos. Ejecutar HU-033-01 antes de cambiar el precio de Loja si se requiere comparar simultáneamente USD 18,50 y USD 20,00. Para probar Cirugía menor activa en ambas sucursales en HU-035-01, asignar a Loja una tarifa local después de terminar la prueba de servicio sin tarifa de HU-033-04.

<details>
<summary>Preparar sucursales y horarios en una base local de QA</summary>

Ejecutar después de sembrar los usuarios y catálogos. Luego preparar las tarifas con la interfaz.

```sql
BEGIN;

INSERT INTO sucursales (id, nombre, direccion, actualizado_en)
VALUES (gen_random_uuid(), 'Loja', 'Centro', now()),
       (gen_random_uuid(), 'Vilcabamba', 'Centro', now())
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO salas (id, sucursal_id, nombre, actualizado_en)
SELECT gen_random_uuid(), s.id, 'Consultorio de prueba', now()
FROM sucursales s
WHERE s.nombre IN ('Loja', 'Vilcabamba')
  AND NOT EXISTS (
    SELECT 1 FROM salas c
    WHERE c.sucursal_id = s.id AND c.nombre = 'Consultorio de prueba'
  );

INSERT INTO horarios_base
  (id, sucursal_id, veterinario_id, dia_semana, hora_inicio, hora_fin, actualizado_en)
SELECT gen_random_uuid(), s.id, u.id, 'LUNES', '08:00', '17:00', now()
FROM sucursales s
CROSS JOIN users u
JOIN persons p ON p.id = u.person_id
WHERE s.nombre IN ('Loja', 'Vilcabamba')
  AND p.email = 'veterinario@vetmanage.local'
  AND NOT EXISTS (
    SELECT 1 FROM horarios_base h
    WHERE h.sucursal_id = s.id AND h.veterinario_id = u.id
      AND h.dia_semana = 'LUNES' AND h.estado
  );

COMMIT;
```

</details>

## Matriz de aceptación

**Tarifas** corresponde a **Agenda › Tarifas**. Para crear una cita, abrir **Agenda › Citas › Registrar cita presencial**. Los intentos restringidos de Recepción o Veterinario se verifican además con el token del rol contra `/api/v1/scheduling/rates`. En cada rechazo recargar y consultar la tarifa y su historial con Gerente para comprobar que siguen iguales.

| Caso | Rol y datos | Pasos | Resultado esperado | Resultado observado y evidencia |
| --- | --- | --- | --- | --- |
| CP-025-01 | Recepción y Gerente, Consulta general en Loja | Registrar una cita a USD 20,00. Cambiar el importe a `25,00` desde la fila. Recargar. Registrar otra cita y abrir la primera para modificar el horario. | Una sola fila de USD 25,00. La primera cita y su saldo quedan en USD 20,00 y la nueva en USD 25,00. | Chromium registró y reabrió las citas 14 y 15. PostgreSQL y el detalle HTTP devolvieron 20,00 y 25,00, respectivamente. La cita 14 conservó su reserva tras cambiar el horario. |
| CP-025-02 | Gerente, misma tarifa | Editar y guardar vacío, espacios, 0, negativo, texto, `1.001`, `0.000001`, `1e2` y `10000000000`. Probar `0.01` y `9999999999.99` en una tarifa de prueba. | Mensaje obligatorio o de formato junto al campo; se aceptan los límites válidos. | Chromium confirmó la validación por campo y la API rechazó importes inválidos. La API aceptó 0,01 y 9 999 999 999,99; el DTO mantuvo el tipo numérico. |
| CP-025-03 | Gerente, precio vigente | Escribir el mismo monto con coma y guardar. | «El nuevo importe es igual al vigente» y se conservan vigencia e historial. | Chromium mostró el mensaje; PostgreSQL confirmó igualdad del historial antes y después. |
| CP-025-04 | Administrador, Vacunación en Vilcabamba inactiva | Intentar cambiar el importe desde su fila o por `PATCH /:id`. | «Reactive la tarifa antes de cambiar su importe». | HTTP 400 con el mensaje y los datos intactos. E2E de PostgreSQL confirmó el historial intacto. |
| CP-025-05 | Recepción | Intentar `PATCH /:id`. | Sin botón de edición y HTTP 403 «No tiene permisos para esta acción». | Chromium ocultó la acción; HTTP devolvió 403 y la lectura posterior conservó tarifa e historial. |
| CP-032-01 | Gerente, Loja | Filtrar por Loja y revisar las tres filas de la matriz de datos. | Importes, estado y fecha de vigencia; Cirugía menor aparece como «Sin tarifa». | Chromium mostró Consulta general, Vacunación y Cirugía menor sin tarifa. La consulta de Loja tras HU-025 ya mostraba el importe vigente de USD 25,00. |
| CP-032-02 | Recepción, Vilcabamba | Filtrar por Vilcabamba y consultar también `GET /?sucursalId=…`. | Aparecen las tarifas activas de ese par y se ocultan las acciones de gestión. | Chromium y HTTP mostraron Consulta general a USD 18,50, excluyeron Vacunación inactiva y Chromium ocultó las acciones. La tarifa activa de Cirugía menor también estaba visible en el fixture integrado. |
| CP-032-03 | Gerente | Escribir «Sin coincidencias QA» en Buscar servicio. | «No hay tarifas para los filtros seleccionados». | Mensaje visible en Chromium. |
| CP-032-04 | Veterinario | Abrir directamente `/appointments/rates` y enviar `GET /api/v1/scheduling/rates`. | «No tiene permisos para esta acción» y API HTTP 403. | Chromium mostró el mensaje con sesión de Veterinario. HTTP devolvió 403. |
| CP-033-01 | Gerente y Recepción, Consulta general en Vilcabamba inicialmente sin tarifa | Guardar `18,50` y registrar una cita en la misma sucursal. Comprobar Loja y recargar. | Vilcabamba muestra USD 18,50 activa y la cita nueva guarda USD 18,50. Loja conserva su precio. | Chromium creó la tarifa y la cita 16. PostgreSQL guardó USD 18,50 para la cita y una fila separada para Loja. |
| CP-033-02 | Gerente, par ya registrado | Repetir alta desde la interfaz. Repetir con una tarifa inactiva y probar dos solicitudes de alta simultáneas en un par nuevo. | Mensaje de duplicado; un alta y un conflicto bajo concurrencia. | Mensaje visible en Chromium y HTTP 409 con tarifa inactiva; E2E PostgreSQL obtuvo un alta y un 409 en paralelo. |
| CP-033-03 | Gerente o Administrador | Vaciar los selectores y probar importes inválidos. Repetir por API omitiendo cada identificador. | Errores por campo; las altas inválidas no se guardan. | Chromium mostró ambos errores de selección; HTTP identificó la referencia omitida y rechazó formato inválido. |
| CP-033-04 | Recepción, Cirugía menor sin tarifa en Loja | Intentar registrar una cita futura. | «El servicio no tiene una tarifa activa en esta sucursal» y sin inserción. | Rechazo visible en Chromium. La consulta de citas del 11/01/2027 en PostgreSQL confirmó que el intento de las 11:00 en Loja no se guardó. |
| CP-033-05 | Recepción | Enviar `POST /` con datos válidos al endpoint de tarifas. | Formulario oculto y HTTP 403. | Formulario de gestión ausente en Chromium y HTTP 403 con el mensaje de permisos. |
| CP-034-01 | Gerente, Consulta general en Loja | Abrir Ver historial después de registrar USD 20,00 y cambiar a USD 25,00. | USD 25,00 vigente, intervalo anterior de USD 20,00, fecha, hora y responsable. | Chromium mostró el cambio de USD 20,00 a USD 25,00, el importe anterior hasta el cambio y el responsable Marcelo Paredes. La verificación usó las fechas reales de la prueba en America/Guayaquil. Las fechas del ejemplo OpenSpec pueden reproducirse con un fixture de historial fechado. |
| CP-034-02 | Gerente o Administrador, tarifa con dos transiciones | Inactivar y reactivar. Recargar y abrir Ver historial. | Dos movimientos ordenados con fecha, hora, responsable e importe. | Chromium mostró movimientos de Cirugía menor en Vilcabamba. E2E confirmó el fin de la inactivación y la vigencia de la reactivación. |
| CP-034-03 | Administrador | Revisar controles e intentar `PATCH` y `DELETE` sobre un movimiento. | Vista de lectura; intentos rechazados con el historial intacto. | La vista ofrece cerrar el panel. HTTP devolvió 404 en ambos verbos y la lectura posterior devolvió los mismos movimientos. |
| CP-034-04 | Recepción | Buscar Ver historial y realizar `GET /:id/history`. | Acción oculta; HTTP 403 con el mensaje de permisos. | Acción ausente en Chromium y 403 comprobado por HTTP. |
| CP-035-01 | Gerente, Cirugía menor a USD 110,00 en Vilcabamba | Registrar una cita, inactivar la tarifa y revisar la cita y el par de la otra sucursal. | Se conserva la reserva existente y solo se inactiva el par seleccionado. | Chromium confirmó la inactivación por fila. PostgreSQL conservó la cita 31 de Vilcabamba a USD 110,00 y guardó la cita 32 en Loja a USD 105,00 durante la inactivación. |
| CP-035-02 | Recepción, Cirugía menor inactiva en Vilcabamba | Intentar registrar una cita futura durante la inactivación. | Rechazo por falta de tarifa activa; la cita no se guarda. | Chromium mostró el rechazo. El espacio de las 09:30 siguió disponible y permitió registrar la cita 33 después de reactivar. |
| CP-035-03 | Gerente y Recepción, misma tarifa | Reactivar desde su fila e intentar una cita nueva. Reenviar el mismo estado. | Vuelve USD 110,00 y la reserva se habilita. Los reenvíos conservan un solo movimiento por transición. | Chromium confirmó la reactivación y registró la cita 33 a USD 110,00. E2E comprobó el precio restaurado y un único movimiento ante reenvíos concurrentes. |
| CP-035-04 | Recepción | Enviar `PATCH /:id/status` con ambos estados. | HTTP 403; se conservan el estado y el historial. | HTTP comprobó 403 en ambas operaciones y la comparación anterior y posterior conservó los datos. |

## Comprobaciones reproducidas

- Chromium con teclado confirmó el foco en el importe y el envío del formulario. A 390 px, la vista de historial siguió visible y la página conservó su ancho.
- `npm test -- --maxWorkers=3` en los dos proyectos. Backend 1.040 aprobadas y frontend 569 aprobadas.
- API con PostgreSQL real. `npm run test:e2e -- rates/rates scheduling/appointments.e2e` aprobó 11 pruebas. `npm run test:e2e -- appointment-cancellation` aprobó 9 en `vet_manage_hu005_integration`.
- `make build` y `make lint` finalizaron correctamente. Hubo advertencias del tamaño de un paquete de Vite y de lint en archivos ajenos al cambio.
- Las cinco especificaciones `ag-hu-0{25,32,33,34,35}-tarifas` pasaron `openspec validate <cambio> --strict`.
- En una base vacía, Prisma falla en `20261119222634_agendamiento_citas` con `P3018 / 42P01`. La migración usa `patients` antes de `20261119230000_rename_pets_to_patients`. La verificación usó una base de QA aislada con los SQL vigentes aplicados en orden de dependencia, adelantando el renombrado. Las migraciones compartidas se conservan.
