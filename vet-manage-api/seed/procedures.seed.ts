type IdRow = { id: string };

type ProcedureSeedTransaction = {
  servicio: {
    findUnique(args: { where: { nombre: string } }): Promise<IdRow | null>;
  };
  procedureType: {
    findFirst(args: { where: { name: string } }): Promise<IdRow | null>;
    update(args: { where: { id: string }; data: Record<string, unknown> }): Promise<IdRow>;
    create(args: { data: Record<string, unknown> }): Promise<IdRow>;
  };
  procedure: {
    findFirst(args: { where: { procedureTypeId: string; name: string } }): Promise<IdRow | null>;
    update(args: { where: { id: string }; data: Record<string, unknown> }): Promise<IdRow>;
    create(args: { data: Record<string, unknown> }): Promise<IdRow>;
  };
};

type ProcedureSeedClient = {
  $transaction<T>(callback: (tx: ProcedureSeedTransaction) => Promise<T>): Promise<T>;
};

export const PROCEDURES_DEMO = {
  types: [
    {
      name: 'Cirugía',
      description: 'Intervenciones quirúrgicas programadas y ambulatorias.',
    },
    {
      name: 'Imagenología',
      description: 'Estudios diagnósticos por ecografía y radiografía.',
    },
    {
      name: 'Odontología',
      description: 'Profilaxis dental y extracciones veterinarias.',
    },
    {
      name: 'Cuidados clínicos',
      description: 'Curaciones, suturas y procedimientos de apoyo en consulta.',
    },
  ],
  procedures: [
    {
      type: 'Cirugía',
      name: 'Esterilización canina',
      description: 'Ovariohisterectomía u orquiectomía electiva con monitoreo anestésico.',
      basePrice: 95,
      prerequisites: 'Ayuno de 12 horas y evaluación preanestésica vigente.',
      requiresHospitalization: true,
      servicio: 'Cirugía menor',
    },
    {
      type: 'Cirugía',
      name: 'Castración felina',
      description: 'Orquiectomía felina ambulatoria con recuperación controlada.',
      basePrice: 65,
      prerequisites: 'Ayuno sólido de 8 horas.',
      requiresHospitalization: false,
      servicio: 'Cirugía menor',
    },
    {
      type: 'Imagenología',
      name: 'Ecografía abdominal',
      description: 'Exploración ecográfica completa de órganos abdominales.',
      basePrice: 38,
      prerequisites: 'Ayuno de 6 horas cuando sea posible.',
      requiresHospitalization: false,
      servicio: 'Consulta de especialidad',
    },
    {
      type: 'Odontología',
      name: 'Profilaxis dental',
      description: 'Limpieza ultrasónica y pulido dental bajo sedación.',
      basePrice: 55,
      prerequisites: 'Ayuno de 8 horas y hemograma reciente.',
      requiresHospitalization: false,
      servicio: 'Cirugía menor',
    },
    {
      type: 'Cuidados clínicos',
      name: 'Limpieza de herida',
      description: 'Lavado antiséptico, desbridamiento leve y vendaje estéril.',
      basePrice: 18,
      prerequisites: null,
      requiresHospitalization: false,
      servicio: null,
    },
    {
      type: 'Cuidados clínicos',
      name: 'Aplicación de sueroterapia',
      description: 'Fluidoterapia intravenosa o subcutánea durante la atención clínica.',
      basePrice: 24,
      prerequisites: null,
      requiresHospitalization: false,
      servicio: null,
    },
  ],
} as const;

export async function seedProcedures(prisma: ProcedureSeedClient) {
  return prisma.$transaction(async (tx) => {
    const typeIds = new Map<string, string>();
    for (const type of PROCEDURES_DEMO.types) {
      const existing = await tx.procedureType.findFirst({ where: { name: type.name } });
      const saved = existing
        ? await tx.procedureType.update({
            where: { id: existing.id },
            data: { description: type.description, isActive: true },
          })
        : await tx.procedureType.create({
            data: { name: type.name, description: type.description, isActive: true },
          });
      typeIds.set(type.name, saved.id);
    }

    let proceduresCount = 0;
    for (const item of PROCEDURES_DEMO.procedures) {
      const procedureTypeId = typeIds.get(item.type);
      if (!procedureTypeId) {
        throw new Error(`No se encontró el tipo de procedimiento ${item.type}`);
      }

      let servicioId: string | null = null;
      if (item.servicio) {
        const servicio = await tx.servicio.findUnique({ where: { nombre: item.servicio } });
        if (!servicio) {
          throw new Error(
            `Falta el servicio ${item.servicio}. Ejecute primero el seed de agendamiento.`,
          );
        }
        servicioId = servicio.id;
      }

      const existing = await tx.procedure.findFirst({
        where: { procedureTypeId, name: item.name },
      });
      const data = {
        description: item.description,
        basePrice: item.basePrice,
        prerequisites: item.prerequisites,
        requiresHospitalization: item.requiresHospitalization,
        servicioId,
        isActive: true,
      };
      if (existing) {
        await tx.procedure.update({ where: { id: existing.id }, data });
      } else {
        await tx.procedure.create({
          data: { procedureTypeId, name: item.name, ...data },
        });
      }
      proceduresCount += 1;
    }

    return {
      types: typeIds.size,
      procedures: proceduresCount,
    };
  });
}
