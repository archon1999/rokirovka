export interface StudyLesson {
  slug: string;
  title: string;
  summary: string;
  kind: "master" | "endgame";
  topics: string[];
  count: number;
  minutes: number;
  completed: boolean;
  game_slug: string | null;
  source_url: string;
  preview_fen: string;
  url: string;
}

export interface StudySession {
  id: string;
  title: string;
  index: number;
  total: number;
  finished: boolean;
  independent: number;
  resolved: number;
  lesson_slug: string | null;
  source_game: string | null;
  review_due: string | null;
  kind: "master" | "endgame" | "review";
  message?: string;
  current: {
    fen: string;
    start_fen: string;
    prompt: string;
    color: "white" | "black";
    resolved: boolean;
    correct?: boolean;
    attempts: number;
    hint_used: boolean;
    last_move?: string;
    hint?: string;
    explanation?: string;
    solution?: string;
    alternative?: boolean;
    analysis_url?: string;
  } | null;
  recap?: {
    prompt: string;
    explanation: string;
    solution: string;
    fen: string;
    correct: boolean;
    hint: boolean;
  }[];
}
