'use client'

import { useSearchParams } from 'next/navigation'
import useSWR from 'swr'
import Link from 'next/link'
import { RouteCard } from '@/components/route-card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { 
  Train, 
  ArrowLeft, 
  ArrowRight, 
  AlertCircle,
  SearchX,
  Loader2
} from 'lucide-react'
import { Route, Station } from '@/lib/types'

interface RouteSearchResponse {
  origin: Station
  destination: Station
  travel_date: string
  direct_routes: Route[]
  indirect_routes: Route[]
  total_routes: number
  cached: boolean
  search_time_ms: number
  error?: string
}

const fetcher = (url: string) => fetch(url).then((res) => res.json())

function ResultsSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="p-5 border border-border rounded-lg">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <div>
                <Skeleton className="h-5 w-32 mb-2" />
                <Skeleton className="h-4 w-48" />
              </div>
            </div>
            <Skeleton className="h-5 w-16" />
          </div>
          <Skeleton className="h-16 w-full rounded-lg" />
        </div>
      ))}
    </div>
  )
}

export default function RoutesPage() {
  const searchParams = useSearchParams()
  const origin = searchParams.get('origin')
  const destination = searchParams.get('destination')
  const date = searchParams.get('date') || new Date().toISOString().split('T')[0]

  const { data, error, isLoading } = useSWR<RouteSearchResponse>(
    origin && destination
      ? `/api/routes/search?origin=${origin}&destination=${destination}&date=${date}`
      : null,
    fetcher
  )

  if (!origin || !destination) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-xl font-semibold text-foreground mb-2">Missing Parameters</h1>
          <p className="text-muted-foreground mb-4">
            Please provide origin and destination stations.
          </p>
          <Link href="/">
            <Button>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Search
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-border bg-card sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <div className="p-2 bg-primary rounded-lg">
                <Train className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold text-foreground">RailConnect</span>
            </Link>
            <Link href="/">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                New Search
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Journey Summary */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex items-center gap-2 text-lg font-semibold text-foreground">
              <span>{data?.origin?.name || origin}</span>
              <ArrowRight className="h-5 w-5 text-muted-foreground" />
              <span>{data?.destination?.name || destination}</span>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Showing routes for {new Date(date).toLocaleDateString('en-IN', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </p>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div>
            <div className="flex items-center gap-2 mb-6">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <span className="text-muted-foreground">Searching for routes...</span>
            </div>
            <ResultsSkeleton />
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="text-center py-12">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-foreground mb-2">Search Failed</h2>
            <p className="text-muted-foreground mb-4">
              Unable to search routes. Please try again.
            </p>
            <Link href="/">
              <Button>Try Again</Button>
            </Link>
          </div>
        )}

        {/* API Error */}
        {data?.error && (
          <div className="text-center py-12">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-foreground mb-2">Error</h2>
            <p className="text-muted-foreground mb-4">{data.error}</p>
            <Link href="/">
              <Button>Back to Search</Button>
            </Link>
          </div>
        )}

        {/* Results */}
        {data && !data.error && (
          <div className="space-y-8">
            {/* Stats */}
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span>
                Found {data.total_routes} route{data.total_routes !== 1 ? 's' : ''}
              </span>
              <span className="text-border">|</span>
              <span>Search time: {data.search_time_ms}ms</span>
              {data.cached && (
                <>
                  <span className="text-border">|</span>
                  <span className="text-primary">Cached result</span>
                </>
              )}
            </div>

            {/* No Results */}
            {data.total_routes === 0 && (
              <div className="text-center py-12">
                <SearchX className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-foreground mb-2">No Routes Found</h2>
                <p className="text-muted-foreground mb-4 max-w-md mx-auto">
                  We couldn&apos;t find any direct or connecting routes between these stations.
                  This might be because there are no trains or the connection times don&apos;t meet our safety thresholds.
                </p>
                <Link href="/">
                  <Button>Try Another Search</Button>
                </Link>
              </div>
            )}

            {/* Direct Routes */}
            {data.direct_routes.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-safe"></span>
                  Direct Routes ({data.direct_routes.length})
                </h2>
                <div className="space-y-4">
                  {data.direct_routes.map((route) => (
                    <RouteCard key={route.id} route={route} type="direct" />
                  ))}
                </div>
              </section>
            )}

            {/* Indirect Routes */}
            {data.indirect_routes.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-primary"></span>
                  Connecting Routes ({data.indirect_routes.length})
                </h2>
                <p className="text-sm text-muted-foreground mb-4">
                  Routes with one interchange. Connection safety is based on buffer time between trains.
                </p>
                <div className="space-y-4">
                  {data.indirect_routes.map((route) => (
                    <RouteCard key={route.id} route={route} type="indirect" />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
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
