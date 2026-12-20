## Why

El módulo de Historial Clínico ya permite registrar la historia clínica inicial (HU-29), pero no existe el registro de la atención clínica realizada durante una cita. Se requiere implementar HU-30 para que el veterinario deje constancia formal de la consulta (razón, diagnóstico, observaciones y metadatos de autor/fecha/hora), asociada a la cita y a la historia clínica del paciente, y cierre la cita al finalizar el registro.

## What Changes

- Agregar el registro de Atención Clínica (HU-30, Módulo 1 – Historial Clínico, R-24, actor: Veterinario) asociado a cita, paciente, cliente e historia clínica.
- Permitir abrir la atención clínica solo cuando la cita esté en estado `CONFIRMADA`; al abrirla, el sistema cambia automáticamente la cita a `EN_CURSO` y registra el cambio de estado.
- Registrar atención con: razón de cita (obligatoria, 10-200 caracteres), diagnóstico (obligatorio, máx. 700 caracteres), observaciones opcionales (máx. 200 caracteres), usuario autenticado y fecha/hora automática (`DD-MM-AAAA HH:mm` en respuesta/UI).
- Al guardar con datos válidos: persistir la atención, finalizar la cita (`FINALIZADA`) con registro de `CambioEstadoCita`, y responder "Atención clínica registrada exitosamente".
- Bloquear guardado cuando: cita no está `EN_CURSO` para registro, cita ya tiene atención/está finalizada (ofrecer opción de corrección derivada a HU-32), paciente inactivo, cliente inactivo, falta historia clínica del paciente (primera consulta debe registrar HU-29 antes), campos inválidos, o usuario sin permiso.
- Aplicar control de concurrencia con bloqueo (lock) para que solo una solicitud concurrente registre la atención sobre la misma cita; la otra recibe "La atención fue modificada por otro usuario. Recargue la información".
- Exponer endpoint de contexto de cita para la UI (estado, paciente/cliente activos, historia clínica existente, atención existente).
- Agregar UI de Atención Clínica accesible para veterinario desde la cita, con validaciones y mensajes de los 12 escenarios de HU-30.
- Dejar espacios/slots de integración en UI y contrato de datos para que HU-34 (receta), HU-43/44 (insumos utilizados) y HU-45+ (archivos adjuntos) sean implementadas por otros compañeros y se unan al guardado/visualización de la atención clínica; sin implementar su lógica de negocio en este cambio.

## Capabilities

### New Capabilities
- `clinical-attention-registration`: Registro de atención clínica de una cita (apertura, validación, persistencia, cierre de cita, concurrencia y UI) según HU-30.

### Modified Capabilities
- `appointment-lifecycle`: La cita pasa a `EN_CURSO` al abrir atención (solo desde `CONFIRMADA`) y a `FINALIZADA` al guardar la atención; se usa `CambioEstadoCita` para trazabilidad.

## Impact

- **API (NestJS/Prisma)**: nuevo modelo Prisma de atención clínica y migración; relaciones con `Cita`, `Patient`, `Client`, `ClinicalHistory` y `User`; módulo/ruta/servicio/repositorio/DTO de atención clínica; extensión de repositorio/servicio de citas para iniciar atención y consultar contexto; permisos `consultations:create`.
- **Frontend (React/Vite)**: nueva pantalla/modal de atención clínica, servicio API, ruta/entrada desde citas, validaciones y estados de error; secciones placeholder para receta/insumos/archivos (HU-34, HU-43/44, HU-45+).
- **Datos/reglas**: unicidad de atención por cita; lock transaccional de concurrencia; validación de existencia de historia clínica previa; validaciones de longitud (razón 10-200, diagnóstico máx. 700, observaciones máx. 200).
- **Dependencias/relaciones**: HU-29 (historia clínica previa) requerida; citas/agendamiento existente (`Cita`, estados, `CambioEstadoCita`); HU-32 referenciada para corrección (no implementada aquí, solo contrato/respuesta); HU-34, HU-43/44, HU-45+ integraciones futuras conectadas por slots.
- **Fuera de alcance**: implementar receta, insumos, archivos adjuntos, corrección HU-32, o cambios de agenda no requeridos por HU-30.
