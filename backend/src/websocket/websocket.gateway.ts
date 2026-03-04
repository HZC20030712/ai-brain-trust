import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  },
})
export class WebsocketGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private connectedClients = new Map<string, { meetingId?: string; userId?: number }>();

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
    this.connectedClients.set(client.id, {});
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
    this.connectedClients.delete(client.id);
  }

  @SubscribeMessage('joinMeeting')
  handleJoinMeeting(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { meetingId: string },
  ) {
    const meetingId = data.meetingId;
    client.join(`meeting:${meetingId}`);

    const clientInfo = this.connectedClients.get(client.id) || {};
    clientInfo.meetingId = meetingId;
    this.connectedClients.set(client.id, clientInfo);

    // Notify others in the meeting
    client.to(`meeting:${meetingId}`).emit('userJoined', {
      clientId: client.id,
      meetingId,
    });

    return { event: 'joined', data: { meetingId } };
  }

  @SubscribeMessage('leaveMeeting')
  handleLeaveMeeting(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { meetingId: string },
  ) {
    const meetingId = data.meetingId;
    client.leave(`meeting:${meetingId}`);

    const clientInfo = this.connectedClients.get(client.id) || {};
    clientInfo.meetingId = undefined;
    this.connectedClients.set(client.id, clientInfo);

    return { event: 'left', data: { meetingId } };
  }

  @SubscribeMessage('newMessage')
  handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { meetingId: string; message: any },
  ) {
    // Broadcast message to all clients in the meeting
    this.server.to(`meeting:${data.meetingId}`).emit('message', data.message);
    return { event: 'messageSent', data: { success: true } };
  }

  @SubscribeMessage('tokenAllocated')
  handleTokenAllocated(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { meetingId: string; roleId: string },
  ) {
    this.server.to(`meeting:${data.meetingId}`).emit('tokenUpdate', {
      holderId: data.roleId,
      timestamp: new Date().toISOString(),
    });
    return { event: 'tokenUpdated' };
  }

  @SubscribeMessage('consensusUpdate')
  handleConsensusUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { meetingId: string; consensusScore: number },
  ) {
    this.server.to(`meeting:${data.meetingId}`).emit('consensus', {
      score: data.consensusScore,
      timestamp: new Date().toISOString(),
    });
    return { event: 'consensusUpdated' };
  }

  // Helper method to broadcast events from other services
  broadcastToMeeting(meetingId: string, event: string, data: any) {
    this.server.to(`meeting:${meetingId}`).emit(event, data);
  }
}
