import { Route, ConnectionRisk } from '@/lib/types'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import {
  Train,
  Clock,
  MapPin,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'

interface RouteCardProps {
  route: Route
  type: 'direct' | 'indirect'
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hours === 0) return `${mins}m`
  if (mins === 0) return `${hours}h`
  return `${hours}h ${mins}m`
}

function getRiskBadgeStyles(risk: ConnectionRisk) {
  switch (risk) {
    case 'safe':
      return 'bg-safe text-safe-foreground'
    case 'medium':
      return 'bg-medium text-medium-foreground'
    case 'risky':
      return 'bg-risky text-risky-foreground'
    default:
      return 'bg-muted text-muted-foreground'
  }
}

function getRiskIcon(risk: ConnectionRisk) {
  switch (risk) {
    case 'safe':
      return <CheckCircle2 className="h-3.5 w-3.5" />
    case 'medium':
      return <AlertCircle className="h-3.5 w-3.5" />
    case 'risky':
      return <AlertTriangle className="h-3.5 w-3.5" />
    default:
      return null
  }
}

function getRiskLabel(risk: ConnectionRisk): string {
  switch (risk) {
    case 'safe':
      return 'Safe'
    case 'medium':
      return 'Medium'
    case 'risky':
      return 'Risky'
    default:
      return 'Unknown'
  }
}

export function RouteCard({ route, type }: RouteCardProps) {
  const isDirect = type === 'direct'

  return (
    <Card className="p-5 hover:shadow-md transition-shadow">
      <div className="flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Train className="h-4 w-4 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground">
                  {isDirect ? 'Direct Route' : 'Connecting Route'}
                </span>
                {!isDirect && route.connection && (
                  <Badge
                    className={cn(
                      'gap-1',
                      getRiskBadgeStyles(route.connection.risk_level)
                    )}
                  >
                    {getRiskIcon(route.connection.risk_level)}
                    {getRiskLabel(route.connection.risk_level)}
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                {route.journey_summary}
              </p>
            </div>
          </div>

          <div className="text-right flex-shrink-0">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span className="font-medium text-foreground">
                {formatDuration(route.total_duration_minutes)}
              </span>
            </div>
            {route.total_distance_km && (
              <p className="text-sm text-muted-foreground mt-0.5">
                {route.total_distance_km} km
              </p>
            )}
          </div>
        </div>

        {/* Journey segments */}
        <div className="space-y-3">
          {route.segments.map((segment, index) => (
            <div key={index} className="relative">
              <div className="flex items-center gap-3 bg-muted/50 rounded-lg p-3">
                <div className="flex-shrink-0 w-16 text-center">
                  <span className="font-mono text-sm font-semibold text-primary">
                    {segment.train.train_number}
                  </span>
                </div>

                <div className="flex-1 flex items-center gap-2 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                    <span className="text-sm font-medium truncate">
                      {segment.boarding_station.code}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {segment.boarding_time}
                    </span>
                  </div>

                  <ArrowRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />

                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                    <span className="text-sm font-medium truncate">
                      {segment.alighting_station.code}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {segment.alighting_time}
                    </span>
                  </div>
                </div>

                <div className="flex-shrink-0 text-right">
                  <span className="text-sm text-muted-foreground">
                    {formatDuration(segment.duration_minutes)}
                  </span>
                </div>
              </div>

              {/* Connection info between segments */}
              {index < route.segments.length - 1 && route.connection && (
                <div className="ml-8 my-2 pl-4 border-l-2 border-dashed border-border">
                  <div
                    className={cn(
                      'inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium',
                      getRiskBadgeStyles(route.connection.risk_level)
                    )}
                  >
                    {getRiskIcon(route.connection.risk_level)}
                    <span>
                      Change at {route.connection.junction.name} ({route.connection.junction.code})
                    </span>
                    <span className="opacity-75">
                      {formatDuration(route.connection.buffer_minutes)} wait
                    </span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </Card>
  )
}
