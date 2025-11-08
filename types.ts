
export interface CalendarEvent {
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  location: string;
}

export interface AnalysisResult {
  summary: string;
  fullText: string;
  calendarEvent: CalendarEvent | null;
}

export enum AppState {
  IDLE,
  ANALYZING,
  RESULT_SHOWN,
  ERROR,
}
