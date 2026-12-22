import type { InterviewFormat } from '../../shared/types.ts'

export const INTERVIEW_FORMATS: InterviewFormat[] = [
  {
    id: 'warm-up',
    title: 'Warm-up',
    minutes: 30,
    summary: 'Two easy problems, to get used to working against the clock.',
    difficulties: ['Easy', 'Easy'],
  },
  {
    id: 'phone-screen',
    title: 'Phone screen',
    minutes: 45,
    summary: 'An easy problem and a medium one, like a typical first technical call.',
    difficulties: ['Easy', 'Medium'],
  },
  {
    id: 'full-round',
    title: 'Full round',
    minutes: 60,
    summary: 'Two medium problems, the usual length of an on-site coding round.',
    difficulties: ['Medium', 'Medium'],
  },
  {
    id: 'tough-round',
    title: 'Tough round',
    minutes: 75,
    summary: 'A medium problem followed by a hard one.',
    difficulties: ['Medium', 'Hard'],
  },
]
