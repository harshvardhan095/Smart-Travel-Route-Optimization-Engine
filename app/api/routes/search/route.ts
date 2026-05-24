import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { RouteEngine } from '@/lib/route-engine'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const origin = searchParams.get('origin')
  const destination = searchParams.get('destination')
  const date = searchParams.get('date') || new Date().toISOString().split('T')[0]

  if (!origin || !destination) {
    return NextResponse.json(
      { error: 'Origin and destination are required' },
      { status: 400 }
    )
  }

  if (origin.toUpperCase() === destination.toUpperCase()) {
    return NextResponse.json(
      { error: 'Origin and destination cannot be the same' },
      { status: 400 }
    )
  }

  const startTime = Date.now()

  try {
    const supabase = await createClient()
    const engine = new RouteEngine(supabase)

    // Check cache first
    const { data: cached } = await supabase
      .from('cached_routes')
      .select('routes_json')
      .eq('origin_code', origin.toUpperCase())
      .eq('destination_code', destination.toUpperCase())
      .eq('travel_date', date)
      .gt('expires_at', new Date().toISOString())
      .single()

    if (cached) {
      return NextResponse.json({
        ...cached.routes_json,
        cached: true,
        search_time_ms: Date.now() - startTime,
      })
    }

    // Perform search
    const results = await engine.searchRoutes(origin, destination, date)

    if (!results.origin || !results.destination) {
      return NextResponse.json(
        { error: 'Invalid origin or destination station code' },
        { status: 404 }
      )
    }

    const response = {
      origin: results.origin,
      destination: results.destination,
      travel_date: date,
      direct_routes: results.direct,
      indirect_routes: results.indirect,
      total_routes: results.direct.length + results.indirect.length,
    }

    // Cache the results (6 hour TTL)
    await supabase.from('cached_routes').upsert(
      {
        origin_code: origin.toUpperCase(),
        destination_code: destination.toUpperCase(),
        travel_date: date,
        routes_json: response,
        cached_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
      },
      {
        onConflict: 'origin_code,destination_code,travel_date',
      }
    )

    // Update search history
    await supabase.rpc('update_search_history', {
      p_origin: origin.toUpperCase(),
      p_destination: destination.toUpperCase(),
      p_date: date,
    }).catch(() => {
      // Ignore if RPC doesn't exist yet
    })

    return NextResponse.json({
      ...response,
      cached: false,
      search_time_ms: Date.now() - startTime,
    })
  } catch (error) {
    console.error('Route search error:', error)
    return NextResponse.json(
      { error: 'Failed to search routes' },
      { status: 500 }
    )
  }
}
