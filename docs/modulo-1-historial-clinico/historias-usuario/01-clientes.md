# Gestión de clientes

Historias de usuario del Módulo 1 – Historial Clínico (HU-01 a HU-06).

| HU | Nombre | Actor |
| --- | --- | --- |
| HU-01 | Registrar datos del cliente | Gerente, Veterinario, Recepcionista |
| HU-02 | Actualizar los datos del cliente | Recepcionista, Gerente, Veterinario |
| HU-03 | Dar de baja un cliente | Gerente , Veterinario |
| HU-04 | Inactivar un Cliente | Recepcionista , Gerente |
| HU-05 | Activar un Cliente | Recepcionista , Gerente |
| HU-06 | Consultar clientes | Recepcionista, Gerente, Veterinario, Técnico Veterinario |

## HU-01 · Registrar datos del cliente

| Actor | Requisitos vinculados |
| --- | --- |
| Gerente, Veterinario, Recepcionista | RF-01 |

**Historia**

> Como Recepcionista, Veterinario o Gerente quiero registrar un cliente  para identificarlo sin duplicados y poder asociar sus mascotas.

**Criterios de aceptación**

Todos los campos del formulario son obligatorios: tipo de identificación, número de identificación, primer nombre, primer apellido, código de país, teléfono de contacto, correo electrónico y dirección. El código de país aparece con el valor predeterminado de Ecuador (+593) y el usuario puede cambiarlo escribiendo otro código.

#### Escenario 1: Registro exitoso de un cliente con cédula

```gherkin
Dado que el Recepcionista, Veterinario o Gerente se encuentra en el formulario de registro de cliente.
Cuando selecciona el tipo de identificación "Cédula", ingresa un número válido de 10 dígitos numéricos, primer nombre, primer apellido, mantiene el código de país predeterminado (+593) o ingresa otro código manualmente, ingresa un teléfono de contacto válido, un correo electrónico con formato válido (por ejemplo, usuario@dominio.com) y una dirección, y presiona el botón "Guardar".
Entonces el sistema debe validar los datos ingresados y guardar el cliente en la base de datos con estado "Activo".
Y debe mostrar el mensaje "Cliente registrado exitosamente".
```

#### Escenario 2: Registro exitoso de un cliente con RUC

```gherkin
Dado que el Recepcionista, Veterinario o Gerente se encuentra en el formulario de registro de cliente.
Cuando selecciona el tipo de identificación "RUC", ingresa un número válido de 13 dígitos numéricos, primer nombre, primer apellido, mantiene el código de país predeterminado (+593) o ingresa otro código manualmente, ingresa un teléfono de contacto válido, un correo electrónico con formato válido (por ejemplo, usuario@dominio.com) y una dirección, y presiona el botón "Guardar".
Entonces el sistema debe validar los datos ingresados y guardar el cliente en la base de datos con estado "Activo".
Y debe mostrar el mensaje "Cliente registrado exitosamente".
```

#### Escenario 3: Omitir campos obligatorios

```gherkin
Dado que el Recepcionista, Veterinario o Gerente se encuentra en el formulario de registro de cliente.
Cuando deja en blanco uno o más campos obligatorios (tipo de identificación, número de identificación, primer nombre, primer apellido, código de país, teléfono de contacto, correo electrónico o dirección) y presiona el botón "Guardar".
Entonces el sistema debe impedir el registro del cliente.
Y debe resaltar los campos requeridos vacíos y mostrar el mensaje "Por favor, complete todos los campos obligatorios".
```

#### Escenario 4: Registrar una identificación duplicada

```gherkin
Dado que existe un cliente registrado en el sistema con un número de cédula o RUC.
Cuando el Recepcionista, Veterinario o Gerente intenta registrar otro cliente utilizando el mismo número de identificación.
Entonces el sistema debe rechazar el registro.
Y debe mostrar el mensaje "Número de identificación ya registrado".
```

#### Escenario 5: Validar número de cédula inválido

```gherkin
Dado que el Recepcionista, Veterinario o Gerente se encuentra en el formulario de registro de cliente.
Cuando selecciona el tipo de identificación "Cédula" e ingresa un número que no cumple con las reglas de validación establecidas para una cédula ecuatoriana de 10 dígitos numéricos, y presiona el botón "Guardar".
Entonces el sistema debe impedir el registro.
Y debe resaltar el campo de identificación y mostrar el mensaje "Número de cédula no válido".
```

#### Escenario 6: Validar número de RUC inválido

```gherkin
Dado que el Recepcionista, Veterinario o Gerente se encuentra en el formulario de registro de cliente.
Cuando selecciona el tipo de identificación "RUC" e ingresa un número que no cumple con las reglas de validación establecidas para un RUC ecuatoriano de 13 dígitos numéricos, y presiona el botón "Guardar".
Entonces el sistema debe impedir el registro.
Y debe resaltar el campo de identificación y mostrar el mensaje "Número de RUC no válido".
```

#### Escenario 7: Código de país predeterminado

```gherkin
Dado que el Recepcionista, Veterinario o Gerente abre el formulario de registro de cliente.
Cuando el sistema muestra el campo de teléfono de contacto.
Entonces el campo código de país debe aparecer con el valor predeterminado "+593" (Ecuador).
Y debe ser editable para que el usuario pueda reemplazarlo manualmente.
```

#### Escenario 8: Ingresar manualmente otro código de país

```gherkin
Dado que el Recepcionista, Veterinario o Gerente se encuentra en el formulario de registro de cliente.
Cuando borra el código predeterminado "+593" y escribe manualmente otro código de país (por ejemplo, +34, +57 o +1) e ingresa el teléfono de contacto.
Entonces el sistema debe aceptar el código ingresado si tiene un formato válido.
Y debe almacenar el código de país junto con el teléfono de contacto.
```

#### Escenario 9: Validar código de país y teléfono de contacto

```gherkin
Dado que el Recepcionista, Veterinario o Gerente se encuentra en el formulario de registro de cliente.
Cuando ingresa un código de país que no empieza con "+" seguido de 1 a 3 dígitos, o un teléfono de contacto con letras, símbolos o una longitud fuera del rango de 7 a 12 dígitos, y presiona el botón "Guardar".
Entonces el sistema debe impedir el registro del cliente.
Y debe resaltar los campos incorrectos y mostrar el mensaje "Por favor, ingrese un teléfono de contacto válido".
```

#### Escenario 10: Validar formato incorrecto del correo electrónico

```gherkin
Dado que el Recepcionista, Veterinario o Gerente se encuentra en el formulario de registro de cliente.
Cuando ingresa un correo electrónico que no cumple con un formato válido (por ejemplo, usuario@dominio o usuariodominio.com) y presiona el botón "Guardar".
Entonces el sistema debe impedir el registro del cliente.
Y debe resaltar el campo correo electrónico y mostrar el mensaje "Por favor, ingrese un correo electrónico válido".
```

#### Escenario 11: Registrar cliente sin dirección

```gherkin
Dado que el Recepcionista, Veterinario o Gerente se encuentra en el formulario de registro de cliente.
Cuando deja vacío el campo dirección y presiona el botón "Guardar".
Entonces el sistema debe impedir el registro del cliente.
Y debe resaltar el campo dirección y mostrar el mensaje "La dirección es obligatoria".
```

---

## HU-02 · Actualizar los datos del cliente

| Actor | Requisitos vinculados |
| --- | --- |
| Recepcionista, Gerente, Veterinario | RF-02 |

**Historia**

> Como Recepcionistaio, quiero actualizar los datos de un cliente registrado, para mantener su información actualizada en el sistema.

**Criterios de aceptación**

Todos los campos editables son obligatorios: primer nombre, primer apellido, código de país, teléfono de contacto, correo electrónico y dirección. El tipo y número de identificación no se pueden editar.

#### Escenario 1: Actualización exitosa de los datos del cliente

```gherkin
Dado que el Recepcionista, Veterinario o Gerente accede al formulario de edición de un cliente registrado,
Cuando modifica el primer nombre, primer apellido, código de país, teléfono de contacto, correo electrónico o dirección con información válida y guarda los cambios,
Entonces el sistema debe validar los datos, actualizar la información en la base de datos y mostrar el mensaje: "Datos actualizados correctamente".
```

#### Escenario 2: Mantener inmutable el tipo y número de identificación

```gherkin
Dado que el Recepcionista, Veterinario o Gerente accede al formulario de edición de un cliente registrado con Cédula o RUC,
Cuando visualiza los datos de identificación,
Entonces el sistema debe mostrar el tipo y número de identificación como campos de solo lectura, sin permitir modificarlos, independientemente de si corresponden a una Cédula o un RUC.
```

#### Escenario 3: Actualizar los datos dejando campos obligatorios vacíos

```gherkin
Dado que el Recepcionista, Veterinario o Gerente se encuentra en el formulario de edición de un cliente,
Cuando elimina o deja vacío alguno de los campos obligatorios (primer nombre, primer apellido, código de país, teléfono de contacto, correo electrónico o dirección) e intenta guardar los cambios,
Entonces el sistema debe impedir la actualización, resaltar los campos incompletos y mostrar el mensaje: "Por favor, complete todos los campos obligatorios".
```

#### Escenario 4: Validar código de país y teléfono de contacto al actualizar

```gherkin
Dado que el Recepcionista, Veterinario o Gerente se encuentra en el formulario de edición de un cliente, donde el código de país y el teléfono de contacto se muestran con los valores registrados previamente,
Cuando ingresa manualmente un código de país que no empieza con "+" seguido de 1 a 3 dígitos, o un teléfono de contacto con letras, símbolos o una longitud fuera del rango de 7 a 12 dígitos, e intenta guardar los cambios,
Entonces el sistema debe impedir la actualización, resaltar los campos incorrectos y mostrar el mensaje: "Por favor, ingrese un teléfono de contacto válido".
```

---

## HU-03 · Dar de baja un cliente

| Actor | Requisitos vinculados |
| --- | --- |
| Gerente , Veterinario | RF-03 |

**Historia**

> Como Gerente o Veterinario, quiero dar de baja a un cliente registrado, para retirarlo de forma definitiva de la gestión de la clínica conservando de forma íntegra todas las facturas, atenciones médicas e historial previo vinculados a sus mascotas para consulta histórica

**Criterios de aceptación**

#### Escenario 1: Dar de baja a un cliente

```gherkin
Dado que el Gerente o Veterinario se encuentra en la ficha de un cliente con estado «Activo» o «Inactivo» y este no tiene citas futuras pendientes.
Cuando selecciona la opción «Dar de baja», ingresa el motivo y confirma la acción.
Entonces el sistema debe cambiar el estado del cliente a «De baja» sin eliminar su registro.
Y debe almacenar la fecha, el usuario responsable y el motivo de la baja, con un mensaje «Cliente dado de baja correctamente».
```

#### Escenario 2: Impedir la baja de un cliente con citas futuras pendientes

```gherkin
Dado que el cliente tiene una o más citas futuras en estado “Programada” o “Confirmada”
Cuando el Gerente o Veterinario intenta darlo de baja
Entonces el sistema debe advertir que existen citas pendientes e impedir la baja
Y debe indicar que las citas deben cancelarse o reprogramarse antes de completar la acción.
```

#### Escenario 3: Consultar el historial de un cliente dado de baja

```gherkin
Dado que existe un cliente en estado “Dado de baja” con facturas, atenciones médicas e historial registrados
Cuando el Gerente o Veterinario consulta su información
Entonces el sistema debe mostrar todos los registros anteriores en modo solo lectura.
```

#### Escenario 4: Validar la confirmación y el motivo de la baja

```gherkin
Dado que el Gerente o Veterinario selecciona la opción «Dar de baja» para un cliente.
Cuando intenta confirmar la operación sin ingresar el motivo de la baja.
Entonces el sistema debe solicitar el ingreso obligatorio del motivo.
Y no debe ejecutar la baja hasta que se complete este campo y se confirme la operación.
```

#### Escenario 5: Impedir el uso de un cliente en nuevas transacciones

```gherkin
Dado que un cliente se encuentra en estado “De baja ”
Cuando la Recepcionista, Veterinario, Gerente intenta seleccionar dicho cliente para registrar una nueva mascota, agendar una cita, emitir una factura o iniciar una nueva atención médica
Entonces el sistema debe bloquear la selección del cliente para estas operaciones
Y debe indicar que el cliente está dado de baja .
```

#### Escenario 6: Cancelar la baja del cliente

```gherkin
Dado que el Gerente o Veterinario selecciona la opción «Dar de baja» y el sistema muestra el cuadro de confirmación.
Cuando cancela la operación.
Entonces el sistema no debe modificar el estado ni la información del cliente.
Y el cliente debe conservar su estado anterior («Activo» o «Inactivo»).
```

#### Escenario 7: Restricción de la acción según el rol

```gherkin
Dado que el Recepcionista o el Técnico Veterinario accede a la ficha de un cliente.
Cuando el sistema muestra las acciones disponibles.
Entonces el sistema no debe mostrar la opción «Dar de baja».
```

---

## HU-04 · Inactivar un Cliente

| Actor | Requisitos vinculados |
| --- | --- |
| Recepcionista , Gerente | RF-04 |

**Historia**

> Como Recepcionista o Gerente, quiero inactivar temporalmente a un cliente registrado, para impedir que sea seleccionado en nuevas transacciones, conservando su información y los historiales clínicos de sus mascotas .

**Criterios de aceptación**

#### Escenario 1: Inactivación exitosa de un cliente

```gherkin
Dado que el Recepcionista o Gerente accede a la ficha de un cliente con estado «Activo».
Cuando selecciona la opción «Inactivar» y confirma la operación.
Entonces el sistema debe cambiar el estado del cliente a «Inactivo» y mostrar un mensaje de confirmación.
```

#### Escenario 2: Restricción del uso de un cliente inactivo en nuevas transacciones

```gherkin
Dado que un cliente tiene el estado «Inactivo».
Cuando el usuario intenta seleccionarlo para realizar un nuevo agendamiento de cita u otra transacción de la clínica.
Entonces el sistema debe impedir su selección y mostrar un mensaje indicando que el cliente se encuentra inactivo.
```

#### Escenario 3: Conservación de la información del cliente

```gherkin
Dado que un cliente ha sido inactivado.
Cuando el usuario autorizado consulta su ficha.
Entonces el sistema debe conservar y permitir consultar su información y los historiales clínicos asociados, sin eliminar los registros existentes.
```

#### Escenario 4: Cancelación de la inactivación

```gherkin
Dado que el Recepcionista o Gerente inicia el proceso de inactivación de un cliente con estado «Activo».
Cuando selecciona la opción «Cancelar» en la confirmación.
Entonces el sistema debe cancelar la operación y mantener el estado del cliente como «Activo».
```

---

## HU-05 · Activar un Cliente

| Actor | Requisitos vinculados |
| --- | --- |
| Recepcionista , Gerente | RF-05 |

**Historia**

> Como Recepcionista o Gerente, quiero activar temporalmente a un cliente registrado, para impedir que sea seleccionado en el agendamiento de nuevas citas mientras no requiera atención, conservando todos sus datos y su historial clínico.

**Criterios de aceptación**

#### Escenario 1: Activación exitosa de un cliente

```gherkin
Dado que el Recepcionista o Gerente accede a la ficha de un cliente con estado «Inactivo».
Cuando selecciona la opción «Activar» y confirma la operación.
Entonces el sistema debe cambiar el estado del cliente a «Activo», registrar la fecha y el usuario responsable de la activación, y mostrar un mensaje de confirmación.
```

#### Escenario 2: Restablecimiento de la disponibilidad del cliente

```gherkin
Dado que un cliente ha sido activado y tiene el estado «Activo».
Cuando el Recepcionista o Gerente intenta seleccionarlo para realizar un nuevo agendamiento de cita u otra transacción de la clínica.
Entonces el sistema debe permitir su selección y continuar con el proceso correspondiente.
```

#### Escenario 3: Conservación de la información del cliente

```gherkin
Dado que un cliente ha sido activado.
Cuando el Recepcionista , Gerente o Veterinario consulta sus datos .
Entonces el sistema debe conservar y permitir consultar su información y los historiales clínicos asociados, sin alterar los registros existentes.
```

#### Escenario 4: Cancelación de la activación

```gherkin
Dado que el Recepcionista o Gerente inicia el proceso de activación de un cliente con estado «Inactivo».
Cuando selecciona la opción «Cancelar» en la confirmación.
Entonces el sistema debe cancelar la operación y mantener el estado del cliente como «Inactivo».
```

#### Escenario 5: Impedir la activación de un cliente dado de baja

```gherkin
Dado que el Recepcionista o Gerente accede a la ficha de un cliente con estado «De baja».
Cuando el sistema muestra las acciones disponibles.
Entonces el sistema no debe mostrar la opción «Activar», impidiendo que el cliente vuelva a estar disponible en la gestión operativa de la clínica.
```

#### Escenario 6: Evitar activaciones concurrentes duplicadas

```gherkin
Dado que un cliente tiene estado «Inactivo».
Cuando dos solicitudes simultáneas intentan activar al mismo cliente.
Entonces una solicitud debe completar la activación y la otra debe responder con conflicto «409».
Y el estado debe actualizarse y auditarse una sola vez.
```

---

## HU-06 · Consultar clientes

| Actor | Requisitos vinculados |
| --- | --- |
| Recepcionista, Gerente, Veterinario, Técnico Veterinario | RF-06 |

**Historia**

> Como Recepcionista, quiero consultar clientes registrados por su número de cédula,RUC,  primer nombre o primer apellido, para vincular o seleccionar a sus mascotas de forma inmediata en los flujos de recepción, agendamiento o consulta

**Criterios de aceptación**

La ficha del cliente muestra: tipo y número de identificación, primer nombre, primer apellido, código de país con teléfono de contacto, correo electrónico, dirección y estado.

#### Escenario 1: Búsqueda exacta por número de Cédula

```gherkin
Dado que el Recepcionista, Veterinario o Gerente se encuentra en el módulo de búsqueda de clientes,
Cuando ingresa un número de Cédula registrado y presiona el botón "Buscar",
Entonces el sistema debe mostrar, en un tiempo máximo de respuesta de 3 segundos, únicamente la ficha del cliente coincidente, incluyendo su teléfono de contacto con el código de país,
Y debe mostrar el listado de sus mascotas vinculadas para su selección inmediata.
```

#### Escenario 2: Búsqueda exacta por número de RUC

```gherkin
Dado que el Recepcionista, Veterinario o Gerente se encuentra en el módulo de búsqueda de clientes,
Cuando ingresa un número de RUC registrado y presiona el botón "Buscar",
Entonces el sistema debe mostrar, en un tiempo máximo de respuesta de 3 segundos, únicamente la ficha del cliente coincidente, incluyendo su teléfono de contacto con el código de país,
Y debe mostrar el listado de sus mascotas vinculadas para su selección inmediata.
```

#### Escenario 3: Búsqueda por coincidencia de primer nombre o primer apellido

```gherkin
Dado que el Recepcionista, Veterinario o Gerente se encuentra en el módulo de búsqueda de clientes,
Cuando ingresa al menos 2 caracteres del primer nombre o del primer apellido y presiona el botón "Buscar",
Entonces el sistema debe mostrar la lista de todos los clientes cuyo primer nombre o primer apellido contenga el texto ingresado, sin distinguir entre mayúsculas, minúsculas ni tildes,
Y debe permitir visualizar la ficha y las mascotas vinculadas al cliente seleccionado.
```

#### Escenario 4: Búsqueda sin resultados en el sistema

```gherkin
Dado que el Recepcionista, Veterinario o Gerente se encuentra en el módulo de búsqueda de clientes,
Cuando ingresa un parámetro de búsqueda que no existe en la base de datos y presiona el botón "Buscar",
Entonces el sistema debe mostrar el mensaje: "No se encontraron clientes registrados con el criterio ingresado",
Y debe ofrecer la opción "Registrar nuevo cliente".
```

---
