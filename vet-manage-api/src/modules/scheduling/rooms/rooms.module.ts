import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../infrastructure/database/prisma/prisma.module.js';
import { IdentityModule } from '../../identity/identity.module.js';
import { RoomRepository } from './repositories/room.repository.js';
import { RoomsController } from './routes/rooms.controller.js';
import { RegisterRoomService } from './services/register-room.service.js';

// Consultorios y salas de cada sucursal
@Module({
  imports: [PrismaModule, IdentityModule],
  controllers: [RoomsController],
  providers: [RoomRepository, RegisterRoomService],
})
export class RoomsModule {}
