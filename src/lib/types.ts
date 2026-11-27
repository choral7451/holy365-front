export interface Version {
  code: string;
  name: string;
  language: string;
  copyright: string;
  verseCount: number;
  chapterCount: number;
}

export interface ChapterProgress {
  chapter: number;
  verseCount: number;
  passes: number;
  inPass: number;
}

export interface BookProgress {
  book: number;
  verseCount: number;
  passes: number;
  doneForRound: number;
  completedChapters: number;
  chapters: ChapterProgress[];
}

export interface VersionSummary {
  code: string;
  name: string;
  language: string;
  totalVerses: number;
  completedRounds: number;
  currentRoundVerses: number;
  typedVerses: number;
  last: { book: number; chapter: number; verse: number; at: string | null } | null;
}

export interface Summary {
  versions: VersionSummary[];
  totals: { verses: number; chars: number; seconds: number; activeDays: number };
  streak: { current: number; longest: number };
  today: { verses: number; chars: number; seconds: number };
}

export interface ChapterState {
  versionCode: string;
  book: number;
  chapter: number;
  verseCount: number;
  passes: number;
  inPass: number;
  counts: { verse: number; count: number }[];
}

export interface ChurchRef {
  id: string;
  name: string;
  region?: string;
  memberCount?: number;
}

export interface UserCard {
  id: string;
  name: string;
  iconImageUrl: string | null;
  church: ChurchRef | null;
  weekVerses: number;
  lastActiveDay: string | null;
}

export interface Profile {
  user: { id: string; name: string; iconImageUrl: string | null; church: ChurchRef | null; joinedAt: string };
  follow: { followers: number; following: number; isFollowing: boolean; followsMe: boolean };
  isMe: boolean;
  visible: boolean;
  summary: Summary | null;
}

export interface PostVerse {
  versionCode: string;
  book: number;
  chapter: number;
  verseStart: number;
  verseEnd: number;
  text: string;
}

export interface Post {
  id: string;
  author: { id: string; name: string; iconImageUrl: string | null; church: { id: string; name: string | null } | null };
  content: string;
  aspect: '1:1' | '4:5';
  images: string[];
  verses: PostVerse[];
  /** 예전 응답 — 구절 하나 */
  verse?: PostVerse | null;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
  createdAt: string;
}

export interface PostComment {
  id: string;
  author: { id: string; name: string; iconImageUrl: string | null };
  content: string;
  createdAt: string;
}
