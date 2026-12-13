import { IsArray, IsOptional, IsString } from 'class-validator';

// Los obligatorios y los formatos los valida el servicio, para responder con los mensajes de la HU-01.
export class ClientRegistrationDto {
  @IsOptional()
  @IsString()
  identificationType?: string;

  @IsOptional()
  @IsString()
  identification?: string;

  @IsOptional()
  @IsString()
  firstName?: string;

  @IsOptional()
  @IsString()
  lastName?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  phoneCountryCode?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  address?: string;

  // Se acepta por compatibilidad con clientes existentes; el servicio asigna siempre el rol `client`.
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  roles?: string[];
}

export class ClientResponseDto {
  id: string;
  personId: string;
  identificationType: 'CEDULA' | 'RUC';
  identification: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneCountryCode: string | null;
  phone: string | null;
  address: string | null;
  status: string;
  roles: { name: string; displayName: string }[];
  existingPerson: boolean;
  passwordAssigned: boolean;
  credentialsSent: boolean;
}
