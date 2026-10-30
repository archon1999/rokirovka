export interface Player {
  slug: string;
  name: string;
  title: string;
  born: number;
  bio: string;
  color: string;
  fide_id: string;
  fide_url: string;
  details: PlayerDetails;
  rating: {
    period: string;
    standard: number | null;
    rapid: number | null;
    blitz: number | null;
    source_url: string;
  } | null;
}
export interface PlayerPhotoData {
  url: string;
  source_url: string;
  credit: string;
  checked_on: string;
  license?: string;
  license_url?: string;
  changes?: string;
}
export interface PlayerDetails {
  official_name?: string;
  gender?: "female" | "male";
  intro?: string;
  photo?: PlayerPhotoData;
  accounts?: {
    platform: string;
    username: string;
    url: string;
    source_url: string;
    checked_on: string;
  }[];
  lichess_fide_url?: string;
  highlights?: {
    year: number;
    title: string;
    text: string;
    source_url: string;
    event_slug?: string;
  }[];
}
export interface WorldRating {
  rank: number;
  fide_id: string;
  name: string;
  federation: string;
  rating: number;
  born: number | null;
  expected_rating: number | null;
  expected_rank: number | null;
}
export interface WorldRatings {
  discipline: string;
  category: string;
  period: string;
  checked_at: string;
  next_refresh_at: string;
  stale: boolean;
  refresh_interval_seconds: number;
  source_url: string;
  players: WorldRating[];
  profiles: Record<
    string,
    { slug: string; name: string; photo?: PlayerPhotoData }
  >;
}
export interface EventResult {
  name: string;
  player_slug: string | null;
  rank: number | null;
  score: string;
  award: string;
  category: string;
  source_url: string;
}
export interface Event {
  slug: string;
  title: string;
  kind: string;
  location: string;
  start_date: string;
  end_date: string;
  summary: string;
  source_url: string;
  verification: string;
  checked_on: string;
  results: EventResult[];
  games?: MasterGame[];
}
export interface MasterGame {
  study_slug?: string | null;
  slug: string;
  white: string;
  black: string;
  date: string | null;
  year: number;
  result: string;
  summary: string;
  source_url: string;
  event_title: string;
  event_slug: string | null;
  collection: "world" | "uzbek";
  players: { slug: string; name: string }[];
  details: MasterGameDetails;
  start_fen?: string;
  moves?: string[];
  san?: string[];
  pgn?: string;
}
export interface MasterGameDetails {
  title?: string;
  site?: string;
  round?: string;
  topics?: string[];
  speed?: "classical" | "rapid" | "blitz" | "casual";
  media_note?: string;
  question?: string;
  focus_ply?: number;
  focus_fen?: string;
  ply_count?: number;
  source_label?: string;
  source_note?: string;
  context_sources?: { title: string; url: string }[];
}
export interface MasterGameCatalog {
  collections?: {
    slug: string;
    title: string;
    description: string;
    goal: string;
    games: string[];
  }[];
  games: MasterGame[];
  players: { slug: string; name: string }[];
  topics: { slug: string; title: string }[];
}
export interface Season {
  slug: string;
  title: string;
  year: number;
  description: string;
  events: Event[];
}
export interface Archive {
  players: Player[];
  seasons: Season[];
  games: MasterGame[];
  game_count: number;
}
export interface PlayerDetail extends Player {
  history: {
    period: string;
    standard: number | null;
    rapid: number | null;
    blitz: number | null;
    source_url: string;
  }[];
  results: {
    event: string;
    event_slug: string;
    date: string;
    rank: number | null;
    score: string;
    award: string;
    category: string;
    source_url: string;
  }[];
  games: MasterGame[];
}
