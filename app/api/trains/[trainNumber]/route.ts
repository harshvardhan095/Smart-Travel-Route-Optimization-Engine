import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ trainNumber: string }> }
) {
  const { trainNumber } = await params

  const supabase = await createClient()

  // Get train details
  const { data: train, error: trainError } = await supabase
    .from('trains')
    .select('*')
    .eq('train_number', trainNumber)
    .single()

  if (trainError || !train) {
    return NextResponse.json(
      { error: 'Train not found' },
      { status: 404 }
    )
  }

  // Get schedule
  const { data: schedule, error: scheduleError } = await supabase
    .from('train_schedules')
    .select(`
      *,
      station:stations!train_schedules_station_code_fkey(*)
    `)
    .eq('train_id', train.id)
    .order('sequence_number', { ascending: true })

  if (scheduleError) {
    return NextResponse.json(
      { error: 'Failed to fetch schedule' },
      { status: 500 }
    )
  }

  return NextResponse.json({
    train,
    schedule: schedule || [],
  })
}
