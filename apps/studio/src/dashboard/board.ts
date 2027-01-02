export type Word = "good" | "bad" | "mixed";

export interface Said {
  readonly time: string;
  readonly word: Word;
  readonly words: string;
  readonly from: string;
}

export interface Film {
  readonly title: string;
  readonly id: string | null;
  readonly file: string | null;
  readonly type: string | null;
  readonly session: string | null;
  readonly private: boolean;
  readonly brief: string | null;
  readonly briefFrom: string | null;
  readonly draft: string | null;
  readonly draftFrom: string | null;
  readonly verdicts: readonly Said[];
  readonly unknown: string | null;
  readonly review: string | null;
  readonly newer: string | null;
}

export interface Level {
  readonly id: string;
  readonly name: string;
  readonly level: 0 | 1 | 2 | 3 | 4;
  readonly films: readonly Film[];
}

export interface OpenSession {
  readonly id: string;
  readonly folder: string;
  readonly making: string;
  readonly brief: string | null;
  readonly started: number;
  readonly state: "working" | "you" | "job" | "stopped";
  readonly since: number;
  readonly words: string;
  readonly picture: {
    readonly url: string;
    readonly film: boolean;
    readonly file: string;
    readonly time: number;
  } | null;
}

export interface Waiting {
  readonly id: string;
  readonly title: string;
  readonly version: number;
  readonly made: string;
}

export interface Best {
  readonly id: string;
  readonly file: string;
  readonly said: Said | null;
}

export interface Lesson {
  readonly title: string;
  readonly said: Said;
  readonly taught: string | null;
}

export interface Focus {
  readonly updated: string;
  readonly focus: string;
  readonly why: string;
  readonly next: string;
  readonly needs_lucas: readonly string[];
}

export interface Credits {
  readonly left: number;
  readonly limit: number;
  readonly renews: string;
  readonly rollover: string;
  readonly source: string;
  readonly measured: string;
}

export interface Proof {
  readonly url: string;
  readonly what: string;
}

interface Option {
  readonly rank: number;
  readonly name: string;
  readonly have: boolean;
  readonly proof?: readonly Proof[];
  readonly checked: string;
  readonly file: string;
}

export interface Model extends Option {
  readonly job: string;
  readonly free: boolean;
  readonly why: string;
  readonly where?: readonly {
    readonly service: string;
    readonly price: string;
    readonly have: boolean;
  }[];
  readonly runs_on?: readonly string[];
  readonly tried?: { readonly result: string; readonly words?: string };
}

export interface Subscription extends Option {
  readonly month_usd: number | null;
  readonly first_month_usd?: number | null;
  readonly gives: string;
  readonly anime_seconds_1080p?: number | null;
  readonly models?: readonly string[];
  readonly agents_can_drive?: string;
  readonly may_publish?: string;
  readonly adds: string;
  readonly catch?: string;
  readonly advice: string;
}

export interface Way {
  readonly id: string;
  readonly name: string;
  readonly level: number;
  readonly next: string;
}

export interface RankedWay {
  readonly name: string;
  readonly who: string | null;
  readonly cost: string | null;
  readonly time: string | null;
  readonly steps: readonly string[];
  readonly clip: string | null;
  readonly url: string | null;
  readonly tried: boolean;
}

export interface Ranking {
  readonly id: string;
  readonly name: string;
  readonly kind:
    | "film"
    | "asset"
    | "sound"
    | "mend"
    | "check"
    | "find"
    | "show"
    | "run";
  readonly file: string;
  readonly ways: readonly RankedWay[];
}

export interface Planned {
  readonly id: string;
  readonly name: string;
  readonly type?: string;
  readonly what: string;
  readonly state: "making" | "next" | "later" | "dropped" | "done";
  readonly was?: "next" | "later";
  readonly session?: string;
  readonly brief?: string;
  readonly picture?: string;
  readonly needs?: string;
}

export interface Queue {
  readonly films: readonly Planned[];
  readonly system: readonly Planned[];
}

export interface Choice {
  readonly time: string;
  readonly kind:
    | "next"
    | "queue"
    | "way"
    | "model"
    | "plan"
    | "answer"
    | "words";
  readonly about: string;
  readonly name: string;
  readonly choice: string | null;
  readonly words: string;
  readonly session: string | null;
  readonly page: string;
  readonly open?: boolean;
}

export interface Board {
  readonly sessions: readonly OpenSession[];
  readonly focus: Focus | null;
  readonly waiting: readonly Waiting[];
  readonly levels: readonly Level[];
  readonly films: readonly Film[];
  readonly best: readonly Best[];
  readonly lessons: readonly Lesson[];
  readonly credits: Credits | null;
  readonly models: readonly Model[];
  readonly subscriptions: readonly Subscription[];
  readonly ways: readonly Way[];
  readonly ranking: readonly Ranking[];
  readonly choices: readonly Choice[];
  readonly queue: Queue;
  readonly broken: readonly string[];
}
