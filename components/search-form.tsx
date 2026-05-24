'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { StationAutocomplete } from './station-autocomplete'
import { Card } from '@/components/ui/card'
import { ArrowRightLeft, Search, Train, Calendar as CalendarIcon } from 'lucide-react'
import { Station } from '@/lib/types'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { format } from 'date-fns'

export function SearchForm() {
  const router = useRouter()
  const [origin, setOrigin] = useState<Station | null>(null)
  const [destination, setDestination] = useState<Station | null>(null)
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date())
  const [isSearching, setIsSearching] = useState(false)

  const handleSwap = () => {
    const temp = origin
    setOrigin(destination)
    setDestination(temp)
  }

  const handleSearch = () => {
    if (!origin || !destination) return
    if (origin.code === destination.code) return
    if (!selectedDate) return

    setIsSearching(true)
    const date = selectedDate.toISOString().split('T')[0]
    router.push(`/routes?origin=${origin.code}&destination=${destination.code}&date=${date}`)
  }

  const isValid = origin && destination && origin.code !== destination.code && selectedDate

  return (
    <Card className="p-6 md:p-8 shadow-lg">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2.5 bg-primary/10 rounded-lg">
          <Train className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">Find Your Route</h2>
          <p className="text-sm text-muted-foreground">
            Search for direct and connecting train routes
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-[1fr,auto,1fr] gap-4 items-end">
          <StationAutocomplete
            value={origin}
            onChange={setOrigin}
            placeholder="Enter origin station"
            label="From"
          />

          <Button
            variant="outline"
            size="icon"
            onClick={handleSwap}
            className="h-12 w-12 rounded-full self-end mb-0 md:mb-0 hidden md:flex"
            disabled={!origin && !destination}
          >
            <ArrowRightLeft className="h-4 w-4" />
            <span className="sr-only">Swap stations</span>
          </Button>

          <div className="md:hidden flex justify-center">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSwap}
              disabled={!origin && !destination}
              className="gap-2"
            >
              <ArrowRightLeft className="h-4 w-4" />
              Swap
            </Button>
          </div>

          <StationAutocomplete
            value={destination}
            onChange={setDestination}
            placeholder="Enter destination station"
            label="To"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-foreground">Travel Date</label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="h-12 justify-start text-left font-normal gap-2 md:w-1/3"
              >
                <CalendarIcon className="h-4 w-4" />
                {selectedDate ? format(selectedDate, 'PPP') : 'Pick a date'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={setSelectedDate}
                disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        <Button
          onClick={handleSearch}
          disabled={!isValid || isSearching}
          className="w-full h-12 text-base font-medium gap-2"
        >
          {isSearching ? (
            <>
              <span className="animate-spin">
                <Search className="h-4 w-4" />
              </span>
              Searching...
            </>
          ) : (
            <>
              <Search className="h-4 w-4" />
              Search Routes
            </>
          )}
        </Button>

        {origin && destination && origin.code === destination.code && (
          <p className="text-sm text-destructive text-center">
            Origin and destination cannot be the same
          </p>
        )}
      </div>
    </Card>
  )
}
