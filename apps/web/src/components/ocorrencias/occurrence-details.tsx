"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Car, Clock, MapPin, Calendar, FileText, User, DollarSign, Edit } from "lucide-react";
import * as React from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { Incident } from '@/lib/ocorrencias';

interface OccurrenceDetailsProps extends HTMLMotionProps<"div"> {
  incident: Incident;
  onEdit?: () => void;
  showEditButton?: boolean;
}

const InfoField = ({ icon, label, children, className }: { icon: React.ReactNode, label: string, children: React.ReactNode, className?: string }) => (
  <motion.div variants={itemVariants} className={className}>
    <div className="flex items-center gap-2 text-sm text-gray-500">
      {icon}
      <span>{label}</span>
    </div>
    <div className="mt-1 text-base font-medium text-gray-900">
      {children}
    </div>
  </motion.div>
);

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: { opacity: 1, x: 0 },
};

// Utility function to format currency
const formatCurrency = (value: number | string | undefined): string => {
  if (!value || Number(value) <= 0) return ''
  
  const numValue = typeof value === 'string' ? parseFloat(value) : value
  if (isNaN(numValue)) return ''
  
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(numValue)
}

const getStatusBadgeClass = (status: string) => {
  switch (status) {
    case 'Pendente':
      return 'bg-gray-200 text-gray-800'
    case 'Em andamento':
      return 'bg-blue-200 text-blue-800'
    case 'Concluída':
      return 'bg-green-200 text-green-800'
    case 'Não resolvida':
      return 'bg-yellow-200 text-yellow-800'
    default:
      return 'bg-gray-200 text-gray-800'
  }
};

export function OccurrenceDetails({ incident, onEdit, showEditButton = true, ...props }: OccurrenceDetailsProps) {

  return (
    <motion.div
      className="space-y-6 p-3"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      {...props}
    >
      {/* Mobile edit button */}
      {showEditButton && onEdit && (
        <motion.div variants={itemVariants} className="sm:hidden">
          <Button
            onClick={onEdit}
            className="w-full flex items-center justify-center gap-2 bg-[#FD0544] hover:bg-[#e8004c] text-white"
          >
            <Edit className="w-4 h-4" />
            Editar Ocorrência
          </Button>
        </motion.div>
      )}

      <InfoField icon={<AlertTriangle className="h-5 w-5" />} label="Tipo de Ocorrência">
        {incident.incident_type === 'Outros' && incident.custom_incident_type 
          ? `${incident.incident_type}: ${incident.custom_incident_type}`
          : incident.incident_type}
      </InfoField>

      <InfoField icon={<User className="h-5 w-5" />} label="Motorista">
        {incident.driver}
      </InfoField>

      <InfoField icon={<MapPin className="h-5 w-5" />} label="Localização">
        {incident.location}
      </InfoField>

      <InfoField icon={<Calendar className="h-5 w-5" />} label="Data">
        {incident.date}
      </InfoField>

      <InfoField icon={<Clock className="h-5 w-5" />} label="Hora">
        {incident.time}
      </InfoField>

      <InfoField icon={<AlertTriangle className="h-5 w-5" />} label="Status">
        <Badge
          className={`text-xs px-2 py-1 rounded-full ${getStatusBadgeClass(incident.status)}`}
        >
          {incident.status}
        </Badge>
      </InfoField>

      {incident.value && formatCurrency(incident.value) && (
        <InfoField icon={<DollarSign className="h-5 w-5" />} label="Valor">
          <div className="text-green-600 font-semibold">
            {formatCurrency(incident.value)}
          </div>
        </InfoField>
      )}

      {incident.description && (
        <InfoField icon={<FileText className="h-5 w-5" />} label="Descrição">
          <div className="bg-gray-100 border border-gray-300 rounded-xl p-3">
            <p className="text-sm">{incident.description}</p>
          </div>
        </InfoField>
      )}


      
      {/* Desktop edit button */}
      {showEditButton && onEdit && (
        <motion.div variants={itemVariants} className="hidden sm:block">
          <Button
            onClick={onEdit}
            variant="outline"
            className="w-full flex items-center justify-center gap-2 border-[#FD0544] text-[#FD0544] hover:bg-[#FD0544]/10"
          >
            <Edit className="w-4 h-4" />
            Editar Ocorrência
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}
