import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const query = searchParams.get('q')

  if (!query || query.length < 2) {
    return NextResponse.json({ stations: [] })
  }

  const supabase = await createClient()

  const { data, error } = await supabase
    .from('stations')
    .select('id, code, name, city, state, zone, is_junction')
    .or(`code.ilike.%${query}%,name.ilike.%${query}%,city.ilike.%${query}%`)
    .order('is_junction', { ascending: false })
    .limit(10)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ stations: data || [] })
}
