import { io, Socket } from 'socket.io-client';
import { create } from 'zustand';

// Socket服务类型
interface SocketState {
  socket: Socket | null;
  isConnected: boolean;
  currentMeetingId: string | null;
  connect: () => void;
  disconnect: () => void;
  joinMeeting: (meetingId: string) => void;
  leaveMeeting: () => void;
  emitMessage: (meetingId: string, message: unknown) => void;
}

// 获取WebSocket URL
const getSocketUrl = () => {
  const wsUrl = import.meta.env.VITE_WS_URL;
  if (wsUrl) return wsUrl;
  // 从API URL推断WebSocket URL
  const apiUrl = import.meta.env.VITE_API_URL || '/api';
  if (apiUrl.startsWith('http')) {
    return apiUrl.replace(/^http/, 'ws');
  }
  return 'ws://localhost:3000';
};

export const useSocketStore = create<SocketState>((set, get) => ({
  socket: null,
  isConnected: false,
  currentMeetingId: null,

  connect: () => {
    const { socket } = get();
    if (socket?.connected) return;

    const newSocket = io(getSocketUrl(), {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    newSocket.on('connect', () => {
      console.log('WebSocket connected:', newSocket.id);
      set({ isConnected: true });
    });

    newSocket.on('disconnect', (reason) => {
      console.log('WebSocket disconnected:', reason);
      set({ isConnected: false });
    });

    newSocket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
      set({ isConnected: false });
    });

    set({ socket: newSocket });
  },

  disconnect: () => {
    const { socket, currentMeetingId } = get();
    if (currentMeetingId) {
      socket?.emit('leaveMeeting', { meetingId: currentMeetingId });
    }
    socket?.disconnect();
    set({ socket: null, isConnected: false, currentMeetingId: null });
  },

  joinMeeting: (meetingId: string) => {
    const { socket, currentMeetingId } = get();

    // 如果已经在另一个会议中，先离开
    if (currentMeetingId && currentMeetingId !== meetingId) {
      socket?.emit('leaveMeeting', { meetingId: currentMeetingId });
    }

    socket?.emit('joinMeeting', { meetingId });
    set({ currentMeetingId: meetingId });
  },

  leaveMeeting: () => {
    const { socket, currentMeetingId } = get();
    if (currentMeetingId) {
      socket?.emit('leaveMeeting', { meetingId: currentMeetingId });
      set({ currentMeetingId: null });
    }
  },

  emitMessage: (meetingId: string, message: unknown) => {
    const { socket } = get();
    socket?.emit('newMessage', { meetingId, message });
  },
}));

// 导出便捷方法
export const socketService = {
  on: (event: string, callback: (...args: unknown[]) => void) => {
    const socket = useSocketStore.getState().socket;
    socket?.on(event, callback);
    return () => {
      socket?.off(event, callback);
    };
  },

  off: (event: string, callback?: (...args: unknown[]) => void) => {
    const socket = useSocketStore.getState().socket;
    if (callback) {
      socket?.off(event, callback);
    } else {
      socket?.off(event);
    }
  },

  // 监听新消息
  onNewMessage: (callback: (message: unknown) => void) => {
    return socketService.on('message', callback);
  },

  // 监听权柄更新
  onTokenUpdate: (callback: (data: unknown) => void) => {
    return socketService.on('tokenUpdate', callback);
  },

  // 监听共识更新
  onConsensusUpdate: (callback: (data: unknown) => void) => {
    return socketService.on('consensus', callback);
  },

  // 监听用户加入
  onUserJoined: (callback: (data: unknown) => void) => {
    return socketService.on('userJoined', callback);
  },

  // 监听用户离开
  onUserLeft: (callback: (data: unknown) => void) => {
    return socketService.on('userLeft', callback);
  },
};

export default socketService;
