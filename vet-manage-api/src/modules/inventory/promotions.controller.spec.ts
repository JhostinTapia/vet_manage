import 'reflect-metadata';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import type { ExecutionContext } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { PERMISSIONS_METADATA } from '../identity/decorators/require-permissions.decorator.js';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../identity/guards/permissions.guard.js';
import { PromotionsController } from './promotions.controller.js';

describe('PromotionsController HU-13', () => {
  it('protege el registro con JWT y el permiso exclusivo de configuración', () => {
    const handler = Object.getOwnPropertyDescriptor(PromotionsController.prototype, 'create')?.value;
    expect(Reflect.getMetadata(PERMISSIONS_METADATA, handler)).toEqual(['inventory:configure-promotions']);
    expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toEqual([JwtAuthGuard, PermissionsGuard]);
  });

  it('protege la consulta por lote con JWT y inventory:read', () => {
    const handler = Object.getOwnPropertyDescriptor(PromotionsController.prototype, 'listForBatch')?.value;
    expect(Reflect.getMetadata(PERMISSIONS_METADATA, handler)).toEqual(['inventory:read']);
    expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toEqual([JwtAuthGuard, PermissionsGuard]);
  });

  it('registra promociones con la respuesta estándar y el mensaje oficial', async () => {
    const promotion = { id: 'promotion-1', batchId: 'batch-1', percentage: '10' };
    const create = vi.fn().mockResolvedValue(promotion);
    const controller = new PromotionsController({ create } as never);
    const input = { batchId: 'batch-1', percentage: '10', startDate: '2026-11-01', endDate: '2026-11-20' };

    await expect(controller.create(input)).resolves.toEqual({
      statusCode: 201,
      success: true,
      message: 'Promoción registrada correctamente',
      data: promotion,
    });
    expect(create).toHaveBeenCalledWith(input);
  });

  it('devuelve promociones asociadas al lote en el envelope estándar', async () => {
    const promotions = [{ id: 'promotion-1', batchId: 'batch-1', percentage: '10' }];
    const listForBatch = vi.fn().mockResolvedValue(promotions);
    const controller = new PromotionsController({ listForBatch } as never);

    await expect(controller.listForBatch('batch-1')).resolves.toEqual({
      statusCode: 200,
      success: true,
      message: 'Operación realizada correctamente',
      data: promotions,
    });
    expect(listForBatch).toHaveBeenCalledWith('batch-1');
  });

  it('el guard permite al Gerente autorizado y rechaza a quien no tiene el permiso', async () => {
    const handler = Object.getOwnPropertyDescriptor(PromotionsController.prototype, 'create')?.value;
    const context = {
      getHandler: () => handler,
      getClass: () => PromotionsController,
      switchToHttp: () => ({ getRequest: () => ({ user: { id: 'user-1' } }) }),
    } as unknown as ExecutionContext;
    const access = { getPermissionKeys: vi.fn() };
    const guard = new PermissionsGuard(new Reflector(), access as never);

    access.getPermissionKeys.mockResolvedValue(new Set(['inventory:configure-promotions']));
    await expect(guard.canActivate(context)).resolves.toBe(true);

    access.getPermissionKeys.mockResolvedValue(new Set(['inventory:manage-products']));
    await expect(guard.canActivate(context)).rejects.toMatchObject({ statusCode: 403 });
  });

  it('rechaza la petición sin JWT', async () => {
    const context = {
      switchToHttp: () => ({ getRequest: () => ({ headers: {} }) }),
    } as unknown as ExecutionContext;
    const guard = new JwtAuthGuard({ verify: vi.fn() } as never, { findActiveUser: vi.fn() } as never);

    await expect(guard.canActivate(context)).rejects.toMatchObject({ statusCode: 401 });
  });
});
