import { Route, ConnectionRisk } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Train, Clock, MapPin } from 'lucide-react'

interface JourneyTimelineProps {
  route: Route
}

function formatTime(time: string): string {
  return time.slice(0, 5)
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hours === 0) return `${mins}m`
  if (mins === 0) return `${hours}h`
  return `${hours}h ${mins}m`
}

function getRiskColor(risk: ConnectionRisk): string {
  switch (risk) {
    case 'safe': return 'bg-safe'
    case 'medium': return 'bg-medium'
    case 'risky': return 'bg-risky'
    default: return 'bg-muted'
  }
}

export function JourneyTimeline({ route }: JourneyTimelineProps) {
  return (
    <div className="relative">
      {route.segments.map((segment, index) => (
        <div key={index} className="relative">
          {/* Segment */}
          <div className="flex gap-4">
            {/* Timeline line */}
            <div className="flex flex-col items-center">
              {/* Start dot */}
              <div className="w-3 h-3 rounded-full bg-primary border-2 border-background ring-2 ring-primary/20" />
              {/* Line */}
              <div className="w-0.5 flex-1 bg-primary/30 min-h-[60px]" />
              {/* End dot */}
              <div className={cn(
                "w-3 h-3 rounded-full border-2 border-background ring-2",
                index === route.segments.length - 1 
                  ? "bg-primary ring-primary/20" 
                  : route.connection 
                    ? cn(getRiskColor(route.connection.risk_level), "ring-current/20")
                    : "bg-primary ring-primary/20"
              )} />
            </div>

            {/* Content */}
            <div className="flex-1 pb-4">
              {/* Train info */}
              <div className="flex items-center gap-2 mb-3">
                <div className="flex items-center gap-1.5 px-2 py-1 bg-primary/10 rounded text-sm font-medium text-primary">
                  <Train className="h-3.5 w-3.5" />
                  {segment.train.train_number}
                </div>
                <span className="text-sm text-muted-foreground">
                  {segment.train.train_name}
                </span>
              </div>

              {/* Boarding */}
              <div className="flex items-start gap-3 mb-4">
                <div className="flex items-center gap-1.5 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{segment.boarding_station.name}</span>
                  <span className="text-muted-foreground">({segment.boarding_station.code})</span>
                </div>
                <div className="ml-auto flex items-center gap-1.5 text-sm font-mono">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                  {formatTime(segment.boarding_time)}
                  {segment.boarding_day_offset > 0 && (
                    <span className="text-xs text-muted-foreground">+{segment.boarding_day_offset}d</span>
                  )}
                </div>
              </div>

              {/* Duration */}
              <div className="ml-5 mb-4 text-xs text-muted-foreground flex items-center gap-1">
                <span className="inline-block w-8 h-px bg-border"></span>
                {formatDuration(segment.duration_minutes)}
                {segment.distance_km && ` · ${segment.distance_km} km`}
                <span className="inline-block w-8 h-px bg-border"></span>
              </div>

              {/* Alighting */}
              <div className="flex items-start gap-3">
                <div className="flex items-center gap-1.5 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{segment.alighting_station.name}</span>
                  <span className="text-muted-foreground">({segment.alighting_station.code})</span>
                </div>
                <div className="ml-auto flex items-center gap-1.5 text-sm font-mono">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                  {formatTime(segment.alighting_time)}
                  {segment.alighting_day_offset > 0 && (
                    <span className="text-xs text-muted-foreground">+{segment.alighting_day_offset}d</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Connection */}
          {index < route.segments.length - 1 && route.connection && (
            <div className="flex gap-4 py-2">
              <div className="flex flex-col items-center">
                <div className={cn(
                  "w-0.5 h-full min-h-[40px]",
                  getRiskColor(route.connection.risk_level),
                  "opacity-50"
                )} style={{ borderStyle: 'dashed' }} />
              </div>
              <div className="flex-1">
                <div className={cn(
                  "inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm",
                  route.connection.risk_level === 'safe' && "bg-safe/10 text-safe",
                  route.connection.risk_level === 'medium' && "bg-medium/10 text-medium",
                  route.connection.risk_level === 'risky' && "bg-risky/10 text-risky"
                )}>
                  <span className="font-medium">
                    Change trains at {route.connection.junction.name}
                  </span>
                  <span className="opacity-75">·</span>
                  <span>{formatDuration(route.connection.buffer_minutes)} wait</span>
                </div>
              </div>
            </div>
          )}
        </div>
      ))}

      {/* Total journey info */}
      <div className="mt-4 pt-4 border-t border-border">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Total Journey</span>
          <div className="flex items-center gap-4">
            <span className="font-medium">{formatDuration(route.total_duration_minutes)}</span>
            {route.total_distance_km && (
              <span className="text-muted-foreground">{route.total_distance_km} km</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
