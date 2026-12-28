import type { ValueType } from '../../../shared/types.ts'

/** A question with its answer. Only `CheckView` fields ever reach the browser before it is answered. */
export interface CheckDefinition {
  id: string
  kind: 'choice' | 'true-false' | 'predict'
  prompt: string
  code?: string
  options: string[]
  answer: number
  /** Why the right answer is right, shown after any attempt. */
  explanation: string
}

export type SectionDefinition =
  /** Paragraphs separated by blank lines; `code`, **bold** and lines starting with "- " are supported. */
  | { kind: 'text'; title?: string; body: string }
  | { kind: 'code'; title?: string; code: string; input?: string; output: string; notes: string[] }
  /** Steps through a program line by line. `line` is 1-based; `vars` is the state after that line ran. */
  | {
      kind: 'trace'
      title?: string
      caption: string
      code: string
      steps: { line: number; note: string; output?: string; vars?: Record<string, string> }[]
    }
  /** Rewrites an expression one operation at a time. */
  | { kind: 'expression'; title?: string; caption: string; steps: { expression: string; note: string }[] }
  /** A short program the learner can change and run. `output` is what it prints before any change. */
  | { kind: 'playground'; title?: string; body: string; code: string; input?: string; output: string; tries: string[] }
  | { kind: 'check'; check: CheckDefinition }

interface ExerciseBase {
  instructions: string
  /** Python. Beginner starters do part of the work; later lessons give less. */
  starter: string
  hints: string[]
  /** A model answer, checked by the tests and shown once the exercise is solved. */
  solution: string
}

/** The program reads from standard input and its printed output is compared line by line. */
export interface OutputExercise extends ExerciseBase {
  kind: 'output'
  cases: { stdin: string; stdout: string; sample: boolean }[]
}

/** The program defines a function whose return value is compared, as in the problem library. */
export interface FunctionExercise extends ExerciseBase {
  kind: 'function'
  fn: string
  params: [name: string, type: ValueType][]
  returns: ValueType
  examples: unknown[][]
  hidden: unknown[][]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  solve: (...args: any[]) => unknown
}

export interface LessonDefinition {
  slug: string
  title: string
  minutes: number
  objectives: string[]
  sections: SectionDefinition[]
  exercise: OutputExercise | FunctionExercise
  takeaways: string[]
}

export interface ModuleDefinition {
  slug: string
  title: string
  summary: string
  /** What the module will cover. Shown as a plan until its lessons are written. */
  topics: string[]
  lessons: LessonDefinition[]
}

export interface LevelDefinition {
  number: number
  title: string
  summary: string
  modules: ModuleDefinition[]
}
