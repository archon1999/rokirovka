export interface User {
  id: number;
  name: string;
  email: string;
  is_guest: boolean;
  can_access_admin?: boolean;
  live_play_until?: string | null;
  puzzle_rating: number;
  play_rating: number;
  daily_goal: number;
}
export interface LessonSummary {
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  order: number;
  stage: string;
  exercise_count: number;
  completed?: boolean;
  solved_count?: number;
  review_due?: string | null;
}
export interface Stage {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  icon: string;
  color: string;
  order: number;
  objectives: string[];
  study_plan?: {
    guide: string;
    goal: string;
    routine: string[];
    checkpoint: string;
  } | null;
  lessons: LessonSummary[];
}
export interface Exercise {
  id: string;
  fen: string;
  prompt: string;
  explanation: string;
  hint: string;
  rule: string;
}
export interface Lesson extends LessonSummary {
  next_lesson: LessonSummary | null;
  previous_lesson: LessonSummary | null;
  stage_title: string;
  sections: { title: string; text: string }[];
  exercises: Exercise[];
  sources: { title: string; url: string }[];
  progress: { solved: string[]; completed: boolean; review_due: string | null };
}
export interface Resource {
  slug: string;
  kind: string;
  title: string;
  author: string;
  description: string;
  level: string;
  topics: string[];
  language: string;
  url: string;
  sample_url: string;
  color: string;
  saved: boolean;
  study_note?: string | null;
}
export interface TrainingCatalog {
  total: number;
  themes: {
    key: string;
    title: string;
    count: number;
    description?: string;
    guide?: string;
    focus?: string;
  }[];
}
export interface Run {
  id: string;
  mode: string;
  score: number;
  mistakes: number;
  combo: number;
  finished: boolean;
  puzzle_done: boolean;
  expires_at: string | null;
  starts_at?: string | null;
  room_id?: string;
  server_now: string;
  rating: number;
  position: number;
  total: number;
  puzzle?: {
    id: number;
    fen: string;
    rating: number;
    color: "white" | "black";
    themes: string[];
  };
  solution?: PuzzleSolution;
  results?: TrainingResult[];
  correct?: boolean;
  message?: string;
  last_move?: string | null;
}
export interface PuzzleSolution {
  moves: string[];
  san: string[];
  fen: string;
  explanation: string;
  source: string;
  source_url: string;
}
export interface TrainingResult {
  puzzle_id: number;
  position: number;
  solved: boolean;
  rating: number;
  rating_change: number;
  solution: PuzzleSolution;
}
export interface TrainingHistory {
  id: string;
  mode: string;
  score: number;
  mistakes: number;
  date: string;
  finished: boolean;
  expires_at: string | null;
  url: string;
}
export interface Dashboard {
  learning_plan?: LearningPlan;
  completed_lessons: number;
  total_lessons: number;
  puzzles_solved: number;
  today_solved: number;
  accuracy: number | null;
  streak: number;
  activity: { date: string; puzzles: number; active: boolean }[];
  history: TrainingHistory[];
  continue_training: TrainingHistory | null;
  mistakes: {
    puzzle__id: number;
    puzzle__themes: string[];
    puzzle__rating: number;
    created_at: string;
  }[];
  review_lessons: LessonSummary[];
  continue_lesson: LessonSummary | null;
  games_played: number;
  drills_played: number;
  storm_best: number;
}

export interface LearningPlan {
  date: string;
  basis: string;
  steps: {
    title: string;
    description: string;
    url: string;
    kind: string;
    done: boolean;
  }[];
  topics: {
    key: string;
    title: string;
    attempts: number;
    solved: number;
    accuracy: number;
    enough: boolean;
  }[];
}
