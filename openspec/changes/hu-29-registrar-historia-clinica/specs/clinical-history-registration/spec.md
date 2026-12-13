## ADDED Requirements

### Requirement: Registro de historia clínica en primera consulta
El sistema SHALL permitir a un usuario autenticado y autorizado registrar la historia clínica inicial de un paciente en estado `ACTIVE` que no tenga historia clínica previa. La historia clínica SHALL almacenar número autogenerado, antecedentes, estado actual, usuario creador y fecha/hora de creación.

#### Scenario: Registro exitoso de historia clínica
- **WHEN** el veterinario autorizado envía antecedentes y estado actual válidos para un paciente `ACTIVE` sin historia clínica
- **THEN** el sistema crea la historia clínica con número autogenerado, asocia el usuario autenticado, registra fecha/hora de creación y responde éxito con la historia creada

#### Scenario: Intento de registro de antecedentes cuando ya existen para el paciente
- **WHEN** el veterinario ingresa al historial clínico de un paciente que ya cuenta con antecedentes registrados e ingresa la razón y descripción de la corrección y presiona "Guardar"
- **THEN** el sistema permite ingresar la razón de la corrección y el cuerpo del antecedente, almacena la corrección asociada al antecedente original (llave foránea al ID de historia clínica), mantiene intacta la información original y muestra ambos antecedentes junto con el ID del usuario que corrige, fecha y hora exacta

#### Scenario: Paciente no activo
- **WHEN** el usuario intenta registrar una historia clínica para un paciente `INACTIVE` o `DEACTIVATED`
- **THEN** el sistema rechaza la operación e indica que solo se puede registrar historia clínica para pacientes activos

### Requirement: Validación de campos clínicos iniciales
El sistema SHALL validar que `antecedentes` y `estado actual` sean texto descriptivo con longitud entre 10 y 150 caracteres después de normalizar espacios exteriores.

#### Scenario: Campo con longitud inválida
- **WHEN** el usuario envía antecedentes o estado actual con menos de 10 o más de 150 caracteres
- **THEN** el sistema responde error de validación, no persiste la historia clínica y señala el campo inválido

#### Scenario: Campos obligatorios faltantes
- **WHEN** el usuario omite antecedentes o estado actual
- **THEN** el sistema responde error de validación indicando que los campos son obligatorios

### Requirement: Consulta de historia clínica por paciente
El sistema SHALL exponer la consulta de historia clínica por paciente para poblar el componente de historial clínico. Si el paciente no tiene historia clínica, la respuesta SHALL indicar ausencia sin error interno.

#### Scenario: Paciente con historia clínica
- **WHEN** un usuario autorizado consulta la historia clínica de un paciente que la tiene registrada
- **THEN** el sistema devuelve número, antecedentes, estado actual, fecha/hora de creación y metadatos mínimos del paciente

#### Scenario: Paciente sin historia clínica
- **WHEN** un usuario autorizado consulta la historia clínica de un paciente sin registro inicial
- **THEN** el sistema responde indicando que no existe historia clínica registrada y permite iniciar el flujo de HU-29 cuando el paciente está activo

### Requirement: Control de acceso a historia clínica
El sistema SHALL exigir autenticación y permisos apropiados para consultar o registrar historia clínica. Los usuarios sin permiso no SHALL recibir datos clínicos ni crear registros.

#### Scenario: Usuario sin permiso de registro
- **WHEN** un usuario autenticado sin permiso de registro intenta crear una historia clínica
- **THEN** el sistema responde 403 con mensaje de permisos insuficientes

#### Scenario: Usuario no autenticado
- **WHEN** se intenta consultar o crear historia clínica sin token válido
- **THEN** el sistema responde 401
