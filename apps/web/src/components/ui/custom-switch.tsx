"use client"

import { useState, useRef, useLayoutEffect, useCallback } from "react"
import { cn } from "@/lib/utils"

interface SegmentedSwitchProps {
  options: Array<{
    value: string
    label: string
  }>
  value?: string
  onValueChange?: (value: string) => void
  className?: string
  indicatorClassName?: string // NOVO
}

export default function SegmentedSwitch({ options, value, onValueChange, className, indicatorClassName }: SegmentedSwitchProps) {
  const [selectedValue, setSelectedValue] = useState(value || options[0]?.value)
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({})
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0 })

  const updateIndicatorPosition = useCallback(() => {
    if (containerRef.current && buttonRefs.current[selectedValue]) {
      const containerRect = containerRef.current.getBoundingClientRect()
      const selectedButtonRect = buttonRefs.current[selectedValue]!.getBoundingClientRect()

      setIndicatorStyle({
        left: selectedButtonRect.left - containerRect.left,
        width: selectedButtonRect.width,
      })
    }
  }, [selectedValue])

  // Use useLayoutEffect for DOM measurements to prevent flickering
  useLayoutEffect(() => {
    updateIndicatorPosition()
  }, [selectedValue, options, updateIndicatorPosition]) // Recalculate when selectedValue or options change

  // Recalculate on window resize
  useLayoutEffect(() => {
    window.addEventListener("resize", updateIndicatorPosition)
    return () => {
      window.removeEventListener("resize", updateIndicatorPosition)
    }
  }, [updateIndicatorPosition])

  const handleSelect = (optionValue: string) => {
    setSelectedValue(optionValue)
    onValueChange?.(optionValue)
  }

  return (
    <div
      ref={containerRef}
      className={cn("relative flex items-center bg-gray-100 rounded-full p-1 text-sm font-medium w-full", className)}
    >
      {/* Moving indicator */}
      <div
        className={cn(
          "absolute top-1 bottom-1 transition-all duration-300 ease-in-out",
          indicatorClassName || "bg-white rounded-full shadow-sm"
        )}
        style={{ left: indicatorStyle.left, width: indicatorStyle.width }}
      />

      {options.map((option) => (
        <button
          key={option.value}
          ref={(el) => {
            buttonRefs.current[option.value] = el
          }}
          onClick={() => handleSelect(option.value)}
          className={cn(
            "relative z-10 px-4 py-2 rounded-full transition-colors duration-200 ease-in-out flex-1 text-center",
            selectedValue === option.value ? "text-gray-900" : "text-gray-600 hover:text-gray-900",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
