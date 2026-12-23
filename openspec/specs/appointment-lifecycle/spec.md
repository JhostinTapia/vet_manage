## ADDED Requirements

### Requirement: Transición automática de cita al abrir atención clínica
The system SHALL transition an appointment from `CONFIRMADA` to `EN_CURSO` automatically when clinical attention is opened, and SHALL persist a `CambioEstadoCita` record for that transition.

#### Scenario: Cita confirmada pasa a en curso al abrir atención
- **WHEN** an authorized Veterinarian opens clinical attention for a `CONFIRMADA` appointment
- **THEN** the appointment status becomes `EN_CURSO` and a `CambioEstadoCita` entry records the transition with actor and timestamp

#### Scenario: Cita no confirmada no puede abrir atención
- **WHEN** an authorized Veterinarian attempts to open clinical attention for an appointment whose status is not `CONFIRMADA`
- **THEN** the system does not change the appointment status and rejects the action

### Requirement: Finalización de cita al guardar atención clínica
The system SHALL transition an appointment from `EN_CURSO` to `FINALIZADA` only as part of a successful clinical attention save, and SHALL persist a `CambioEstadoCita` record.

#### Scenario: Guardado exitoso finaliza cita
- **WHEN** a valid clinical attention save completes for an `EN_CURSO` appointment
- **THEN** the appointment status becomes `FINALIZADA`, a `CambioEstadoCita` entry records `EN_CURSO -> FINALIZADA`, and the saved attention is linked to that appointment
