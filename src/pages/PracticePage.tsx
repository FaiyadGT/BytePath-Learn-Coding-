import { ArrowRight, BookOpen, ListChecks, Route, Timer } from 'lucide-react'
import { Link } from 'react-router-dom'
import { NewcomerNotice } from '../components/learn/NewcomerNotice'
import { PageHeader } from '../components/ui/Card'
import { useTitle } from '../hooks/useBrowser'

const AREAS = [
  { to: '/topics', icon: BookOpen, title: 'Topics', text: 'A short guide to each technique, with problems to practise it on, easiest first.' },
  { to: '/study-plans', icon: Route, title: 'Study plans', text: 'Problems in an order that builds up, from first steps to the hardest problems in the library.' },
  { to: '/interviews', icon: Timer, title: 'Mock interviews', text: 'Problems you haven’t solved yet, against the clock, with hints locked until you finish.' },
  { to: '/problems', icon: ListChecks, title: 'Problem library', text: 'Every problem, searchable and filterable by difficulty, topic and status.' },
]

export default function PracticePage() {
  useTitle('Practice')
  return (
    <>
      <PageHeader title="Practice">Put what you’ve learned to work on real problems.</PageHeader>
      <NewcomerNotice />
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {AREAS.map(({ to, icon: Icon, title, text }) => (
          <li key={to}>
            <Link to={to} className="group flex h-full gap-4 rounded-lg border border-line bg-panel p-5 transition-colors hover:border-line-strong">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-line-strong text-accent" aria-hidden>
                <Icon size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 font-semibold">
                  {title}
                  <ArrowRight size={15} className="text-ink-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
                <span className="mt-1 block text-ink-3">{text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
