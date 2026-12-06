import { useState } from "react"
import { SEO } from "@/components/SEO"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Gamepad2 } from "lucide-react"
import { DinoGameModal } from "@/components/DinoGameModal"

const NotFound = () => {
  const [dinoModalOpen, setDinoModalOpen] = useState(false)

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-background">
      <SEO
        title="Page Not Found"
        description="The page you're looking for doesn't exist. Head back to KCET Coded to explore rank predictor, cutoff explorer, college predictor and more."
        url="https://kcetcoded.dev/404"
      />
      {/* Dino Game Modal */}
      <DinoGameModal open={dinoModalOpen} onClose={() => setDinoModalOpen(false)} />
      <main className="cobalt-panel cobalt-heading w-full max-w-xl px-6 py-12">
        <p className="text-sm text-muted-foreground">404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Page not found</h1>
        <p className="mt-3 text-muted-foreground">Check the address or return to the homepage to find your tool.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button asChild><Link to="/">Go home</Link></Button>
          <Button variant="outline" onClick={() => window.history.back()}><ArrowLeft />Go back</Button>
          <Button variant="ghost" onClick={() => setDinoModalOpen(true)}><Gamepad2 />Play Dino</Button>
        </div>
      </main>
    </div>
  )
}

export default NotFound
