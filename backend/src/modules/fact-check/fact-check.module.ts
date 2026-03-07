import { Module } from '@nestjs/common';
import { FactCheckService } from './fact-check.service';
import { FactCheckController } from './fact-check.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { WebsocketModule } from '../../websocket/websocket.module';

@Module({
  imports: [PrismaModule, WebsocketModule],
  controllers: [FactCheckController],
  providers: [FactCheckService],
  exports: [FactCheckService],
})
export class FactCheckModule {}
