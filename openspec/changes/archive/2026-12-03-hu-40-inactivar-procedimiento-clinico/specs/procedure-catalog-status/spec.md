## ADDED Requirements

### Requirement: Inactivate/activate clinical procedure
The system SHALL allow an authorized Administrator or Veterinary Technician to change the status of a clinical procedure catalog item between active and inactive.

#### Scenario: Successful inactivation
- **WHEN** an authorized user inactivates an active procedure
- **THEN** the system sets the procedure status to inactive, records audit metadata, and returns a confirmation

#### Scenario: Successful activation
- **WHEN** an authorized user activates an inactive procedure
- **THEN** the system sets the procedure status to active, records audit metadata, and returns a confirmation

### Requirement: Preserve historical procedure data
The system SHALL preserve historical clinical and billing records referencing a procedure after inactivation.

#### Scenario: Historical traceability
- **WHEN** a procedure previously used in records is inactivated
- **THEN** existing records continue to display the original procedure details as recorded

### Requirement: Block unavailable procedure usage
The system SHALL prevent inactive procedures from being selected in future scheduling or billing flows.

#### Scenario: Inactive procedure selection blocked
- **WHEN** a user attempts to select an inactive procedure for a new appointment or charge
- **THEN** the system blocks selection and indicates the procedure is unavailable

### Requirement: Prevent inactivation when future schedules exist
The system SHALL prevent inactivation when future appointments/interventions are associated with the procedure.

#### Scenario: Future schedules prevent inactivation
- **WHEN** an authorized user attempts to inactivate a procedure with future scheduled appointments/interventions
- **THEN** the system rejects the inactivation and reports pending schedules must be canceled or reassigned
