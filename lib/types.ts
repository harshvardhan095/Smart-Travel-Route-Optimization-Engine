// Core types for Indian Railways Route Finder

export interface Station {
  id: string
  code: string
  name: string
  city: string | null
  state: string | null
  zone: string | null
  latitude: number | null
  longitude: number | null
  is_junction: boolean
}

export interface Train {
  id: string
  train_number: string
  train_name: string
  train_type: string | null
  source_station_code: string | null
  destination_station_code: string | null
  runs_on: string
}

export interface TrainSchedule {
  id: string
  train_id: string
  station_code: string
  sequence_number: number
  arrival_time: string | null
  departure_time: string | null
  day_offset: number
  halt_minutes: number
  distance_from_source: number | null
}

export interface TrainScheduleWithDetails extends TrainSchedule {
  train: Train
  station: Station
}

// Route finding types
export type ConnectionRisk = 'safe' | 'medium' | 'risky' | 'too_risky'

export interface RouteSegment {
  train: Train
  boarding_station: Station
  boarding_time: string
  boarding_day_offset: number
  alighting_station: Station
  alighting_time: string
  alighting_day_offset: number
  duration_minutes: number
  distance_km: number | null
}

export interface ConnectionInfo {
  junction: Station
  buffer_minutes: number
  risk_level: ConnectionRisk
  arrival_time: string
  departure_time: string
}

export interface Route {
  id: string
  segments: RouteSegment[]
  connection: ConnectionInfo | null
  total_duration_minutes: number
  total_distance_km: number | null
  overall_risk: ConnectionRisk
  journey_summary: string
}

export interface RouteSearchParams {
  origin: string
  destination: string
  date: string
}

export interface RouteSearchResult {
  origin: Station
  destination: Station
  travel_date: string
  direct_routes: Route[]
  indirect_routes: Route[]
  search_time_ms: number
}

// Risk thresholds (conservative)
export const RISK_THRESHOLDS = {
  SAFE_MIN: 120,      // >= 120 minutes is safe
  MEDIUM_MIN: 90,     // 90-119 minutes is medium risk
  RISKY_MIN: 60,      // 60-89 minutes is risky
  TOO_RISKY_MAX: 59,  // < 60 minutes is too risky (not shown)
} as const

export function calculateRiskLevel(bufferMinutes: number): ConnectionRisk {
  if (bufferMinutes >= RISK_THRESHOLDS.SAFE_MIN) return 'safe'
  if (bufferMinutes >= RISK_THRESHOLDS.MEDIUM_MIN) return 'medium'
  if (bufferMinutes >= RISK_THRESHOLDS.RISKY_MIN) return 'risky'
  return 'too_risky'
}

export function getRiskLabel(risk: ConnectionRisk): string {
  switch (risk) {
    case 'safe': return 'Safe Connection'
    case 'medium': return 'Medium Risk'
    case 'risky': return 'Risky Connection'
    case 'too_risky': return 'Not Recommended'
  }
}

export function getRiskColor(risk: ConnectionRisk): string {
  switch (risk) {
    case 'safe': return 'text-green-600'
    case 'medium': return 'text-amber-600'
    case 'risky': return 'text-red-600'
    case 'too_risky': return 'text-red-800'
  }
}
