'use client'

import { useState, useRef, useEffect } from 'react'
import { format, parse, isValid } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { CalendarIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'

interface DateInputProps {
  id?: string
  label?: string
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  required?: boolean
  error?: string
  showLabel?: boolean
  inputClassName?: string
  labelClassName?: string
  formatOnType?: boolean
}

export function DateInput({
  id,
  label,
  value = '',
  onChange,
  placeholder = 'dd/mm/aaaa',
  className = '',
  disabled = false,
  required = false,
  error,
  showLabel = true,
  inputClassName = '',
  labelClassName = '',
  formatOnType = true,
}: DateInputProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [inputValue, setInputValue] = useState(value)
  const inputRef = useRef<HTMLInputElement>(null)

  // Atualiza o valor do input quando o valor externo muda
  useEffect(() => {
    // Se o valor externo for uma data no formato yyyy-MM-dd, converte para dd/mm/yyyy
    if (value && value.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const date = new Date(value)
      if (isValid(date)) {
        setInputValue(formatDate(date))
      } else {
        setInputValue(value)
      }
    } else {
      setInputValue(value)
    }
  }, [value])

  // Converte string para Date
  const parseDate = (dateString: string): Date | undefined => {
    if (!dateString) return undefined
    
    // Tenta diferentes formatos de data
    const formats = [
      'dd/MM/yyyy',
      'dd-MM-yyyy',
      'yyyy-MM-dd',
      'dd/MM/yy',
      'dd-MM-yy',
    ]
    
    for (const formatStr of formats) {
      const parsed = parse(dateString, formatStr, new Date())
      if (isValid(parsed)) {
        return parsed
      }
    }
    
    // Tenta parse direto como Date
    const directParse = new Date(dateString)
    if (isValid(directParse)) {
      return directParse
    }
    
    return undefined
  }

  // Converte Date para string no formato dd/mm/yyyy
  const formatDate = (date: Date): string => {
    return format(date, 'dd/MM/yyyy')
  }

  // Converte Date para string no formato yyyy-MM-dd para o input type="date"
  const formatDateForInput = (date: Date): string => {
    return format(date, 'yyyy-MM-dd')
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let newValue = e.target.value
    
    // Se habilitado, aplica formatação automática durante a digitação
    if (formatOnType) {
      newValue = formatInputValue(newValue)
    }
    
    setInputValue(newValue)
    
    // Se a data estiver completa, tenta enviar no formato do backend; caso contrário, envia bruto
    if (isCompleteDate(newValue)) {
      const parsedDate = parseDate(newValue)
      if (parsedDate && isValid(parsedDate)) {
        const backendFormat = formatDateForInput(parsedDate)
        onChange?.(backendFormat)
      } else {
        onChange?.(newValue)
      }
    } else {
      onChange?.(newValue)
    }
  }

  const handleInputBlur = () => {
    // Ao sair do campo, se a data estiver completa e válida, formata a exibição em dd/MM/yyyy
    if (isCompleteDate(inputValue)) {
      const parsedDate = parseDate(inputValue)
      if (parsedDate && isValid(parsedDate)) {
        setInputValue(formatDate(parsedDate))
      }
    }
  }

  // Função para formatar o input durante a digitação
  const formatInputValue = (value: string): string => {
    // Remove caracteres não numéricos exceto barras
    let cleanValue = value.replace(/[^\d/]/g, '')
    
    // Se tem mais de 2 dígitos antes da primeira barra, adiciona barra
    if (cleanValue.length > 2 && !cleanValue.includes('/')) {
      cleanValue = cleanValue.slice(0, 2) + '/' + cleanValue.slice(2)
    }
    
    // Se tem mais de 5 caracteres (dd/mm), adiciona segunda barra
    if (cleanValue.length > 5 && cleanValue.split('/').length === 2) {
      const parts = cleanValue.split('/')
      if (parts[1].length > 2) {
        cleanValue = parts[0] + '/' + parts[1].slice(0, 2) + '/' + parts[1].slice(2)
      }
    }
    
    // Limita o tamanho máximo (dd/mm/yyyy = 10 caracteres)
    if (cleanValue.length > 10) {
      cleanValue = cleanValue.slice(0, 10)
    }
    
    return cleanValue
  }

  // Função para detectar se uma data está completa e válida
  const isCompleteDate = (value: string): boolean => {
    const parts = value.split('/')
    return parts.length === 3 && 
           parts[0].length === 2 && 
           parts[1].length === 2 && 
           parts[2].length === 4
  }

  const handleCalendarSelect = (date: Date | undefined) => {
    if (date) {
      const formattedDate = formatDate(date) // dd/mm/yyyy
      const inputFormattedDate = formatDateForInput(date) // yyyy-MM-dd para o backend
      setInputValue(formattedDate)
      onChange?.(inputFormattedDate)
      setIsOpen(false)
    }
  }

  const handleInputFocus = () => {
    // Não abre o calendário automaticamente no foco
    // O usuário deve clicar no ícone para abrir
  }

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    // Permite digitação livre sem abrir o calendário
    // O calendário só abre clicando no ícone
  }

  const currentDate = parseDate(inputValue)

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      {showLabel && label && (
        <Label 
          htmlFor={id} 
          className={cn(
            'text-sm font-medium text-[#485B6B]',
            labelClassName
          )}
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </Label>
      )}
      
      <div className="relative">
        <Input
          ref={inputRef}
          id={id}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          onKeyDown={handleInputKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          className={cn(
            'h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 pr-12',
            error && 'border-2 border-red-500 bg-red-50',
            inputClassName
          )}
        />
        
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0 hover:bg-transparent"
              disabled={disabled}
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setIsOpen(!isOpen)
              }}
            >
              <CalendarIcon className="h-4 w-4 text-[#5E5B5B]" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={currentDate}
              onSelect={handleCalendarSelect}
              initialFocus
              locale={ptBR}
              className="rounded-md border"
            />
          </PopoverContent>
        </Popover>
      </div>
      
      {error && (
        <span className="text-red-500 text-sm mt-1">{error}</span>
      )}
    </div>
  )
}
