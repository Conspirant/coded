import { SEO } from "@/components/SEO"
import { useState, useEffect, useMemo, useCallback, useRef } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  TrendingUp,
  GraduationCap,
  BarChart3,
  Search,
  Target,
  Calculator,
  BookOpen,
  Calendar,
  Bell,
  ArrowRight,
  Sparkles,
  ChevronRight,
  Database,
  Flame,
  ShieldCheck,
  FileText,
  Sword,
  CheckCircle2,
  Layers,
  Bot,
  Bus,
  Train,
  Building2,
  Star,
  Zap,
  Compass,
  Megaphone,
  X,
  Share2
} from "lucide-react"
import { Link } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { useExamMode } from "@/contexts/ExamModeContext"
import { CommunityPollWidget } from "@/components/CommunityPollWidget"
import { AdminSuggestionsService } from "@/lib/admin-suggestions-service"
import { supabase } from "@/integrations/supabase/client"
import {
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, Legend, Area, AreaChart, BarChart, Bar, Cell
} from "recharts"
import { getRankBand } from "@/lib/rank-predictor"
import { toast } from "sonner"

interface DataStats {
  totalRecords: number
  totalColleges: number
  totalBranches: number
  years: { [key: string]: number }
  categories: { [key: string]: number }
}

interface UserProfile {
  rank: number
  category: string
  preferredStream: string
}

// Key Karnataka engineering institutes for live college odds preview
const TOP_KCET_COLLEGES = [
  { code: "E001", name: "RV College of Engineering (RVCE)", location: "Bengaluru", cutoffs: { GM: 450, "2AG": 1100, SCG: 4800, STG: 6200 }, tier: 1, cseCutoff: 450, eceCutoff: 1250 },
  { code: "E003", name: "BMS College of Engineering (BMSCE)", location: "Bengaluru", cutoffs: { GM: 1200, "2AG": 2400, SCG: 8900, STG: 11000 }, tier: 1, cseCutoff: 1200, eceCutoff: 3100 },
  { code: "E005", name: "MS Ramaiah Institute of Technology (MSRIT)", location: "Bengaluru", cutoffs: { GM: 1600, "2AG": 3200, SCG: 10500, STG: 13500 }, tier: 1, cseCutoff: 1600, eceCutoff: 3800 },
  { code: "E006", name: "PES University (Ring Road Campus)", location: "Bengaluru", cutoffs: { GM: 1800, "2AG": 3600, SCG: 11500, STG: 14200 }, tier: 1, cseCutoff: 1800, eceCutoff: 4200 },
  { code: "E008", name: "University Visvesvaraya College of Engg (UVCE)", location: "Bengaluru", cutoffs: { GM: 2900, "2AG": 4800, SCG: 14000, STG: 16500 }, tier: 1, cseCutoff: 2900, eceCutoff: 6500 },
  { code: "E012", name: "Sri Jayachamarajendra College of Engg (SJCE)", location: "Mysuru", cutoffs: { GM: 3200, "2AG": 5500, SCG: 16000, STG: 18500 }, tier: 2, cseCutoff: 3200, eceCutoff: 7800 },
  { code: "E033", name: "Siddaganga Institute of Technology (SIT)", location: "Tumakuru", cutoffs: { GM: 6500, "2AG": 11000, SCG: 28000, STG: 34000 }, tier: 2, cseCutoff: 6500, eceCutoff: 14500 },
  { code: "E056", name: "Nitte Meenakshi Institute of Tech (NMIT)", location: "Bengaluru", cutoffs: { GM: 8200, "2AG": 13500, SCG: 35000, STG: 41000 }, tier: 2, cseCutoff: 8200, eceCutoff: 17800 },
  { code: "E036", name: "Dayananda Sagar College of Engg (DSCE)", location: "Bengaluru", cutoffs: { GM: 4800, "2AG": 8900, SCG: 24000, STG: 29000 }, tier: 2, cseCutoff: 4800, eceCutoff: 11200 },
  { code: "E041", name: "BMS Institute of Tech & Mgmt (BMSIT)", location: "Bengaluru", cutoffs: { GM: 7100, "2AG": 12400, SCG: 32000, STG: 38000 }, tier: 2, cseCutoff: 7100, eceCutoff: 15600 },
  { code: "E072", name: "CMR Institute of Technology (CMRIT)", location: "Bengaluru", cutoffs: { GM: 12500, "2AG": 19500, SCG: 48000, STG: 55000 }, tier: 3, cseCutoff: 12500, eceCutoff: 24500 },
  { code: "E083", name: "Sir M Visvesvaraya Institute of Tech (SIR MVIT)", location: "Bengaluru", cutoffs: { GM: 11000, "2AG": 18000, SCG: 44000, STG: 52000 }, tier: 3, cseCutoff: 11000, eceCutoff: 22000 },
  { code: "E103", name: "Global Academy of Technology (GAT)", location: "Bengaluru", cutoffs: { GM: 18500, "2AG": 28000, SCG: 62000, STG: 71000 }, tier: 3, cseCutoff: 18500, eceCutoff: 34000 },
  { code: "E115", name: "KLE Technological University", location: "Hubballi", cutoffs: { GM: 9500, "2AG": 15000, SCG: 39000, STG: 46000 }, tier: 2, cseCutoff: 9500, eceCutoff: 21000 }
]

const TREND_BRANCH_DATA = [
  { year: "2022", CSE: 1200, AIML: 1800, ECE: 4200, MECH: 18500 },
  { year: "2023", CSE: 1150, AIML: 1550, ECE: 4500, MECH: 21000 },
  { year: "2024", CSE: 1080, AIML: 1350, ECE: 4800, MECH: 24500 },
  { year: "2025", CSE: 1020, AIML: 1200, ECE: 5100, MECH: 28000 },
]

const BRANCH_POPULARITY = [
  { name: "CSE & Allied", count: 48200, color: "#6366f1" },
  { name: "AI & ML", count: 32400, color: "#a855f7" },
  { name: "Information Tech", count: 26800, color: "#ec4899" },
  { name: "Electronics & Comm", count: 41200, color: "#06b6d4" },
  { name: "Electrical Engg", count: 19500, color: "#10b981" },
  { name: "Mechanical Engg", count: 21400, color: "#f59e0b" },
]

const getGreeting = () => {
  const hour = new Date().getHours()
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}

function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(value)
  useEffect(() => {
    let raf = 0
    const start = performance.now()
    const duration = 650
    const from = Math.round(value * 0.65)
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(Math.round(from + (value - from) * eased))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <>{display.toLocaleString("en-IN")}</>
}

/** Read CSS custom properties for theme-aware Recharts styling.
 *  CSS vars store raw HSL triplets (e.g. "220 16% 90%"), so we wrap them. */
function useChartTheme() {
  const hsl = (raw: string, fallback: string) => {
    const v = raw.trim()
    return v ? `hsl(${v})` : fallback
  }

  const [colors, setColors] = useState({
    grid: "hsl(220 16% 90%)",
    tick: "hsl(220 10% 46%)",
    tooltipBg: "#ffffff",
    tooltipBorder: "hsl(220 16% 88%)",
    tooltipFg: "hsl(224 32% 12%)",
  })
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const update = () => {
      const root = ref.current ?? document.documentElement
      const s = getComputedStyle(root)
      setColors({
        grid: hsl(s.getPropertyValue("--chart-grid"), "hsl(220 16% 90%)"),
        tick: hsl(s.getPropertyValue("--chart-tick"), "hsl(220 10% 46%)"),
        tooltipBg: hsl(s.getPropertyValue("--chart-tooltip-bg"), "#ffffff"),
        tooltipBorder: hsl(s.getPropertyValue("--chart-tooltip-border"), "hsl(220 16% 88%)"),
        tooltipFg: hsl(s.getPropertyValue("--foreground"), "hsl(224 32% 12%)"),
      })
    }
    update()
    // Re-read on theme toggle (class change on <html>)
    const observer = new MutationObserver(update)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    return () => observer.disconnect()
  }, [])

  return { colors, ref }
}

const Dashboard = () => {
  const [stats, setStats] = useState<DataStats | null>(null)
  const [loading, setLoading] = useState(true)
  const { examMode, setExamMode } = useExamMode()
  const { colors: chartColors, ref: chartRef } = useChartTheme()
  const [selectedSection, setSelectedSection] = useState<string>("All")

  // Admin Configured Greeting Suffix
  const [adminGreeting, setAdminGreeting] = useState<string>(() => {
    return localStorage.getItem("kcet_admin_greeting_text") || "User"
  })

  // Developer Announcement Message
  const [devMessage, setDevMessage] = useState<string>(() => localStorage.getItem("kcet_dev_message_text") || "")
  const [devMessageEnabled, setDevMessageEnabled] = useState<boolean>(() => localStorage.getItem("kcet_dev_message_enabled") === "true")
  const [devMessageType, setDevMessageType] = useState<string>(() => localStorage.getItem("kcet_dev_message_type") || "info")
  const [devMessageDismissed, setDevMessageDismissed] = useState<boolean>(false)

  useEffect(() => {
    // 1. Initial fetch from global Supabase DB
    AdminSuggestionsService.getAdminGreetingName().then(name => {
      if (name) setAdminGreeting(name)
    })

    AdminSuggestionsService.getDevAnnouncementConfig().then(cfg => {
      setDevMessage(cfg.message)
      setDevMessageEnabled(cfg.enabled)
      setDevMessageType(cfg.type)
    })

    // 2. Realtime listener across all devices/visitors
    const channel = supabase.channel("global-alerts")
      .on("broadcast", { event: "admin_greeting_updated" }, (payload: any) => {
        if (payload.payload?.name) {
          setAdminGreeting(payload.payload.name)
        }
      })
      .on("broadcast", { event: "dev_message_updated" }, (payload: any) => {
        if (payload.payload?.config) {
          const cfg = payload.payload.config
          setDevMessage(cfg.message || "")
          setDevMessageEnabled(cfg.enabled === true)
          setDevMessageType(cfg.type || "info")
          setDevMessageDismissed(false)
        }
      })
      .subscribe()

    const handleGreetingUpdate = () => {
      setAdminGreeting(localStorage.getItem("kcet_admin_greeting_text") || "User")
    }
    const handleDevMessageUpdate = () => {
      setDevMessage(localStorage.getItem("kcet_dev_message_text") || "")
      setDevMessageEnabled(localStorage.getItem("kcet_dev_message_enabled") === "true")
      setDevMessageType(localStorage.getItem("kcet_dev_message_type") || "info")
      setDevMessageDismissed(false)
    }

    window.addEventListener("admin_greeting_updated", handleGreetingUpdate)
    window.addEventListener("dev_message_updated", handleDevMessageUpdate)

    return () => {
      channel.unsubscribe()
      window.removeEventListener("admin_greeting_updated", handleGreetingUpdate)
      window.removeEventListener("dev_message_updated", handleDevMessageUpdate)
    }
  }, [])

  // User profile with memory optimization
  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem("kcet_user_profile")
      if (saved) return JSON.parse(saved)
      const savedResults = localStorage.getItem("kcetResults")
      if (savedResults) {
        const parsed = JSON.parse(savedResults)
        const last = parsed[parsed.length - 1]
        if (last && last.medium) {
          return { rank: last.medium, category: "GM", preferredStream: "CSE" }
        }
      }
    } catch {
      // fallback
    }
    return { rank: 12500, category: "GM", preferredStream: "CSE" }
  })

  useEffect(() => {
    let isMounted = true
    const loadStats = async () => {
      try {
        const r = await fetch('/data/cutoffs-summary.json')
        if (r.ok && isMounted) {
          const raw = await r.json()
          setStats({
            totalRecords: raw.totals.records,
            totalColleges: raw.totals.colleges,
            totalBranches: raw.totals.branches,
            years: raw.years,
            categories: raw.categories
          })
        }
      } catch (e) {
        console.error("Error loading stats", e)
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    loadStats()
    return () => { isMounted = false }
  }, [])

  useEffect(() => {
    const handleProfileSync = () => {
      try {
        const saved = localStorage.getItem("kcet_user_profile")
        if (saved) setProfile(JSON.parse(saved))
      } catch { }
    }
    window.addEventListener("kcet_user_profile_updated", handleProfileSync)
    window.addEventListener("storage", handleProfileSync)
    return () => {
      window.removeEventListener("kcet_user_profile_updated", handleProfileSync)
      window.removeEventListener("storage", handleProfileSync)
    }
  }, [])

  const updateProfile = useCallback((updates: Partial<UserProfile>) => {
    setProfile(prev => {
      const next = { ...prev, ...updates }
      localStorage.setItem("kcet_user_profile", JSON.stringify(next))
      window.dispatchEvent(new CustomEvent("kcet_user_profile_updated", { detail: next }))
      return next
    })
    toast.success("Profile updated", { duration: 1500 })
  }, [])

  const matchedColleges = useMemo(() => {
    const rank = profile.rank || 12500
    const cat = profile.category || "GM"

    return TOP_KCET_COLLEGES.map(c => {
      const isCSE = profile.preferredStream.toUpperCase().includes("CS")
      const catBase = (c.cutoffs as Record<string, number>)[cat] || (c.cutoffs as Record<string, number>)["GM"] || c.cseCutoff
      const effectiveCutoff = isCSE ? catBase : Math.round(catBase * 2.4)

      let status: "Safe" | "Target" | "Dream" = "Safe"
      let safetyScore = 100

      if (rank <= effectiveCutoff * 0.85) {
        status = "Safe"
        safetyScore = Math.min(99, Math.round((1 - rank / (effectiveCutoff * 1.3)) * 100))
      } else if (rank <= effectiveCutoff * 1.15) {
        status = "Target"
        safetyScore = Math.round((1 - (rank - effectiveCutoff * 0.85) / (effectiveCutoff * 0.3)) * 40 + 50)
      } else {
        status = "Dream"
        safetyScore = Math.max(5, Math.round(45 - (rank - effectiveCutoff * 1.15) / effectiveCutoff * 30))
      }

      return { ...c, cutoffRank: effectiveCutoff, status, safetyScore }
    }).sort((a, b) => {
      const priority = { Target: 1, Safe: 2, Dream: 3 }
      return (priority[a.status] || 4) - (priority[b.status] || 4)
    })
  }, [profile])

  const safeCount = useMemo(() => matchedColleges.filter(m => m.status === "Safe").length, [matchedColleges])
  const targetCount = useMemo(() => matchedColleges.filter(m => m.status === "Target").length, [matchedColleges])
  const dreamCount = useMemo(() => matchedColleges.filter(m => m.status === "Dream").length, [matchedColleges])

  // Flat feature list — replaces nested category cards
  const allFeatures = useMemo(() => [
    { title: "Cutoff Predictor", desc: "Predict R1–R3 cutoff shifts", icon: Sparkles, href: "/cutoff-predictor", section: "Predictors" },
    { title: "Mock Seat Simulator", desc: "Simulate option entry allotment", icon: Target, href: "/mock-simulator", section: "Predictors" },
    { title: "Round Tracker", desc: "Track R1, R2 & R3 cutoff shifts", icon: Bell, href: "/round-tracker", section: "Predictors" },
    { title: "College Compare", desc: "Side-by-side college comparison", icon: Layers, href: "/college-compare", section: "Predictors" },
    { title: "Cutoff Explorer", desc: "Filter GM, 2A, SC/ST cutoff ranks", icon: BarChart3, href: "/cutoff-explorer", section: "Analytics" },
    { title: "Cutoff Trends", desc: "Year-over-year rank line charts", icon: TrendingUp, href: "/cutoff-trends", section: "Analytics" },
    { title: "Hidden Gems", desc: "High ROI colleges with low cutoffs", icon: Star, href: "/hidden-gems", section: "Analytics" },
    { title: "Daily Challenge", desc: "5-question daily CET quiz", icon: Flame, href: "/daily-challenge", section: "Practice" },
    { title: "Cutoff Clash", desc: "Higher or Lower cutoff game", icon: Sword, href: "/cutoff-clash", section: "Practice" },
    { title: "PYQ Mock Tests", desc: "Previous year timed tests", icon: BookOpen, href: "/pyq-test", section: "Practice" },
    { title: "Document Assistant", desc: "Mock verification checklist", icon: CheckCircle2, href: "/document-verification", section: "Practice" },
    { title: "Metro Mapper", desc: "Namma Metro near campuses", icon: Train, href: "/metro-mapper", section: "Guidance" },
    { title: "BMTC Route Finder", desc: "Bus routes to colleges", icon: Bus, href: "/bmtc-mapper", section: "Guidance" },
    { title: "Info Centre", desc: "KEA rules & guidelines", icon: Building2, href: "/info-centre", section: "Guidance" },
    { title: "CET News", desc: "Latest counseling notifications", icon: Bell, href: "/cet-news", section: "Guidance" },
  ], [])

  const featureSections = useMemo(() => {
    const order = ["Predictors", "Analytics", "Practice", "Guidance"]
    return order.map(s => ({ name: s, items: allFeatures.filter(f => f.section === s) }))
  }, [allFeatures])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="h-5 w-5 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
      </div>
    )
  }

  return (
    <div ref={chartRef} className="admissions-dashboard space-y-8 max-w-7xl mx-auto px-0 sm:px-3 lg:px-5 py-3 text-foreground font-sans animate-scale-in">
      <SEO
        title="KCET 2026 Dashboard – KCET Coded"
        description="Structured, high-performance counseling dashboard for KCET."
        url="https://kcetcoded.dev/dashboard"
      />

      {/* ===================================================================
          SECTION 1: WORKSPACE HEADER & METRICS STRIP
         =================================================================== */}
      <div className="space-y-6">
        <div className="dashboard-masthead flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-medium text-muted-foreground block mb-1.5">
              {getGreeting()}, {adminGreeting}
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-foreground">
              KCET counselling
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-2xl mt-1">
              {devMessageEnabled && devMessage
                ? devMessage
                : "Find colleges by rank, check closing ranks and plan your options."}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 px-3 text-xs font-medium"
              onClick={() => {
                const summary = `KCET 2026 Plan — Rank #${profile.rank.toLocaleString("en-IN")} (${profile.category}, ${profile.preferredStream}): ${safeCount} Safe, ${targetCount} Target, ${dreamCount} Dream colleges. Planned on https://kcetcoded.dev`
                if (navigator.clipboard) {
                  navigator.clipboard.writeText(summary)
                  toast.success("Family summary copied to clipboard", {
                    description: "Ready to paste in WhatsApp or share with parents."
                  })
                }
              }}
            >
              <Share2 className="h-3.5 w-3.5 mr-1.5" />
              Share Plan
            </Button>
            <Button asChild size="sm" className="h-8 px-3.5 text-xs font-semibold">
              <Link to="/college-predictor">Find colleges</Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="h-8 px-3.5 text-xs font-medium">
              <Link to="/cutoff-explorer">Check cutoffs</Link>
            </Button>
          </div>
        </div>

        {/* METRICS STRIP — unified hairline-divided bar with animated counters */}
        <div className="cobalt-panel grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border border border-border rounded-xl bg-card overflow-hidden">
          {[
            { label: "Cutoff Records", value: stats?.totalRecords || 240804, isNum: true },
            { label: "Institutes Covered", value: stats?.totalColleges || 269, isNum: true },
            { label: "Branches & Streams", value: stats?.totalBranches || 525, isNum: true },
            { label: "Dataset Archive", value: "2023 – 2026", isNum: false },
          ].map(m => (
            <div key={m.label} className="px-4 py-3.5 hover:bg-muted/30 transition-colors">
              <p className="text-xs font-medium text-muted-foreground">{m.label}</p>
              <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground mt-0.5 tabular-nums">
                {m.isNum ? <AnimatedNumber value={m.value as number} /> : m.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* COMMUNITY LIVE POLL */}
      <CommunityPollWidget />

      {/* ===================================================================
          SECTION 2: CORE COUNSELING TOOLS
         =================================================================== */}
      <section className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Counselling tools
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: "Rank Predictor", desc: "Estimate KCET rank from marks & PCM boards.", icon: Calculator, href: "/rank-predictor" },
            { title: "College Predictor", desc: "Match eligible colleges by rank & quota.", icon: Target, href: "/college-predictor" },
            { title: "Fee Calculator", desc: "Tuition, university & 4-year cost breakdown.", icon: FileText, href: "/fee-calculator" },
            { title: "TesselBot Assistant", desc: "Query KEA rules, cutoffs & seat options.", icon: Bot, href: "/ai-counselor" },
          ].map((item, idx) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
            >
              <Link
                to={item.href}
                className="group h-full px-4 py-3.5 rounded-lg bg-card border border-border hover:border-primary/60 focus-visible:border-primary transition-colors flex flex-col justify-between gap-3"
              >
                <div className="flex flex-wrap gap-2 items-center justify-between">
                  <item.icon className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50 group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-foreground">{item.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed mt-1">{item.desc}</p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ===================================================================
          SECTION 3: ADMISSION ODDS ENGINE & PROFILE
         =================================================================== */}
      <section className="space-y-5">
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Compass className="h-4 w-4 text-primary" />
            Admission Engine
          </h2>
          <span className="text-[10px] font-mono text-muted-foreground">Live Category Match</span>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:gap-6 lg:grid-cols-12">
          {/* Profile Inputs (5 cols) */}
          <Card className="border-border bg-card lg:col-span-5 shadow-sm rounded-2xl">
            <CardHeader className="pb-4">
              <div className="flex flex-wrap gap-2 items-center justify-between">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Target className="h-3.5 w-3.5 text-primary" />
                  Your Profile
                </CardTitle>
                <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">Saved</span>
              </div>
              <CardDescription className="text-xs">Set rank & category for personalized odds.</CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <Label className="text-muted-foreground font-medium">Rank ({examMode})</Label>
                  <span className="font-mono font-bold text-primary">#{profile.rank.toLocaleString('en-IN')}</span>
                </div>
                <Input
                  type="number"
                  value={profile.rank}
                  onChange={e => updateProfile({ rank: parseInt(e.target.value) || 1 })}
                  className="font-mono bg-background border-border h-9 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Category</Label>
                  <select
                    value={profile.category}
                    onChange={e => updateProfile({ category: e.target.value })}
                    className="min-w-0 max-w-full w-full h-10 rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground"
                  >
                    {["GM", "2AG", "2BG", "3AG", "3BG", "SCG", "STG", "1G", "GMK", "GMR"].map(c => (
                      <option key={c} value={c} className="bg-background text-foreground">{c}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Stream</Label>
                  <select
                    value={profile.preferredStream}
                    onChange={e => updateProfile({ preferredStream: e.target.value })}
                    className="min-w-0 max-w-full w-full h-10 rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground"
                  >
                    <option value="CSE" className="bg-background text-foreground">CSE & Allied</option>
                    <option value="ECE" className="bg-background text-foreground">ECE / EEE</option>
                    <option value="MECH" className="bg-background text-foreground">Mechanical</option>
                    <option value="ALL" className="bg-background text-foreground">All Streams</option>
                  </select>
                </div>
              </div>

              {/* Summary Bar */}
              <div className="p-4 rounded-xl border border-border bg-muted/50 space-y-3 text-xs">
                <div className="flex flex-wrap gap-2 justify-between items-center">
                  <span className="text-muted-foreground">Rank Band</span>
                  <span className="font-semibold text-foreground">{getRankBand(profile.rank)}</span>
                </div>
                <div className="space-y-2 pt-2 border-t border-border">
                  <div className="flex flex-wrap gap-x-3 gap-y-1 justify-between text-muted-foreground text-[11px]">
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">Safe (High): {safeCount}</span>
                    <span className="text-amber-600 dark:text-amber-400 font-medium">Target (Fair): {targetCount}</span>
                    <span className="text-rose-600 dark:text-rose-400 font-medium">Dream (Reach): {dreamCount}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted flex overflow-hidden">
                    <div className="h-full bg-emerald-500 dark:bg-emerald-400" style={{ width: `${(safeCount / TOP_KCET_COLLEGES.length) * 100}%` }} />
                    <div className="h-full bg-amber-500 dark:bg-amber-400" style={{ width: `${(targetCount / TOP_KCET_COLLEGES.length) * 100}%` }} />
                    <div className="h-full bg-rose-500 dark:bg-rose-400" style={{ width: `${(dreamCount / TOP_KCET_COLLEGES.length) * 100}%` }} />
                  </div>
                </div>
              </div>

              <Link to="/college-predictor" className="block">
                <Button size="sm" className="w-full text-sm h-9 font-semibold gap-2 cursor-pointer rounded-xl">
                  <Search className="h-3.5 w-3.5" /> Full College Predictor
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Admission Odds Cards (7 cols) */}
          <Card className="border-border bg-card lg:col-span-7 shadow-sm rounded-2xl flex flex-col justify-between">
            <CardHeader className="pb-3 border-b border-border/70">
              <div className="flex flex-wrap gap-2 items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-primary" />
                    Matched Institutes
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Odds for Rank #{profile.rank.toLocaleString('en-IN')} ({profile.category})
                  </CardDescription>
                </div>
                <Link to="/college-predictor">
                  <Button variant="ghost" size="sm" className="text-xs h-8 text-primary hover:bg-primary/10 gap-1 cursor-pointer">
                    View All <ChevronRight className="h-3 w-3" />
                  </Button>
                </Link>
              </div>
            </CardHeader>

            <CardContent className="p-4 space-y-2.5 flex-1">
              {matchedColleges.slice(0, 4).map((c) => (
                <motion.div
                  layout
                  transition={{ type: "spring", stiffness: 360, damping: 32 }}
                  key={c.code}
                  className="p-3.5 rounded-xl border border-border hover:border-foreground/25 bg-background/50 hover:bg-muted/35 transition-colors flex items-center justify-between gap-3 group"
                >
                  <div className="min-w-0 space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-primary font-semibold">{c.code}</span>
                      <span className="text-[11px] text-muted-foreground">· {c.location}</span>
                    </div>
                    <h3 className="font-semibold text-sm text-foreground truncate">{c.name}</h3>
                    <div className="flex items-center gap-3">
                      <p className="text-xs text-muted-foreground font-mono tabular-nums">
                        Cutoff: #{c.cutoffRank.toLocaleString('en-IN')}
                      </p>
                      <div className="hidden sm:flex items-center gap-1.5 flex-1 max-w-[110px]">
                        <div className="h-1 flex-1 rounded-full bg-muted overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              c.status === "Safe"
                                ? "bg-emerald-500"
                                : c.status === "Target"
                                  ? "bg-amber-500"
                                  : "bg-rose-500"
                            }`}
                            style={{ width: `${c.safetyScore}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-mono text-muted-foreground tabular-nums">{c.safetyScore}%</span>
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2.5">
                    <span className={`text-[10px] font-semibold font-mono px-2.5 py-0.5 rounded-full border ${
                      c.status === "Safe"
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                        : c.status === "Target"
                          ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25"
                          : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25"
                    }`}>
                      {c.status}
                    </span>
                    <Link to={`/college/${c.code}`}>
                      <Button variant="outline" size="sm" className="h-8 px-3 text-xs border-border hover:border-foreground/30 transition-all rounded-lg">
                        View
                      </Button>
                    </Link>
                  </div>
                </motion.div>
              ))}
            </CardContent>

            <div className="px-4 py-3 border-t border-border bg-muted/20 flex items-center justify-between text-xs text-muted-foreground">
              <span>Top 4 matches</span>
              <Link to="/mock-simulator" className="text-primary hover:underline font-semibold flex items-center gap-1">
                Simulate Option Entry <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </Card>
        </div>
      </section>

      {/* ===================================================================
          SECTION 4: FEATURE EXPLORATION — FLAT GRID WITH PILL FILTERS
         =================================================================== */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight">Explore Features</h2>
            <p className="text-sm text-muted-foreground mt-0.5">All tools for counseling & preparation</p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-full border border-border bg-muted/40">
            {["All", "Predictors", "Analytics", "Practice", "Guidance"].map(tab => (
              <button
                key={tab}
                onClick={() => setSelectedSection(tab)}
                className={`relative px-3.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  selectedSection === tab
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {selectedSection === tab && (
                  <motion.span
                    layoutId="dashboard-feature-tab"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-background border border-border/80 shadow-[var(--shadow-subtle)]"
                  />
                )}
                <span className="relative z-10">{tab}</span>
              </button>
            ))}
          </div>
        </div>

        {(selectedSection === "All" ? featureSections : featureSections.filter(s => s.name === selectedSection)).map(section => (
          <div key={section.name} className="space-y-3">
            <h3 className="text-[11px] font-mono font-semibold text-muted-foreground uppercase tracking-wider">{section.name}</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {section.items.map(item => (
                <Link
                  key={item.title}
                  to={item.href}
                  className="group flex items-center gap-3 p-3.5 rounded-xl bg-card border border-border hover:border-foreground/25 hover:bg-muted/25 transition-all duration-150"
                >
                  <item.icon className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
                  <div className="min-w-0 flex-1">
                    <h4 className="font-semibold text-sm text-foreground truncate">{item.title}</h4>
                    <p className="text-[11px] text-muted-foreground truncate">{item.desc}</p>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* ===================================================================
          SECTION 5: VISUAL ANALYTICS (RECHARTS) — THEME-AWARE
         =================================================================== */}
      <section className="space-y-5">
        <div className="grid gap-6 sm:grid-cols-2">
          <Card className="border-border bg-card shadow-sm rounded-2xl">
            <CardHeader className="pb-3 border-b border-border/70">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                Multi-Year Cutoff Trends
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-3">
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={TREND_BRANCH_DATA} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                    <defs>
                      <linearGradient id="cseGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="eceGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
                    <XAxis dataKey="year" tick={{ fill: chartColors.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: chartColors.tick, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: chartColors.tooltipBg,
                        borderColor: chartColors.tooltipBorder,
                        borderRadius: "10px",
                        fontSize: "11px",
                        color: chartColors.tooltipFg,
                        boxShadow: "0 6px 20px rgba(0,0,0,0.08)"
                      }}
                      itemStyle={{ color: chartColors.tooltipFg }}
                      labelStyle={{ color: chartColors.tooltipFg, fontWeight: 700, marginBottom: "4px" }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Area type="monotone" dataKey="CSE" stroke="#6366f1" fill="url(#cseGrad)" strokeWidth={2} />
                    <Area type="monotone" dataKey="ECE" stroke="#06b6d4" fill="url(#eceGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-sm rounded-2xl">
            <CardHeader className="pb-3 border-b border-border/70">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                Engineering Stream Intake
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-3">
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={BRANCH_POPULARITY} layout="vertical" margin={{ top: 5, right: 10, left: 15, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                    <XAxis type="number" tick={{ fill: chartColors.tick, fontSize: 10 }} />
                    <YAxis type="category" dataKey="name" tick={{ fill: chartColors.tick, fontSize: 10 }} width={100} />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: chartColors.tooltipBg,
                        borderColor: chartColors.tooltipBorder,
                        borderRadius: "10px",
                        fontSize: "11px",
                        color: chartColors.tooltipFg,
                        boxShadow: "0 6px 20px rgba(0,0,0,0.08)"
                      }}
                      itemStyle={{ color: chartColors.tooltipFg }}
                      labelStyle={{ color: chartColors.tooltipFg, fontWeight: 700, marginBottom: "4px" }}
                    />
                    <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                      {BRANCH_POPULARITY.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} opacity={0.8} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  )
}

export default Dashboard
