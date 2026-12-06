import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Loader2,
  RefreshCcw,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getCachedAiExplanation, saveCachedAiExplanation } from "@/lib/puc-ai-cache";

interface UltimateMcq {
  id: string;
  source: string;
  subject: string;
  topic: string;
  difficulty: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export default function UltimateMcqTest() {
  const [bank, setBank] = useState<UltimateMcq[]>([]);
  const [loadingBank, setLoadingBank] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filters
  const [subject, setSubject] = useState("All");
  const [source, setSource] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [count, setCount] = useState("25");

  // Session state
  const [view, setView] = useState<"setup" | "quiz" | "summary">("setup");
  const [questions, setQuestions] = useState<UltimateMcq[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [elapsedSec, setElapsedSec] = useState(0);

  // AI Explain state (Supabase-cached)
  const [aiExplanations, setAiExplanations] = useState<Record<string, string>>({});
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);
  const [aiError, setAiError] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    setLoadingBank(true);
    fetch("/data/ultimate-mcq-bank.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: UltimateMcq[]) => {
        if (!active) return;
        setBank(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : "Failed to load MCQ bank");
      })
      .finally(() => {
        if (active) setLoadingBank(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (view !== "quiz") return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [view]);

  const subjects = useMemo(
    () => ["All", ...Array.from(new Set(bank.map((q) => q.subject))).sort()],
    [bank]
  );
  const sources = useMemo(
    () => ["All", ...Array.from(new Set(bank.map((q) => q.source))).sort()],
    [bank]
  );
  const difficulties = useMemo(
    () => ["All", ...Array.from(new Set(bank.map((q) => q.difficulty))).sort()],
    [bank]
  );

  const filteredPool = useMemo(() => {
    return bank.filter((q) => {
      if (subject !== "All" && q.subject !== subject) return false;
      if (source !== "All" && q.source !== source) return false;
      if (difficulty !== "All" && q.difficulty !== difficulty) return false;
      return true;
    });
  }, [bank, subject, source, difficulty]);

  const startTest = () => {
    const limit = Math.min(Number(count) || 25, filteredPool.length);
    const shuffled = [...filteredPool].sort(() => Math.random() - 0.5).slice(0, limit);
    setQuestions(shuffled);
    setCurrentIndex(0);
    setAnswers({});
    setChecked({});
    setElapsedSec(0);
    setView("quiz");
  };

  const handleExplainWithAI = async (q: UltimateMcq) => {
    if (aiExplanations[q.id] || aiLoadingId === q.id) return;
    setAiLoadingId(q.id);
    setAiError((prev) => {
      const next = { ...prev };
      delete next[q.id];
      return next;
    });

    try {
      const cached = await getCachedAiExplanation(q.id);
      if (cached) {
        setAiExplanations((prev) => ({ ...prev, [q.id]: cached }));
        return;
      }

      const officialAns = `${String.fromCharCode(65 + q.correctIndex)}) ${q.options[q.correctIndex] || ""}`;
      const optionsBlock = q.options
        .map((o, i) => `${String.fromCharCode(65 + i)}) ${o}`)
        .join("\n");

      const messages = [
        {
          role: "system",
          content: `You are an expert ${q.subject} teacher for KCET/JEE/NEET. Give a clear, concise, step-by-step explanation for why the official answer is correct. Use plain text and standard LaTeX ($...$ / $$...$$) only.`,
        },
        {
          role: "user",
          content: `Topic: ${q.topic}\nQuestion: ${q.question}\nOptions:\n${optionsBlock}\nOfficial Answer: ${officialAns}`,
        },
      ];

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 25000);
      const res = await fetch("/api/nvidia-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages }),
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || data?.message || `HTTP ${res.status}`);
      const content = (data?.content || "").trim();
      if (!content) throw new Error("Empty response from AI");

      setAiExplanations((prev) => ({ ...prev, [q.id]: content }));
      void saveCachedAiExplanation({
        questionId: q.id,
        subject: q.subject,
        explanation: content,
      });
    } catch (err) {
      const detail = err instanceof Error ? err.message : "Unknown error";
      setAiError((prev) => ({ ...prev, [q.id]: `AI Explain error: ${detail}` }));
    } finally {
      setAiLoadingId(null);
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  if (loadingBank) {
    return (
      <div className="container mx-auto flex min-h-[60vh] items-center justify-center px-4">
        <div className="flex items-center gap-3 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Loading Ultimate MCQ Bank...</span>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-12">
        <Card>
          <CardHeader>
            <CardTitle>Failed to load MCQ Bank</CardTitle>
            <CardDescription>{loadError}</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (view === "setup") {
    return (
      <div className="container mx-auto max-w-4xl space-y-6 px-4 py-8">
        <div className="cobalt-panel cobalt-heading space-y-2">
          <Badge variant="secondary">Hugging Face Open Datasets</Badge>
          <h1 className="text-3xl font-bold tracking-tight">Ultimate MCQ Tests</h1>
          <p className="text-muted-foreground">
            {bank.length.toLocaleString()} curated MCQs across NCERT, JEE Main, and NEET datasets with Supabase-cached AI explanations.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Configure Your Test</CardTitle>
            <CardDescription>{filteredPool.length.toLocaleString()} questions match your filters</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Subject</label>
              <Select value={subject} onValueChange={setSubject}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Dataset Source</label>
              <Select value={source} onValueChange={setSource}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {sources.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Difficulty</label>
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {difficulties.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Questions</label>
              <Select value={count} onValueChange={setCount}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["10", "25", "50", "100"].map((c) => (
                    <SelectItem key={c} value={c}>{c} Questions</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="sm:col-span-2 pt-2">
              <Button
                className="w-full"
                size="lg"
                disabled={filteredPool.length === 0}
                onClick={startTest}
              >
                Start Ultimate MCQ Test
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (view === "summary") {
    const correctCount = questions.filter((q) => answers[q.id] === q.correctIndex).length;
    const accuracy = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;

    return (
      <div className="container mx-auto max-w-3xl space-y-6 px-4 py-8">
        <Card>
          <CardHeader className="text-center">
            <Trophy className="mx-auto mb-2 h-10 w-10 text-yellow-500" />
            <CardTitle className="text-2xl">Test Complete</CardTitle>
            <CardDescription>
              Score: {correctCount} / {questions.length} ({accuracy}%) • Time: {formatTime(elapsedSec)}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center gap-3">
            <Button onClick={() => setView("setup")} variant="outline">
              <RefreshCcw className="mr-2 h-4 w-4" />
              New Test
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const picked = answers[currentQuestion.id];
  const isChecked = !!checked[currentQuestion.id];

  return (
    <div className="container mx-auto max-w-3xl space-y-5 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="outline">
            Q {currentIndex + 1} / {questions.length}
          </Badge>
          <Badge variant="secondary">{currentQuestion.subject}</Badge>
          <Badge variant="outline">{currentQuestion.source}</Badge>
        </div>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <Clock3 className="h-4 w-4" />
            {formatTime(elapsedSec)}
          </span>
          <Button size="sm" variant="destructive" onClick={() => setView("summary")}>
            Finish
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg leading-relaxed font-medium">
            {currentQuestion.question}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {currentQuestion.options.map((opt, idx) => {
            const isSelected = picked === idx;
            const isCorrect = idx === currentQuestion.correctIndex;
            let variantClass = "border-border hover:bg-accent/50";
            if (isChecked) {
              if (isCorrect) variantClass = "border-green-500 bg-green-500/10";
              else if (isSelected) variantClass = "border-red-500 bg-red-500/10";
            } else if (isSelected) {
              variantClass = "border-primary bg-primary/10";
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={isChecked}
                onClick={() => setAnswers((prev) => ({ ...prev, [currentQuestion.id]: idx }))}
                className={`flex w-full items-center justify-between rounded-lg border p-3.5 text-left text-sm transition ${variantClass}`}
              >
                <span>
                  <strong className="mr-2">{String.fromCharCode(65 + idx)}.</strong>
                  {opt}
                </span>
                {isChecked && isCorrect && <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />}
                {isChecked && isSelected && !isCorrect && <XCircle className="h-4 w-4 text-red-500 shrink-0" />}
              </button>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
            <div className="flex gap-2">
              {!isChecked && (
                <Button
                  disabled={picked === undefined}
                  onClick={() => setChecked((prev) => ({ ...prev, [currentQuestion.id]: true }))}
                >
                  Check Answer
                </Button>
              )}
              {isChecked && (
                <Button
                  variant="secondary"
                  disabled={aiLoadingId === currentQuestion.id}
                  onClick={() => handleExplainWithAI(currentQuestion)}
                >
                  {aiLoadingId === currentQuestion.id ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="mr-2 h-4 w-4" />
                  )}
                  AI Explain
                </Button>
              )}
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => i - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={currentIndex === questions.length - 1}
                onClick={() => setCurrentIndex((i) => i + 1)}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {aiError[currentQuestion.id] && (
            <p className="text-sm text-red-500">{aiError[currentQuestion.id]}</p>
          )}

          {(aiExplanations[currentQuestion.id] || (isChecked && currentQuestion.explanation)) && (
            <div className="mt-3 rounded-lg border bg-muted/40 p-4 text-sm leading-relaxed">
              <p className="mb-1 font-semibold">Explanation</p>
              <p className="whitespace-pre-wrap">
                {aiExplanations[currentQuestion.id] || currentQuestion.explanation}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
