import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Boxes, ClipboardCheck, Download, Radar, FolderUp } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const sections = [
  {
    to: '/read',
    icon: BookOpen,
    title: 'Read the books & tutorials',
    description:
      'The full main book, companion workbook, seven tutorial parts, and the student guide — online, searchable, with rigor toggles.',
    accent: '#0b7a75',
  },
  {
    to: '/live-demo',
    icon: Boxes,
    title: 'Run the AeroDesk sandbox',
    description:
      'The embedded, fully client-side version of the booking domain: models, validation, capacity checks — running in your browser with IndexedDB.',
    accent: '#a8482a',
  },
  {
    to: '/simulator',
    icon: Radar,
    title: 'Play the 3D event-loop game',
    description:
      'Feed macrotasks and microtasks into a spinning Node.js event loop and watch the ordering rules come alive in 3D.',
    accent: '#96601a',
  },
  {
    to: '/assessments',
    icon: ClipboardCheck,
    title: 'Track your mastery',
    description:
      'Part quizzes with explanations, a persistent mastery tracker, and JSON/CSV exports you can attach to your portfolio.',
    accent: '#35579e',
  },
  {
    to: '/downloads',
    icon: Download,
    title: 'Download everything',
    description:
      'Main book and workbook (PDF + DOCX), slide deck (PPTX + PDF), trainer and student guides — all FOSS-licensed.',
    accent: '#7a4a9c',
  },
  {
    to: '/library',
    icon: FolderUp,
    title: 'Bring your own content',
    description:
      'Upload books, comics, slides, videos, and stories into your private browser library, with manifest export and import.',
    accent: '#3f7434',
  },
];

const studyMap: Array<{ part: string; title: string; chapter: string; lab: string }> = [
  { part: '00', title: 'Introduction & architecture', chapter: 'Chapter 0', lab: 'Setup' },
  { part: '01', title: 'Runtime foundations', chapter: 'Chapter 1', lab: 'L1' },
  { part: '02', title: 'Building the API server', chapter: 'Chapter 2', lab: 'L2' },
  { part: '03', title: 'Sequelize data layer', chapter: 'Chapters 3–4', lab: 'L3, L4' },
  { part: '04', title: 'Validation & security', chapter: 'Chapters 5–6', lab: 'L5, L6' },
  { part: '05', title: 'Testing & quality gates', chapter: 'Chapter 7', lab: 'L7' },
  { part: '06', title: 'Production readiness', chapter: 'Chapter 8', lab: 'L8' },
];

export function Home() {
  return (
    <div className="space-y-12">
      <section className="relative overflow-hidden rounded-xl border bg-gradient-to-br from-primary/10 via-background to-accent/20 px-6 py-14 md:px-12">
        <div className="max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Draft Edition</Badge>
            <Badge variant="secondary">Node.js 22 LTS</Badge>
            <Badge variant="secondary">Express 5</Badge>
            <Badge variant="secondary">Sequelize 6</Badge>
            <Badge variant="secondary">TypeScript 5</Badge>
          </div>
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
            Supercharging Node.js Applications
          </h1>
          <p className="text-lg text-muted-foreground">
            From fundamentals to production-ready APIs — one complete ecosystem built around a
            single case study: the <strong>AeroDesk</strong> airline booking API. Read the books,
            follow the tutorials, break things in the sandbox, and prove your mastery.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild size="lg">
              <Link to="/read">
                Start reading <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/live-demo">Try the live sandbox</Link>
            </Button>
          </div>
        </div>
      </section>

      <section aria-labelledby="sections-heading" className="space-y-4">
        <h2 id="sections-heading" className="text-2xl font-semibold">
          Everything in this portal
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((section) => (
            <Link key={section.to} to={section.to} className="group">
              <Card className="h-full transition-shadow group-hover:shadow-md">
                <CardHeader className="pb-3">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: section.accent }}
                  >
                    <section.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <CardTitle className="pt-2 group-hover:underline">{section.title}</CardTitle>
                  <CardDescription>{section.description}</CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
                    Open <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="map-heading" className="space-y-4">
        <h2 id="map-heading" className="text-2xl font-semibold">
          The study map
        </h2>
        <p className="text-muted-foreground">
          Seven tutorial parts, eight book chapters, eight labs — one route through the material:
        </p>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Part</th>
                <th scope="col" className="px-4 py-3 font-medium">Tutorial</th>
                <th scope="col" className="px-4 py-3 font-medium">Book</th>
                <th scope="col" className="px-4 py-3 font-medium">Workbook lab</th>
              </tr>
            </thead>
            <tbody>
              {studyMap.map((row) => (
                <tr key={row.part} className="border-t">
                  <td className="px-4 py-3 font-mono text-xs">{row.part}</td>
                  <td className="px-4 py-3">{row.title}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.chapter}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.lab}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
