/** Contracts shared by the API and the client. */

export const LANGUAGES = ['python', 'java', 'cpp', 'javascript'] as const
export type Language = (typeof LANGUAGES)[number]
export const LANGUAGE_LABELS: Record<Language, string> = {
  python: 'Python',
  java: 'Java',
  cpp: 'C++',
  javascript: 'JavaScript',
}

export const DIFFICULTIES = ['Easy', 'Medium', 'Hard'] as const
export type Difficulty = (typeof DIFFICULTIES)[number]

export type Verdict =
  | 'Accepted'
  | 'Wrong Answer'
  | 'Runtime Error'
  | 'Compilation Error'
  | 'Time Limit Exceeded'

export type ProblemStatus = 'todo' | 'attempted' | 'solved'

export type ValueType =
  | 'int'
  | 'bool'
  | 'string'
  | 'int[]'
  | 'int[][]'
  | 'string[]'
  | 'string[][]'
  | 'ListNode'
  | 'TreeNode'

export interface Param {
  name: string
  type: ValueType
}

export interface User {
  id: string
  username: string
  email: string
  displayName: string
  bio: string
  profilePublic: boolean
  isAdmin: boolean
  /** Asked for the full menu before finishing the basics. */
  showEverything: boolean
  createdAt: string
}

export interface AdminOverview {
  users: number
  newThisWeek: number
  activeThisWeek: number
  lessonsCompleted: number
  problemsSolved: number
}

/** One account as an admin sees it. */
export interface AdminUser {
  id: string
  username: string
  email: string
  displayName: string
  isAdmin: boolean
  createdAt: string
  lastActiveAt: string
  lessonsCompleted: number
  problemsSolved: number
  submissions: number
  /** The first lesson they haven't finished; null once they have finished them all. */
  currentLesson: string | null
  /** When they asked for a new password, until they have one. */
  resetRequestedAt: string | null
}

/** How far people get in the course. Admins are left out. */
export interface AdminLessons {
  learners: number
  /** People with no activity for this many days count as stopped. */
  quietDays: number
  lessons: {
    slug: string
    title: string
    module: string
    started: number
    completed: number
    /** People whose next step is this lesson, and how many of them have gone quiet. */
    here: number
    stopped: number
    averageMinutes: number | null
    /** Submissions needed to solve the exercise, averaged over those who solved it. */
    averageTries: number | null
  }[]
}

export interface Health {
  ok: boolean
  executor: string
  /** 'temporary' means accounts disappear when the server restarts. */
  database: 'permanent' | 'temporary'
  /** Whether password reset emails can be sent. */
  email: boolean
}

export interface TopicSummary {
  slug: string
  name: string
  summary: string
  total: number
  solved: number
}

export interface TopicDetail {
  slug: string
  name: string
  summary: string
  explanation: string
  signals: string[]
  example: { title: string; code: string }
  breakdown: SolvedBreakdown[]
  problems: ProblemSummary[]
}

export interface StudyPlanSummary {
  slug: string
  title: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  summary: string
  stageCount: number
  total: number
  solved: number
  /** First unsolved problem in order; null once the plan is complete. */
  next: { slug: string; title: string } | null
}

export interface StudyPlanDetail extends StudyPlanSummary {
  stages: { title: string; goal: string; problems: ProblemSummary[] }[]
}

export interface ListSummary {
  id: string
  name: string
  description: string
  total: number
  solved: number
  /** Only meaningful when the request named a problem. */
  containsProblem: boolean
}

export interface ListDetail {
  id: string
  name: string
  description: string
  problems: ProblemSummary[]
}

export interface ProblemSummary {
  number: number
  slug: string
  title: string
  difficulty: Difficulty
  topics: { slug: string; name: string }[]
  status: ProblemStatus
  bookmarked: boolean
  /** Percentage from real submissions; null until somebody has submitted. */
  acceptanceRate: number | null
}

export interface Page<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export interface ProblemExample {
  input: string
  output: string
  explanation?: string
}

export interface Editorial {
  approach: string
  time: string
  space: string
  code: string
}

export interface NamedValue {
  name: string
  value: string
}

export interface ProblemDetail extends ProblemSummary {
  description: string
  inputFormat: string
  outputFormat: string
  constraints: string[]
  examples: ProblemExample[]
  hints: string[]
  editorial: Editorial
  starterCode: Record<Language, string>
  sampleCases: { input: NamedValue[]; expected: string }[]
  totalCases: number
  totalSubmissions: number
  prev: string | null
  next: string | null
}

export type CaseStatus = 'passed' | 'failed' | 'error' | 'not_run'

export interface CaseResult {
  index: number
  status: CaseStatus
  input: NamedValue[]
  expected: string
  actual: string | null
  stdout: string
  /** Wall-clock milliseconds measured around the call to the solution. */
  runtimeMs: number | null
}

export interface RunResult {
  verdict: Verdict
  passed: number
  total: number
  /** CPU time of the whole process, including interpreter start-up. */
  runtimeMs: number | null
  memoryKb: number | null
  errorMessage: string | null
  cases: CaseResult[]
}

export interface SubmissionSummary {
  id: string
  problem: { number: number; slug: string; title: string; difficulty: Difficulty }
  language: Language
  verdict: Verdict
  passed: number
  total: number
  runtimeMs: number | null
  memoryKb: number | null
  createdAt: string
}

export interface SubmissionDetail extends SubmissionSummary {
  code: string
  errorMessage: string | null
  /** The case that decided a failing verdict, including its input. */
  failedCase: CaseResult | null
}

export interface SolvedBreakdown {
  difficulty: Difficulty
  solved: number
  total: number
}

export interface CoreStats {
  solved: number
  totalProblems: number
  breakdown: SolvedBreakdown[]
  submissions: number
  accepted: number
  acceptanceRate: number | null
  currentStreak: number
  longestStreak: number
  /** Whether today already counts towards the streak. */
  activeToday: boolean
}

export interface DayActivity {
  /** YYYY-MM-DD in the time zone of the person it is about. */
  date: string
  solved: number
  submissions: number
}

export interface Achievement {
  id: string
  title: string
  description: string
  progress: number
  target: number
  earnedAt: string | null
}

/** A stored submission together with anything it just earned. */
export interface SubmitResult {
  submission: SubmissionDetail
  earned: Achievement[]
}

export interface PublicProfile {
  username: string
  displayName: string
  bio: string
  createdAt: string
  isPublic: boolean
  isOwner: boolean
  stats: CoreStats
  /** The past year, oldest first, starting on a Sunday. */
  days: DayActivity[]
  /** Only the earned ones. */
  achievements: Achievement[]
  recentSolves: { slug: string; title: string; difficulty: Difficulty; solvedAt: string }[]
}

export interface InterviewFormat {
  id: string
  title: string
  minutes: number
  summary: string
  difficulties: Difficulty[]
}

interface InterviewBase {
  id: string
  title: string
  minutes: number
  startedAt: string
  /** By the server's clock when it answered. 0 once time is up or the user finished. */
  remainingMs: number
  /** Whether the user has closed it, as opposed to time just running out. */
  finished: boolean
}

export interface InterviewSummary extends InterviewBase {
  total: number
  solved: number
}

export interface InterviewDetail extends InterviewBase {
  problems: {
    slug: string
    number: number
    title: string
    difficulty: Difficulty
    attempts: number
    /** Time from the start to the first accepted solution. */
    solvedAfterMs: number | null
  }[]
}

export type LessonStatus = 'completed' | 'available' | 'locked'

export interface LearningSummary {
  completed: number
  /** Lessons written so far. */
  total: number
  studySeconds: number
  /** Level 0, which everything else builds on. */
  foundations: { completed: number; total: number }
  /** Finished the basics, or showed they already know them by solving problems. */
  settledIn: boolean
  /** The first lesson that is open and not yet complete. */
  next: {
    slug: string
    title: string
    minutes: number
    module: string
    level: number
    levelTitle: string
    moduleCompleted: number
    moduleTotal: number
    objectives: string[]
    progress: LessonProgress
  } | null
}

export interface CurriculumData {
  levels: {
    number: number
    title: string
    summary: string
    modules: {
      slug: string
      title: string
      summary: string
      topics: string[]
      /** Empty while the module is still being written. */
      lessons: { slug: string; title: string; minutes: number; status: LessonStatus }[]
    }[]
  }[]
  learning: LearningSummary
}

export interface CheckView {
  id: string
  kind: 'choice' | 'true-false' | 'predict'
  prompt: string
  code?: string
  options: string[]
}

export interface CheckResult {
  chosen: number
  correct: boolean
  answer: number
  explanation: string
}

export type LessonSection =
  | { kind: 'text'; title?: string; body: string }
  | { kind: 'code'; title?: string; code: string; input?: string; output: string; notes: string[] }
  | {
      kind: 'trace'
      title?: string
      caption: string
      code: string
      steps: { line: number; note: string; output?: string; vars?: Record<string, string> }[]
    }
  | { kind: 'expression'; title?: string; caption: string; steps: { expression: string; note: string }[] }
  | { kind: 'playground'; title?: string; body: string; code: string; input?: string; output: string; tries: string[] }
  | { kind: 'check'; check: CheckView; result: CheckResult | null }

export interface ExerciseView {
  kind: 'output' | 'function'
  instructions: string
  starter: string
  hints: string[]
  examples: { input: string; output: string }[]
  /** The model answer, once the exercise is solved. */
  solution: string | null
}

export interface LessonProgress {
  checksCorrect: number
  checksTotal: number
  exerciseSolved: boolean
  completedAt: string | null
}

export interface LessonDetail {
  slug: string
  title: string
  minutes: number
  levelNumber: number
  levelTitle: string
  moduleTitle: string
  position: { index: number; total: number }
  /** The lesson to finish first, while this one is locked. Its content is withheld until then. */
  locked: { slug: string; title: string } | null
  objectives: string[]
  sections: LessonSection[]
  exercise: ExerciseView | null
  takeaways: string[]
  progress: LessonProgress
  prev: { slug: string; title: string; status: LessonStatus } | null
  next: { slug: string; title: string; status: LessonStatus } | null
}

export interface CheckAnswerResult {
  result: CheckResult
  progress: LessonProgress
  earned: Achievement[]
}

export interface ExerciseSubmitResult {
  result: RunResult
  progress: LessonProgress
  solution: string | null
  earned: Achievement[]
}

/** What a freely edited program did. Nothing is compared or stored. */
export interface PlaygroundResult {
  status: 'ok' | 'error' | 'syntax' | 'timeout'
  output: string
  errorMessage: string | null
}

/**
 * Python runs in the visitor's own browser. The server sends the program to run, and later
 * checks its output; expected answers never leave the server.
 */
export interface BrowserProgram {
  source: string
  stdin: string
  timeLimitSec: number
  /** Starts each line of the output that carries a result. */
  marker: string
}

/** What happened when the browser ran a `BrowserProgram`. */
export interface BrowserExecution {
  marker: string
  outcome: 'ok' | 'compile_error' | 'runtime_error' | 'time_limit'
  stdout: string
  stderr: string
  runtimeMs: number | null
}

/** Visitors have no saved progress, so the browser keeps it until they sign up. */
export type GuestCheckResult = Pick<CheckAnswerResult, 'result'>
export type GuestSubmitResult = Pick<ExerciseSubmitResult, 'result' | 'solution'>

export interface ActivityItem {
  type: 'account_created' | 'problem_solved' | 'achievement' | 'lesson_completed'
  createdAt: string
  achievement?: { id: string; title: string }
  lesson?: { slug: string; title: string }
  problem: { slug: string; title: string; difficulty: Difficulty } | null
}

export interface DashboardData {
  stats: CoreStats
  learning: LearningSummary
  daily: ProblemSummary
  dueReviews: ProblemSummary[]
  recommended: (ProblemSummary & { reason: string })[]
  recentSubmissions: SubmissionSummary[]
  activity: ActivityItem[]
  /** The last seven days, ending today. `finished` counts lessons and problems. */
  week: { date: string; minutes: number; finished: number }[]
}

export interface StatisticsData {
  stats: CoreStats
  /** The past year, oldest first, starting on a Sunday. */
  days: DayActivity[]
  /** How solved problems got there; null until something is solved. */
  solving: { firstTry: number; averageSubmissions: number } | null
  verdicts: { verdict: Verdict; count: number }[]
  languages: { language: Language; count: number }[]
  topics: TopicSummary[]
}

export interface ApiErrorBody {
  error: { code: string; message: string; fields?: Record<string, string> }
}
