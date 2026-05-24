'use client'

import { useState, useEffect, useRef } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { MapPin, Loader2 } from 'lucide-react'
import { Station } from '@/lib/types'

interface StationAutocompleteProps {
  value: Station | null
  onChange: (station: Station | null) => void
  placeholder?: string
  label: string
  disabled?: boolean
}

export function StationAutocomplete({
  value,
  onChange,
  placeholder = 'Search station...',
  label,
  disabled = false,
}: StationAutocompleteProps) {
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<Station[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    if (value) {
      setQuery(`${value.name} (${value.code})`)
    }
  }, [value])

  useEffect(() => {
    const fetchStations = async () => {
      if (query.length < 2 || (value && query === `${value.name} (${value.code})`)) {
        setSuggestions([])
        return
      }

      setIsLoading(true)
      try {
        const response = await fetch(`/api/stations/search?q=${encodeURIComponent(query)}`)
        const data = await response.json()
        setSuggestions(data.stations || [])
        setIsOpen(true)
        setHighlightedIndex(-1)
      } catch (error) {
        console.error('Failed to fetch stations:', error)
        setSuggestions([])
      } finally {
        setIsLoading(false)
      }
    }

    const debounce = setTimeout(fetchStations, 300)
    return () => clearTimeout(debounce)
  }, [query, value])

  const handleSelect = (station: Station) => {
    onChange(station)
    setQuery(`${station.name} (${station.code})`)
    setIsOpen(false)
    setSuggestions([])
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || suggestions.length === 0) return

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setHighlightedIndex((prev) =>
          prev < suggestions.length - 1 ? prev + 1 : 0
        )
        break
      case 'ArrowUp':
        e.preventDefault()
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : suggestions.length - 1
        )
        break
      case 'Enter':
        e.preventDefault()
        if (highlightedIndex >= 0) {
          handleSelect(suggestions[highlightedIndex])
        }
        break
      case 'Escape':
        setIsOpen(false)
        break
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value)
    if (value) {
      onChange(null)
    }
  }

  return (
    <div className="relative">
      <label className="text-sm font-medium text-muted-foreground mb-1.5 block">
        {label}
      </label>
      <div className="relative">
        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          value={query}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => suggestions.length > 0 && setIsOpen(true)}
          onBlur={() => setTimeout(() => setIsOpen(false), 200)}
          placeholder={placeholder}
          disabled={disabled}
          className="pl-10 pr-10 h-12 bg-card"
        />
        {isLoading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>

      {isOpen && suggestions.length > 0 && (
        <ul
          ref={listRef}
          className="absolute z-50 mt-1 w-full bg-popover border border-border rounded-lg shadow-lg max-h-60 overflow-auto"
        >
          {suggestions.map((station, index) => (
            <li
              key={station.id}
              onClick={() => handleSelect(station)}
              className={cn(
                'px-4 py-3 cursor-pointer transition-colors',
                'hover:bg-accent',
                highlightedIndex === index && 'bg-accent'
              )}
            >
              <div className="flex items-center gap-3">
                <div className="flex-shrink-0">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 text-primary font-mono text-sm font-semibold">
                    {station.code}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">
                    {station.name}
                  </p>
                  <p className="text-sm text-muted-foreground truncate">
                    {station.city}, {station.state}
                    {station.is_junction && (
                      <span className="ml-2 text-xs bg-secondary text-secondary-foreground px-1.5 py-0.5 rounded">
                        Junction
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
