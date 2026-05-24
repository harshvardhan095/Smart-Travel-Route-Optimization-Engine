import { SearchForm } from '@/components/search-form'
import { Train, Shield, Clock, Route } from 'lucide-react'

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary rounded-lg">
              <Train className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground">RailConnect</span>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-4 py-8 md:py-12">
        <div className="max-w-3xl mx-auto">
          {/* Hero Text */}
          <div className="text-center mb-8">
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4 text-balance">
              Find Alternative Train Routes Across India
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto text-pretty">
              When direct train tickets are unavailable, discover smart connecting routes 
              with safe interchange timings. We analyze buffer times to help you travel with confidence.
            </p>
          </div>

          {/* Search Form */}
          <SearchForm />

          {/* Features */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex flex-col items-center text-center p-4">
              <div className="p-3 bg-safe/10 rounded-full mb-3">
                <Shield className="h-6 w-6 text-safe" />
              </div>
              <h3 className="font-semibold text-foreground mb-1">Connection Safety</h3>
              <p className="text-sm text-muted-foreground">
                Each route is classified as Safe, Medium, or Risky based on connection timing
              </p>
            </div>

            <div className="flex flex-col items-center text-center p-4">
              <div className="p-3 bg-primary/10 rounded-full mb-3">
                <Route className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold text-foreground mb-1">Smart Routing</h3>
              <p className="text-sm text-muted-foreground">
                Intelligent algorithm finds optimal one-interchange routes through major junctions
              </p>
            </div>

            <div className="flex flex-col items-center text-center p-4">
              <div className="p-3 bg-medium/10 rounded-full mb-3">
                <Clock className="h-6 w-6 text-medium" />
              </div>
              <h3 className="font-semibold text-foreground mb-1">Buffer Analysis</h3>
              <p className="text-sm text-muted-foreground">
                Conservative thresholds ensure adequate time for platform changes
              </p>
            </div>
          </div>

          {/* Info Box */}
          <div className="mt-8 p-4 bg-secondary/50 rounded-lg">
            <h4 className="font-semibold text-foreground mb-2">Connection Risk Levels</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="flex items-start gap-2">
                <span className="inline-block w-3 h-3 rounded-full bg-safe mt-1 flex-shrink-0"></span>
                <div>
                  <span className="font-medium text-foreground">Safe (120+ min)</span>
                  <p className="text-muted-foreground">Comfortable buffer for any delays</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="inline-block w-3 h-3 rounded-full bg-medium mt-1 flex-shrink-0"></span>
                <div>
                  <span className="font-medium text-foreground">Medium (90-119 min)</span>
                  <p className="text-muted-foreground">Reasonable buffer, stay alert</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="inline-block w-3 h-3 rounded-full bg-risky mt-1 flex-shrink-0"></span>
                <div>
                  <span className="font-medium text-foreground">Risky (60-89 min)</span>
                  <p className="text-muted-foreground">Tight connection, plan ahead</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border mt-12">
        <div className="container mx-auto px-4 py-6">
          <p className="text-center text-sm text-muted-foreground">
            RailConnect helps you find alternative train routes. Always verify schedules with official sources before booking.
          </p>
        </div>
      </footer>
    </div>
  )
}
