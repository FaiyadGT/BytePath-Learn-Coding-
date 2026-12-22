import type { SolvedBreakdown, StudyPlanDetail, StudyPlanSummary, TopicDetail } from '../../shared/types.ts'
import { DIFFICULTIES, type ProblemSummary } from '../../shared/types.ts'
import { STUDY_PLANS, type StudyPlanDefinition } from '../content/study-plans.ts'
import { TOPIC_GUIDES } from '../content/topics.ts'
import { TOPICS, type TopicSlug } from '../problems/define.ts'
import { notFound } from '../lib/errors.ts'
import type { ProblemService } from './problems.ts'

const isSolved = (p: ProblemSummary) => p.status === 'solved'

/** Omits difficulties that don't occur. */
export function breakdownOf(problems: ProblemSummary[]): SolvedBreakdown[] {
  return DIFFICULTIES.map((difficulty) => {
    const group = problems.filter((p) => p.difficulty === difficulty)
    return { difficulty, total: group.length, solved: group.filter(isSolved).length }
  }).filter((b) => b.total > 0)
}

function summarise(plan: StudyPlanDefinition, bySlug: Map<string, ProblemSummary>): StudyPlanSummary {
  const problems = plan.stages.flatMap((s) => s.problems).map((slug) => bySlug.get(slug)!)
  const next = problems.find((p) => !isSolved(p))
  return {
    slug: plan.slug,
    title: plan.title,
    level: plan.level,
    summary: plan.summary,
    stageCount: plan.stages.length,
    total: problems.length,
    solved: problems.filter(isSolved).length,
    next: next ? { slug: next.slug, title: next.title } : null,
  }
}

/** Joins the written guides and plans with the user's own progress. */
export function createLearningService(problems: ProblemService) {
  const index = async (userId: string) => new Map((await problems.all(userId)).map((p) => [p.slug, p]))

  return {
    async topic(userId: string, slug: string): Promise<TopicDetail> {
      if (!Object.hasOwn(TOPICS, slug)) throw notFound('Topic')
      const { summary, explanation, signals, example } = TOPIC_GUIDES[slug as TopicSlug]
      const rank = (p: ProblemSummary) => DIFFICULTIES.indexOf(p.difficulty)
      const list = (await problems.all(userId))
        .filter((p) => p.topics.some((t) => t.slug === slug))
        .sort((a, b) => rank(a) - rank(b) || a.number - b.number)
      return {
        slug,
        name: TOPICS[slug as TopicSlug],
        summary,
        explanation,
        signals,
        example: { title: example.title, code: example.code },
        breakdown: breakdownOf(list),
        problems: list,
      }
    },

    async plans(userId: string): Promise<StudyPlanSummary[]> {
      const bySlug = await index(userId)
      return STUDY_PLANS.map((plan) => summarise(plan, bySlug))
    },

    async plan(userId: string, slug: string): Promise<StudyPlanDetail> {
      const plan = STUDY_PLANS.find((p) => p.slug === slug)
      if (!plan) throw notFound('Study plan')
      const bySlug = await index(userId)
      return {
        ...summarise(plan, bySlug),
        stages: plan.stages.map((s) => ({ ...s, problems: s.problems.map((p) => bySlug.get(p)!) })),
      }
    },
  }
}
export type LearningService = ReturnType<typeof createLearningService>
