import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MeetingModule } from './modules/meeting/meeting.module';
import { AgentModule } from './modules/agent/agent.module';
import { DiscussionModule } from './modules/discussion/discussion.module';
import { RefereeModule } from './modules/referee/referee.module';
import { VotingModule } from './modules/voting/voting.module';
import { ExportModule } from './modules/export/export.module';
import { FactCheckModule } from './modules/fact-check/fact-check.module';
import { AuthModule } from './modules/auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { WebsocketModule } from './websocket/websocket.module';
import { AiModule } from './ai/ai.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    MeetingModule,
    AgentModule,
    DiscussionModule,
    RefereeModule,
    VotingModule,
    ExportModule,
    FactCheckModule,
    WebsocketModule,
    AiModule,
  ],
})
export class AppModule {}
