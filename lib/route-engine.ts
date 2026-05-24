import { createClient } from '@/lib/supabase/server'
import {
  Station,
  Train,
  TrainSchedule,
  Route,
  RouteSegment,
  ConnectionInfo,
  ConnectionRisk,
  calculateRiskLevel,
  RISK_THRESHOLDS,
} from './types'

// Utility to convert TIME string to minutes since midnight
function timeToMinutes(time: string | null): number {
  if (!time) return 0
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

// Utility to format minutes back to HH:MM
function minutesToTime(minutes: number): string {
  const normalizedMinutes = ((minutes % 1440) + 1440) % 1440
  const h = Math.floor(normalizedMinutes / 60)
  const m = normalizedMinutes % 60
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`
}

// Calculate duration between two times considering day offsets
function calculateDuration(
  startTime: string,
  startDayOffset: number,
  endTime: string,
  endDayOffset: number
): number {
  const startMinutes = timeToMinutes(startTime) + startDayOffset * 1440
  const endMinutes = timeToMinutes(endTime) + endDayOffset * 1440
  return endMinutes - startMinutes
}

interface ScheduleStop {
  schedule: TrainSchedule
  train: Train
  station: Station
}

export class RouteEngine {
  private supabase: Awaited<ReturnType<typeof createClient>>

  constructor(supabase: Awaited<ReturnType<typeof createClient>>) {
    this.supabase = supabase
  }

  // Get station by code
  async getStation(code: string): Promise<Station | null> {
    const { data } = await this.supabase
      .from('stations')
      .select('*')
      .eq('code', code.toUpperCase())
      .single()
    return data
  }

  // Search stations by name or code
  async searchStations(query: string): Promise<Station[]> {
    const { data } = await this.supabase
      .from('stations')
      .select('*')
      .or(`code.ilike.%${query}%,name.ilike.%${query}%,city.ilike.%${query}%`)
      .limit(10)
    return data || []
  }

  // Get all trains passing through a station
  async getTrainsAtStation(stationCode: string): Promise<ScheduleStop[]> {
    const upperCode = stationCode.toUpperCase()
    
    const { data: schedules } = await this.supabase
      .from('train_schedules')
      .select('*')
      .eq('station_code', upperCode)

    if (!schedules || schedules.length === 0) return []

    // Get train IDs
    const trainIds = [...new Set(schedules.map(s => s.train_id))]
    
    // Fetch trains and station separately
    const [{ data: trains }, { data: station }] = await Promise.all([
      this.supabase.from('trains').select('*').in('id', trainIds),
      this.supabase.from('stations').select('*').eq('code', upperCode).single()
    ])

    if (!trains || !station) return []

    const trainMap = new Map(trains.map(t => [t.id, t]))

    return schedules.map((schedule) => ({
      schedule: schedule as TrainSchedule,
      train: trainMap.get(schedule.train_id) as Train,
      station: station as Station,
    }))
  }

  // Get train schedule (all stops)
  async getTrainSchedule(trainId: string): Promise<ScheduleStop[]> {
    const { data: schedules } = await this.supabase
      .from('train_schedules')
      .select('*')
      .eq('train_id', trainId)
      .order('sequence_number', { ascending: true })

    if (!schedules || schedules.length === 0) return []

    // Get unique station codes
    const stationCodes = [...new Set(schedules.map(s => s.station_code))]
    
    // Fetch train and stations
    const [{ data: train }, { data: stations }] = await Promise.all([
      this.supabase.from('trains').select('*').eq('id', trainId).single(),
      this.supabase.from('stations').select('*').in('code', stationCodes)
    ])

    if (!train || !stations) return []

    const stationMap = new Map(stations.map(s => [s.code, s]))

    return schedules.map((schedule) => ({
      schedule: schedule as TrainSchedule,
      train: train as Train,
      station: stationMap.get(schedule.station_code) as Station,
    }))
  }

  // Find direct routes between two stations
  async findDirectRoutes(
    originCode: string,
    destinationCode: string
  ): Promise<Route[]> {
    // Find trains that stop at both stations
    const { data: originStops } = await this.supabase
      .from('train_schedules')
      .select('train_id, sequence_number, departure_time, day_offset, distance_from_source')
      .eq('station_code', originCode.toUpperCase())

    if (!originStops || originStops.length === 0) return []

    const trainIds = originStops.map((s) => s.train_id)

    const { data: destStops } = await this.supabase
      .from('train_schedules')
      .select('train_id, sequence_number, arrival_time, day_offset, distance_from_source')
      .eq('station_code', destinationCode.toUpperCase())
      .in('train_id', trainIds)

    if (!destStops || destStops.length === 0) return []

    const routes: Route[] = []

    for (const originStop of originStops) {
      const destStop = destStops.find(
        (d) =>
          d.train_id === originStop.train_id &&
          d.sequence_number > originStop.sequence_number
      )

      if (!destStop) continue

      // Get train and station details
      const [{ data: train }, { data: originStation }, { data: destStation }] =
        await Promise.all([
          this.supabase.from('trains').select('*').eq('id', originStop.train_id).single(),
          this.supabase.from('stations').select('*').eq('code', originCode.toUpperCase()).single(),
          this.supabase.from('stations').select('*').eq('code', destinationCode.toUpperCase()).single(),
        ])

      if (!train || !originStation || !destStation) continue

      const duration = calculateDuration(
        originStop.departure_time!,
        originStop.day_offset,
        destStop.arrival_time!,
        destStop.day_offset
      )

      const distance =
        destStop.distance_from_source && originStop.distance_from_source
          ? destStop.distance_from_source - originStop.distance_from_source
          : null

      const segment: RouteSegment = {
        train: train as Train,
        boarding_station: originStation as Station,
        boarding_time: originStop.departure_time!,
        boarding_day_offset: originStop.day_offset,
        alighting_station: destStation as Station,
        alighting_time: destStop.arrival_time!,
        alighting_day_offset: destStop.day_offset,
        duration_minutes: duration,
        distance_km: distance,
      }

      routes.push({
        id: `direct-${train.id}-${originCode}-${destinationCode}`,
        segments: [segment],
        connection: null,
        total_duration_minutes: duration,
        total_distance_km: distance,
        overall_risk: 'safe' as ConnectionRisk,
        journey_summary: `${train.train_number} ${train.train_name}`,
      })
    }

    return routes.sort((a, b) => a.total_duration_minutes - b.total_duration_minutes)
  }

  // Find indirect routes with one interchange
  async findIndirectRoutes(
    originCode: string,
    destinationCode: string
  ): Promise<Route[]> {
    // Get all junction stations
    const { data: junctions } = await this.supabase
      .from('stations')
      .select('code')
      .eq('is_junction', true)

    if (!junctions || junctions.length === 0) return []

    const routes: Route[] = []

    // Get trains from origin
    const { data: originTrainStops } = await this.supabase
      .from('train_schedules')
      .select(`
        *,
        train:trains(*)
      `)
      .eq('station_code', originCode.toUpperCase())

    if (!originTrainStops || originTrainStops.length === 0) return []

    // Get origin station details
    const { data: originStation } = await this.supabase
      .from('stations')
      .select('*')
      .eq('code', originCode.toUpperCase())
      .single()

    const { data: destStation } = await this.supabase
      .from('stations')
      .select('*')
      .eq('code', destinationCode.toUpperCase())
      .single()

    if (!originStation || !destStation) return []

    // For each train from origin, find where it stops at junctions
    for (const originStop of originTrainStops) {
      const train1 = originStop.train as Train

      // Get all stops for this train after origin
      const { data: train1Stops } = await this.supabase
        .from('train_schedules')
        .select('*')
        .eq('train_id', train1.id)
        .gt('sequence_number', originStop.sequence_number)
        .order('sequence_number', { ascending: true })

      if (!train1Stops) continue

      // Check each junction stop
      for (const junctionStop of train1Stops) {
        const junctionCode = junctionStop.station_code

        // Skip if not a junction
        if (!junctions.some((j) => j.code === junctionCode)) continue

        // Get junction station details
        const { data: junctionStation } = await this.supabase
          .from('stations')
          .select('*')
          .eq('code', junctionCode)
          .single()

        if (!junctionStation) continue

        // Find trains from junction to destination
        const { data: junctionToDestStops } = await this.supabase
          .from('train_schedules')
          .select(`
            *,
            train:trains(*)
          `)
          .eq('station_code', junctionCode)
          .neq('train_id', train1.id) // Different train

        if (!junctionToDestStops) continue

        for (const train2JunctionStop of junctionToDestStops) {
          const train2 = train2JunctionStop.train as Train

          // Check if train2 goes to destination after junction
          const { data: train2DestStop } = await this.supabase
            .from('train_schedules')
            .select('*')
            .eq('train_id', train2.id)
            .eq('station_code', destinationCode.toUpperCase())
            .gt('sequence_number', train2JunctionStop.sequence_number)
            .single()

          if (!train2DestStop) continue

          // Calculate buffer time at junction
          // This is simplified - in reality would need to consider day offsets properly
          const arrivalAtJunction = timeToMinutes(junctionStop.arrival_time)
          const departureFromJunction = timeToMinutes(train2JunctionStop.departure_time)

          let bufferMinutes = departureFromJunction - arrivalAtJunction
          
          // Handle overnight connections
          if (bufferMinutes < 0) {
            bufferMinutes += 1440 // Add 24 hours
          }

          // Skip connections that are too risky
          if (bufferMinutes < RISK_THRESHOLDS.RISKY_MIN) continue

          const riskLevel = calculateRiskLevel(bufferMinutes)

          // Calculate segment 1 (origin to junction)
          const segment1Duration = calculateDuration(
            originStop.departure_time!,
            originStop.day_offset,
            junctionStop.arrival_time!,
            junctionStop.day_offset
          )

          const segment1Distance =
            junctionStop.distance_from_source && originStop.distance_from_source
              ? junctionStop.distance_from_source - originStop.distance_from_source
              : null

          // Calculate segment 2 (junction to destination)
          const segment2Duration = calculateDuration(
            train2JunctionStop.departure_time!,
            train2JunctionStop.day_offset,
            train2DestStop.arrival_time!,
            train2DestStop.day_offset
          )

          const segment2Distance =
            train2DestStop.distance_from_source && train2JunctionStop.distance_from_source
              ? train2DestStop.distance_from_source - train2JunctionStop.distance_from_source
              : null

          const segment1: RouteSegment = {
            train: train1,
            boarding_station: originStation as Station,
            boarding_time: originStop.departure_time!,
            boarding_day_offset: originStop.day_offset,
            alighting_station: junctionStation as Station,
            alighting_time: junctionStop.arrival_time!,
            alighting_day_offset: junctionStop.day_offset,
            duration_minutes: segment1Duration,
            distance_km: segment1Distance,
          }

          const segment2: RouteSegment = {
            train: train2,
            boarding_station: junctionStation as Station,
            boarding_time: train2JunctionStop.departure_time!,
            boarding_day_offset: train2JunctionStop.day_offset,
            alighting_station: destStation as Station,
            alighting_time: train2DestStop.arrival_time!,
            alighting_day_offset: train2DestStop.day_offset,
            duration_minutes: segment2Duration,
            distance_km: segment2Distance,
          }

          const connection: ConnectionInfo = {
            junction: junctionStation as Station,
            buffer_minutes: bufferMinutes,
            risk_level: riskLevel,
            arrival_time: junctionStop.arrival_time!,
            departure_time: train2JunctionStop.departure_time!,
          }

          const totalDuration = segment1Duration + bufferMinutes + segment2Duration
          const totalDistance =
            segment1Distance !== null && segment2Distance !== null
              ? segment1Distance + segment2Distance
              : null

          routes.push({
            id: `indirect-${train1.id}-${junctionCode}-${train2.id}`,
            segments: [segment1, segment2],
            connection,
            total_duration_minutes: totalDuration,
            total_distance_km: totalDistance,
            overall_risk: riskLevel,
            journey_summary: `${train1.train_number} ${train1.train_name} → ${junctionStation.name} → ${train2.train_number} ${train2.train_name}`,
          })
        }
      }
    }

    // Sort by risk level first, then by duration
    const riskOrder: Record<ConnectionRisk, number> = {
      safe: 0,
      medium: 1,
      risky: 2,
      too_risky: 3,
    }

    return routes.sort((a, b) => {
      const riskDiff = riskOrder[a.overall_risk] - riskOrder[b.overall_risk]
      if (riskDiff !== 0) return riskDiff
      return a.total_duration_minutes - b.total_duration_minutes
    })
  }

  // Main search function
  async searchRoutes(
    originCode: string,
    destinationCode: string,
    _date: string
  ): Promise<{
    direct: Route[]
    indirect: Route[]
    origin: Station | null
    destination: Station | null
  }> {
    const [origin, destination, direct, indirect] = await Promise.all([
      this.getStation(originCode),
      this.getStation(destinationCode),
      this.findDirectRoutes(originCode, destinationCode),
      this.findIndirectRoutes(originCode, destinationCode),
    ])

    return {
      origin,
      destination,
      direct,
      indirect,
    }
  }
}
