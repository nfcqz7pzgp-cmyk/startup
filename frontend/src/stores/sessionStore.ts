import { create } from 'zustand';

interface Session {
  _id: string;
  goal_name: string;
  duration_minutes: number;
  start_time: string;
  status: string;
}

interface SessionState {
  activeSession: Session | null;
  setActiveSession: (session: Session | null) => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  activeSession: null,
  setActiveSession: (session) => set({ activeSession: session }),
}));
