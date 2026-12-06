import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { ArrowRight, ArrowUpRight, ExternalLink, Heart, Search } from "lucide-react"
import { SEO } from "@/components/SEO"
import { Logo } from "@/components/ui/Logo"
import AdUnit from "@/components/AdUnit"
import "./Homepage.css"

const directory = [
    { name: "Admissions", tools: [
        ["TesselBot AI Counselor", "/ai-counselor"],
        ["College Predictor", "/college-predictor"],
        ["Rank Predictor", "/rank-predictor"],
        ["Cutoff Explorer", "/cutoff-explorer"],
        ["College Cutoffs", "/college-cutoffs"],
        ["Cutoff Trends", "/cutoff-trends"],
        ["Mock Allotment Simulator", "/mock-simulator"],
    ] },
    { name: "Counselling", tools: [
        ["Round 3 Cutoff Predictor", "/round-predictor"],
        ["Round Tracker", "/round-tracker"],
        ["Fee Structure Calculator", "/fee-calculator"],
        ["College Directory", "/colleges"],
        ["Mock Document Verification", "/document-verification"],
        ["Official CET News", "/cet-news"],
    ] },
    { name: "Practice", tools: [
        ["Daily Practice Challenge", "/daily-challenge"],
        ["Cutoff Clash", "/cutoff-clash"],
        ["Study Materials & Notes", "/materials"],
    ] },
    { name: "Campus life", tools: [
        ["Squad Finder", "/squad-finder"],
        ["Metro Mapper", "/metro-mapper"],
        ["Hidden Gems", "/hidden-gems"],
        ["BMTC Transit Mapper", "/bmtc-mapper"],
    ] },
]

interface ArchiveSummary {
    totals: { records: number }
    years: Record<string, number>
}

const Homepage = () => {
    const navigate = useNavigate()
    const [query, setQuery] = useState("")
    const [summary, setSummary] = useState<ArchiveSummary | null>(null)
    useEffect(() => {
        const controller = new AbortController()
        fetch("/data/cutoffs-summary.json", { signal: controller.signal })
            .then(response => response.ok ? response.json() : null)
            .then(data => { if (data?.years && data?.totals) setSummary(data) })
            .catch(() => {})
        return () => controller.abort()
    }, [])
    const years = Object.entries(summary?.years ?? {}).sort(([a], [b]) => a.localeCompare(b))
    const largest = Math.max(1, ...years.map(([, count]) => count))
    const groups = directory.map(group => ({
        ...group,
        tools: group.tools.filter(([name]) => (name + " " + group.name).toLowerCase().includes(query.trim().toLowerCase()))
    })).filter(group => group.tools.length)
    return (
        <div className="admissions-home bg-background text-foreground">
            <SEO title="KCET Coded | Karnataka admissions workspace" description="Explore KEA cutoffs, estimate your rank and plan your college options." url="https://kcetcoded.dev" />
            <header className="atlas-nav atlas-width">
                <Link to="/" aria-label="KCET Coded home"><Logo iconSize={30} /></Link>
                <nav aria-label="Main navigation"><Link to="/neet">NEET</Link><Link className="atlas-button" to="/dashboard">Dashboard <ArrowRight size={15}/></Link></nav>
            </header>
            <main className="atlas-width">
                <section className="atlas-cover">
                    <div>
                        <p className="atlas-label">KCET counselling</p>
                        <h1>Which colleges fit your rank?</h1>
                        <form className="rank-entry" onSubmit={event => {
                            event.preventDefault()
                            const rank = new FormData(event.currentTarget).get("rank")
                            navigate(`/college-predictor?rank=${Number(rank)}`)
                        }}>
                            <label htmlFor="starting-rank">Your KCET rank</label>
                            <div>
                                <input id="starting-rank" name="rank" type="number" inputMode="numeric"
                                    min="1" max="300000" step="1" required placeholder="e.g. 12500" />
                                <button className="atlas-button" type="submit">Find colleges <ArrowRight size={16}/></button>
                            </div>
                        </form>
                        <p className="rank-alternative">Waiting for results? <Link to="/rank-predictor">Estimate your rank <ArrowUpRight size={14}/></Link></p>
                    </div>
                    <div className="archive-panel cobalt-panel">
                        <p className="atlas-label">KEA cutoff archive</p>
                        <h2>{summary ? summary.totals.records.toLocaleString("en-IN") : "Cutoff archive"}</h2>
                        <p>Closing-rank records by year</p>
                        <div className="archive-bars">{years.map(([year, count]) => <div key={year}><span>{year}</span><i aria-hidden="true" style={{width: (count / largest * 100) + "%"}}/><strong>{count.toLocaleString("en-IN")}</strong></div>)}</div>
                        <Link to="/cutoff-explorer">Explore the archive <ArrowUpRight size={17}/></Link>
                    </div>
                </section>
                <section aria-labelledby="directory-heading" className="atlas-directory">
                    <div className="directory-head"><h2 id="directory-heading">Tool directory</h2><label><Search size={16}/><input type="search" aria-label="Search tools" placeholder="Find a tool" value={query} onChange={event => setQuery(event.target.value)}/></label></div>
                    {groups.map(group => <div className="directory-group" key={group.name}><h3>{group.name}</h3><div>{group.tools.map(([name, url]) => <Link key={url} to={url}>{name}<ArrowUpRight size={15}/></Link>)}</div></div>)}
                    {!groups.length && <p role="status">No matching tools. <button onClick={() => setQuery("")}>Show all tools</button></p>}
                </section>
                <AdUnit />
            </main>
            <footer className="pt-14 pb-8 border-t border-border bg-card/40">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 mb-10">
                        {/* Col 1: Brand & Info */}
                        <div className="space-y-3">
                            <div className="flex items-center gap-2">
                                <Logo mode="default" iconSize={26} textSize="text-base sm:text-lg font-bold text-foreground" />
                            </div>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                Free, independent counseling analytics and admission modeling tools built to simplify Karnataka CET seat selection for every aspirant.
                            </p>
                            <div className="pt-1">
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-muted-foreground">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    Archive: 2023–2026 Multi-Year KEA
                                </span>
                            </div>
                        </div>

                        {/* Col 2: Tools */}
                        <div className="space-y-3">
                            <h4 className="font-semibold text-xs text-foreground uppercase tracking-wider font-mono">Admission Tools</h4>
                            <ul className="space-y-2 text-xs text-muted-foreground">
                                <li><Link to="/college-predictor" className="hover:text-foreground transition-colors">College Predictor</Link></li>
                                <li><Link to="/cutoff-explorer" className="hover:text-foreground transition-colors">Cutoff Explorer</Link></li>
                                <li><Link to="/rank-predictor" className="hover:text-foreground transition-colors">Rank & Score Predictor</Link></li>
                                <li><Link to="/mock-simulator" className="hover:text-foreground transition-colors">Mock Allotment Simulator</Link></li>
                                <li><Link to="/round-tracker" className="hover:text-foreground transition-colors">Round Tracker</Link></li>
                                <li><Link to="/fee-calculator" className="hover:text-foreground transition-colors">Fee Structure Calculator</Link></li>
                                <li><Link to="/cutoff-trends" className="hover:text-foreground transition-colors">Multi-Year Cutoff Trends</Link></li>
                            </ul>
                        </div>

                        {/* Col 3: Community & Resources */}
                        <div className="space-y-3">
                            <h4 className="font-semibold text-xs text-foreground uppercase tracking-wider font-mono">Community & Resources</h4>
                            <ul className="space-y-2 text-xs text-muted-foreground">
                                <li><a href="https://www.reddit.com/r/KCETCoded/" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors inline-flex items-center gap-1">r/KCETCoded Subreddit <ExternalLink className="h-3 w-3 text-muted-foreground" /></a></li>
                                <li><a href="https://discord.gg/QZcjtJKjYJ" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors inline-flex items-center gap-1">Discord Student Server <ExternalLink className="h-3 w-3 text-muted-foreground" /></a></li>
                                <li><a href="https://www.reddit.com/r/kcet/" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors inline-flex items-center gap-1">r/kcet Community <ExternalLink className="h-3 w-3 text-muted-foreground" /></a></li>
                                <li><Link to="/colleges" className="hover:text-foreground transition-colors">College Directory (269+)</Link></li>
                                <li><Link to="/documents" className="hover:text-foreground transition-colors">Counseling Documents Checklist</Link></li>
                                <li><Link to="/document-verification" className="hover:text-foreground transition-colors">Mock Document Verification</Link></li>
                                <li><Link to="/cet-news" className="hover:text-foreground transition-colors">Official CET News Feed</Link></li>
                            </ul>
                        </div>

                        {/* Col 4: Creator & Project */}
                        <div className="space-y-3">
                            <h4 className="font-semibold text-xs text-foreground uppercase tracking-wider font-mono">Project & Creator</h4>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                Developed independently to provide high-speed, transparent counseling tools to all students free of charge.
                            </p>
                            <div className="pt-1 space-y-2">
                                <a
                                    href="https://www.reddit.com/user/Elegant_Compote9073/"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-xs font-semibold text-foreground hover:underline inline-flex items-center gap-1.5"
                                >
                                    Contact u/Elegant_Compote9073 <ArrowRight className="h-3 w-3" />
                                </a>
                                <div>
                                    <Link to="/supporters" className="text-xs text-muted-foreground hover:text-foreground transition-colors block">
                                        Supporters Wall
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="h-px bg-border/80 mb-6" />

                    <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-muted-foreground">
                        <p>
                            © {new Date().getFullYear()} KCET Coded. All cutoff data sourced from official KEA archives.
                        </p>
                        <div className="flex flex-wrap items-center gap-4">
                            <Link to="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link>
                            <Link to="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link>
                            <Link to="/payment-policy" className="hover:text-foreground transition-colors">Payment Policy</Link>
                            <Link to="/donate" className="hover:text-pink-500 transition-colors flex items-center gap-1 font-medium text-foreground">
                                <Heart className="h-3.5 w-3.5 text-pink-500" /> Support the Project
                            </Link>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    )
}

export default Homepage
