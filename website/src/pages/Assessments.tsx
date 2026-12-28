import { useMemo, useState } from 'react';
import { Award, Download, FileJson, FileSpreadsheet, RotateCcw, Upload } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { quizBank } from '@/data/quiz-bank';
import { selectQuizItems, scoreQuiz, type QuizScore } from '@/lib/quiz';
import { useRigor } from '@/context/RigorContext';
import { useMastery } from '@/context/MasteryContext';
import { cn } from '@/lib/utils';

const parts = ['00', '01', '02', '03', '04', '05', '06'] as const;

function QuizPanel() {
  const { level } = useRigor();
  const { recordAttempt } = useMastery();
  const [selectedPart, setSelectedPart] = useState<string>('all');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<QuizScore | null>(null);

  const items = useMemo(() => {
    const pool = selectedPart === 'all' ? quizBank : quizBank.filter((item) => item.part === selectedPart);
    return selectQuizItems(pool, level);
  }, [selectedPart, level]);

  const submit = () => {
    const scored = scoreQuiz(items, answers);
    setResult(scored);
    recordAttempt({
      quizId: selectedPart === 'all' ? 'full-bank' : `part-${selectedPart}`,
      part: selectedPart,
      score: scored.score,
      total: scored.total,
      rigor: level,
    });
  };

  const reset = () => {
    setAnswers({});
    setResult(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm text-muted-foreground" htmlFor="part-select">
          Scope:
        </label>
        <select
          id="part-select"
          value={selectedPart}
          onChange={(event) => {
            setSelectedPart(event.target.value);
            reset();
          }}
          className="h-9 rounded-md border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="all">All parts</option>
          {parts.map((part) => (
            <option key={part} value={part}>
              Part {part}
            </option>
          ))}
        </select>
        <Badge variant="secondary">
          {items.length} question{items.length === 1 ? '' : 's'} · rigor: {level}
        </Badge>
        <span className="text-xs text-muted-foreground">
          Switch rigor in the header — Deep-Dive adds the harder items.
        </span>
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
          No questions for this scope at the current rigor level. Try Deep-Dive mode for the full
          bank.
        </p>
      ) : (
        <ol className="space-y-5">
          {items.map((item, index) => {
            const chosen = answers[item.id];
            const row = result?.rows.find((r) => r.item.id === item.id);
            return (
              <li key={item.id}>
                <Card>
                  <CardContent className="space-y-3 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-medium">
                        {index + 1}. {item.prompt}
                      </p>
                      {item.rigor === 'deep' && <Badge variant="outline">deep-dive</Badge>}
                    </div>
                    <div className="grid gap-2 md:grid-cols-2">
                      {item.options.map((option, optionIndex) => {
                        const isChosen = chosen === optionIndex;
                        const isAnswer = optionIndex === item.answerIndex;
                        return (
                          <label
                            key={optionIndex}
                            className={cn(
                              'flex cursor-pointer items-start gap-2 rounded-md border p-3 text-sm transition-colors',
                              result
                                ? isAnswer
                                  ? 'border-emerald-500 bg-emerald-500/10'
                                  : isChosen
                                    ? 'border-destructive bg-destructive/10'
                                    : 'opacity-70'
                                : isChosen
                                  ? 'border-primary bg-primary/5'
                                  : 'hover:bg-accent',
                            )}
                          >
                            <input
                              type="radio"
                              name={item.id}
                              checked={isChosen}
                              disabled={Boolean(result)}
                              onChange={() => setAnswers((current) => ({ ...current, [item.id]: optionIndex }))}
                              className="mt-0.5"
                            />
                            <span>{option}</span>
                          </label>
                        );
                      })}
                    </div>
                    {result && row && (
                      <p
                        className={cn(
                          'rounded-md border p-3 text-sm',
                          row.correct
                            ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400'
                            : 'border-destructive/40 bg-destructive/5 text-destructive',
                        )}
                      >
                        {row.correct ? 'Correct. ' : 'Not quite. '}
                        {item.explanation}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ol>
      )}

      {items.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          {!result ? (
            <Button onClick={submit} disabled={Object.keys(answers).length < items.length}>
              Submit answers ({Object.keys(answers).length}/{items.length})
            </Button>
          ) : (
            <>
              <span className="flex items-center gap-2 font-semibold">
                <Award className="h-5 w-5 text-amber-500" aria-hidden="true" />
                Score: {result.score}/{result.total}
                {result.score === result.total && ' — perfect!'}
              </span>
              <Button variant="outline" onClick={reset}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" /> Try again
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function TrackerPanel() {
  const { state, reset, exportJson, exportCsv, importJson } = useMastery();
  const [importMessage, setImportMessage] = useState<string | null>(null);

  const download = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const onImport = async (fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    const text = await file.text();
    const outcome = importJson(text);
    setImportMessage(outcome.message);
  };

  const bestScore = state.attempts.reduce((best, attempt) => {
    const ratio = attempt.total > 0 ? attempt.score / attempt.total : 0;
    return Math.max(best, ratio);
  }, 0);

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: 'Documents visited', value: Object.keys(state.visited).length },
          { label: 'Labs completed', value: Object.keys(state.labs).length },
          { label: 'Quiz attempts', value: state.attempts.length },
          { label: 'Best quiz score', value: `${Math.round(bestScore * 100)}%` },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => download(exportJson(), 'mastery-tracker.json', 'application/json')}>
          <FileJson className="h-4 w-4" aria-hidden="true" /> Export JSON
        </Button>
        <Button variant="outline" size="sm" onClick={() => download(exportCsv(), 'mastery-tracker.csv', 'text/csv')}>
          <FileSpreadsheet className="h-4 w-4" aria-hidden="true" /> Export CSV
        </Button>
        <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-accent">
          <Upload className="h-4 w-4" aria-hidden="true" />
          Import JSON
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => void onImport(event.target.files)}
          />
        </label>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => {
            if (window.confirm('Reset the entire mastery tracker? This cannot be undone.')) {
              reset();
              setImportMessage('Tracker reset.');
            }
          }}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset
        </Button>
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Saved locally in your browser — export before switching devices.
        </span>
      </div>

      {importMessage && <p className="text-sm text-muted-foreground">{importMessage}</p>}

      {state.attempts.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
          No quiz attempts recorded yet. Take a quiz above and your history will appear here.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">Quiz</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Scope</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Score</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Rigor</th>
                <th scope="col" className="px-4 py-2.5 font-medium">When</th>
              </tr>
            </thead>
            <tbody>
              {[...state.attempts].reverse().map((attempt, i) => (
                <tr key={`${attempt.at}-${i}`} className="border-t">
                  <td className="px-4 py-2.5 font-mono text-xs">{attempt.quizId}</td>
                  <td className="px-4 py-2.5">Part {attempt.part}</td>
                  <td className="px-4 py-2.5 font-medium">
                    {attempt.score}/{attempt.total}
                  </td>
                  <td className="px-4 py-2.5">{attempt.rigor}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">
                    {new Date(attempt.at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function Assessments() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">Assessments &amp; Mastery Tracker</h1>
        <p className="text-muted-foreground">
          Every question references real AeroDesk behavior — the answers are verifiable in the
          reference app and the books. Your tracker persists locally, exports to JSON/CSV for your
          portfolio, and imports back intact.
        </p>
      </header>
      <Tabs defaultValue="quiz">
        <TabsList>
          <TabsTrigger value="quiz">Quizzes</TabsTrigger>
          <TabsTrigger value="tracker">Mastery tracker</TabsTrigger>
        </TabsList>
        <TabsContent value="quiz">
          <QuizPanel />
        </TabsContent>
        <TabsContent value="tracker">
          <TrackerPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
