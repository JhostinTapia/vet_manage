## MODIFIED Requirements

### Requirement: Espacios de integración para HU futuras
The clinical attention page SHALL integrate the prescription (HU-34) as a section of the same page. It SHALL remove the old non-functional placeholder modal and active buttons for supplies and attachments, and SHALL render disabled base cards labeled «Próximamente» for Procedimientos (HU-39/41), Archivos (HU-45+) and Insumos utilizados (HU-43/44) so future stories plug directly into the approved layout without opening placeholder dialogs.

#### Scenario: Receta integrada en la página
- **WHEN** the Veterinarian opens the clinical attention of an `EN_CURSO` appointment
- **THEN** the page shows the "Receta médica" section with its medications and actions, without opening a separate modal

#### Scenario: Tarjetas base deshabilitadas para HU futuras
- **WHEN** the Veterinarian opens the clinical attention page
- **THEN** Procedimientos, Archivos and Insumos utilizados appear as disabled placeholder cards with badge «Próximamente» and no modal opens on click
