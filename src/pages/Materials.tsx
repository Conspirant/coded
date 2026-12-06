import { SEO } from "@/components/SEO"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FileText, Download, BookOpen, GraduationCap, AlertCircle, ExternalLink } from "lucide-react";

const Materials = () => {
    const cutoffs = [
        { year: "2026", rounds: ["Round 1", "Round 2", "Round 3"], mock: "Mock Round 1" },
        { year: "2025", rounds: ["Round 1", "Round 2", "Round 3"], mock: "Mock Round 1" },
        { year: "2024", rounds: ["Round 1", "Round 2", "Round 3 (Extended)"], mock: "Mock Round 1" },
        { year: "2023", rounds: ["Round 1", "Round 2", "Round 3 (Extended)"], mock: null },
    ];

    const resources = [
        {
            title: "Previous Year Cutoffs",
            description: "Official cutoff ranks for Engineering, Medical, and other courses.",
            icon: <FileText className="h-6 w-6 text-blue-500" />,
            items: cutoffs.map((data) => ({
                label: `KCET ${data.year} Cutoffs`,
                links: [
                    data.mock && { name: "Mock", url: `/cutoffs/kcet-${data.year}-mock-round1-cutoffs.pdf` },
                    ...data.rounds.map((round, i) => ({
                        name: round,
                        url: `/cutoffs/kcet-${data.year}-round${round.includes("Extended") ? "3(extended)" : i + 1}-cutoffs.pdf`
                    }))
                ].filter(Boolean)
            }))
        },
        {
            title: "Study Material & Guides",
            description: "Handpicked notes, publications, and reference resources.",
            icon: <BookOpen className="h-6 w-6 text-green-500" />,
            items: [
                {
                    label: "Jeevith Publications Physics Material",
                    links: [
                        { name: "View Online", url: "https://drive.google.com/file/d/1yC5G9DP1RTbmFCELan1O-5TwCh2S0dbN/view?usp=sharing" },
                        { name: "Download", url: "https://drive.google.com/uc?export=download&id=1yC5G9DP1RTbmFCELan1O-5TwCh2S0dbN" }
                    ]
                },
                {
                    label: "Jeevith Publications Chemistry Material",
                    links: [
                        { name: "View Online", url: "https://drive.google.com/file/d/1oa8nNBaRuYSTykM5q2K7zEcj5OpdIdgS/view?usp=sharing" },
                        { name: "Download", url: "https://drive.google.com/uc?export=download&id=1oa8nNBaRuYSTykM5q2K7zEcj5OpdIdgS" }
                    ]
                },
                {
                    label: "All 2nd PUC Guides & Notes",
                    links: [{ name: "Open 2nd PUC Guides", url: "/puc/guides" }]
                }
            ]
        }
    ];

    return (
        <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      <SEO
        title="KCET 2026 Study Materials – PYQs, Notes & Resources"
        description="Free KCET 2026 study materials including previous year papers (PYQs), chapter-wise notes, important formulas & preparation resources for Physics, Chemistry & Maths."
        url="https://kcetcoded.dev/materials"
        keywords="KCET study materials, KCET previous year papers, KCET PYQ, KCET notes, KCET preparation resources, KCET 2026 syllabus"
      />
            <div className="cobalt-panel cobalt-heading flex flex-col gap-2">
                <h1 className="text-3xl font-bold tracking-tight">Materials & Resources</h1>
                <p className="text-muted-foreground">
                    Everything you need for your KCET preparation in one place.
                </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {resources.map((section, idx) => (
                    <Card key={idx} className="flex flex-col h-full hover:shadow-lg transition-shadow duration-200">
                        <CardHeader>
                            <div className="flex items-center gap-3 mb-2">
                                <div className="p-2 bg-secondary/50 rounded-lg">
                                    {section.icon}
                                </div>
                                <CardTitle className="text-xl">{section.title}</CardTitle>
                            </div>
                            <CardDescription>{section.description}</CardDescription>
                        </CardHeader>
                        <CardContent className="flex-1 space-y-4">
                            {section.items.map((item, itemIdx) => (
                                <div key={itemIdx} className="p-4 rounded-lg bg-secondary/20 border border-secondary/40 space-y-3">
                                    <div className="font-medium text-sm flex items-center gap-2">
                                        {item.label}
                                        {item.label.includes("2026") && <Badge variant="secondary" className="text-[10px] h-5">New</Badge>}
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {item.links.map((link: any, linkIdx: number) => (
                                            <Button
                                                key={linkIdx}
                                                variant="outline"
                                                size="sm"
                                                className="h-8 text-xs gap-1.5"
                                                asChild
                                            >
                                                <a href={link.url} target="_blank" rel="noopener noreferrer">
                                                    {link.url.startsWith("http") ? <ExternalLink className="h-3 w-3" /> : <Download className="h-3 w-3" />}
                                                    {link.name}
                                                </a>
                                            </Button>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-500 mt-0.5" />
                <div className="text-sm text-yellow-800 dark:text-yellow-200">
                    <p className="font-semibold mb-1">Disclaimer</p>
                    <p>These documents are sourced from the official KEA website for educational purposes. Always verify with the official website for the latest updates.</p>
                </div>
            </div>
        </div>
    );
};

export default Materials;
