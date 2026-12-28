import { Download, FileText, Presentation, BookMarked, GraduationCap } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { docUrl } from '@/data/content-catalog';

export interface DownloadEntry {
  file: string;
  title: string;
  format: string;
  description: string;
  icon: 'book' | 'slides' | 'text' | 'grad';
}

export const downloadCatalog: DownloadEntry[] = [
  { file: 'downloads/main-book.pdf', title: 'Main Book', format: 'PDF', description: 'The complete book, print-ready with cover, TOC, and Draft Edition running headers.', icon: 'book' },
  { file: 'downloads/main-book.docx', title: 'Main Book', format: 'DOCX', description: 'Word version of the full book — reflowable, commentable, Word-safe styling.', icon: 'book' },
  { file: 'downloads/companion-workbook.pdf', title: 'Companion Workbook', format: 'PDF', description: 'Eight labs, worksheets, debugging challenges, rubrics, and full answer keys.', icon: 'book' },
  { file: 'downloads/companion-workbook.docx', title: 'Companion Workbook', format: 'DOCX', description: 'Word version of the workbook for annotation and submission.', icon: 'book' },
  { file: 'downloads/slide-deck.pptx', title: 'Training Slide Deck', format: 'PPTX', description: 'Workshop deck with speaker notes and lab cues for every module.', icon: 'slides' },
  { file: 'downloads/slide-deck.pdf', title: 'Training Slide Deck', format: 'PDF', description: 'Print/share version of the slide deck.', icon: 'slides' },
  { file: 'downloads/trainer-guide.pdf', title: 'Trainer Guide', format: 'PDF', description: 'Timetables, facilitation cues, demo scripts, misconception remediation, troubleshooting matrix.', icon: 'grad' },
  { file: 'downloads/trainer-guide.docx', title: 'Trainer Guide', format: 'DOCX', description: 'Word version of the trainer guide.', icon: 'grad' },
  { file: 'downloads/student-guide.pdf', title: 'Student Guide', format: 'PDF', description: 'Prep checklist, pacing calendar, checkpoints with answers, glossary, action plan.', icon: 'grad' },
  { file: 'downloads/student-guide.docx', title: 'Student Guide', format: 'DOCX', description: 'Word version of the student guide.', icon: 'grad' },
];

const icons = {
  book: BookMarked,
  slides: Presentation,
  text: FileText,
  grad: GraduationCap,
} as const;

export function Downloads() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">Downloads</h1>
        <p className="text-muted-foreground">
          Every artifact of the course, produced from the same sources as the portal. Code is MIT
          licensed; text and figures are CC BY-SA 4.0 — attribution: Sean Wong.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        {downloadCatalog.map((entry) => {
          const Icon = icons[entry.icon];
          return (
            <Card key={entry.file} className="flex h-full flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <Badge variant="secondary">{entry.format}</Badge>
                </div>
                <CardTitle className="pt-2">{entry.title}</CardTitle>
                <CardDescription>{entry.description}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto pt-0">
                <a
                  href={docUrl(entry.file)}
                  download
                  className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download {entry.format}
                </a>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <p className="text-sm text-muted-foreground">
        Looking for the online versions? The{' '}
        <a href={docUrl('main-book.md')} className="font-medium text-primary underline">
          raw Markdown sources
        </a>{' '}
        are served alongside the rendered reader — including{' '}
        <a href={docUrl('companion-workbook.md')} className="font-medium text-primary underline">
          workbook
        </a>{' '}
        and{' '}
        <a href={docUrl('student-guide.md')} className="font-medium text-primary underline">
          student guide
        </a>
        .
      </p>
    </div>
  );
}
