import { IsUUID, ValidateBy, type ValidationArguments } from 'class-validator';

export const INVALID_RATE_MESSAGE = 'Ingrese un importe mayor a cero con hasta dos decimales';
export const REQUIRED_RATE_MESSAGE = 'El campo tarifa es obligatorio';

export const validRateAmount = {
  name: 'validRateAmount',
  validator: {
    validate(value: unknown) {
      return typeof value === 'number' && value > 0 && /^\d{1,10}(\.\d{1,2})?$/.test(String(value));
    },
    defaultMessage: (args: ValidationArguments) => (typeof args.value === 'string' && !args.value.trim()) || args.value === null || args.value === undefined
      ? REQUIRED_RATE_MESSAGE
      : INVALID_RATE_MESSAGE,
  },
};

export class CreateRateDto {
  @IsUUID('all', { message: 'Seleccione el servicio' })
  servicioId!: string;

  @IsUUID('all', { message: 'Seleccione la sucursal' })
  sucursalId!: string;

  @ValidateBy(validRateAmount, { message: INVALID_RATE_MESSAGE })
  importe!: number;
}
