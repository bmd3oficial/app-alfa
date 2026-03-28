import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  FileText,
  Calendar,
  DollarSign,
  TrendingUp,
  Paperclip,
  Edit,
  Trash2,
  User,
  Truck,
  Weight,
  Hash,
  Calculator,
  MapPin,
  Download
} from 'lucide-react';
import * as React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { Measurement, MeasurementAttachment } from '@/lib/medicoes';

export interface MedicaoDetalhesData extends Measurement {
  // Interface já completa do Measurement
}

interface MedicaoDetalhesProps extends HTMLMotionProps<"div"> {
  measurement: MedicaoDetalhesData;
  onEdit?: () => void;
  onDelete?: () => void;
  onClose?: () => void;
  loading?: boolean;
}

const InfoField = ({
  icon,
  label,
  children,
  className
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
  className?: string;
}) => (
  <motion.div variants={itemVariants} className={`${className} pb-4 mb-4 border-b border-gray-200`}>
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

const formatCurrency = (value?: number | string | null) => {
  if (value === null || value === undefined || value === '') return 'R$ 0,00';
  const stringValue = String(value).replace(/[^\d.,]/g, '').replace(',', '.');
  const numValue = parseFloat(stringValue);
  if (isNaN(numValue)) return 'R$ 0,00';
  return numValue.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
};

const formatWeight = (value?: number | string | null) => {
  if (value === null || value === undefined || value === '') return '0,00 ton';
  const stringValue = String(value).replace(/[^\d.,]/g, '').replace(',', '.');
  const numValue = parseFloat(stringValue);
  if (isNaN(numValue)) return '0,00 ton';
  return `${numValue.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })} ton`;
};

const formatPercent = (value?: number | string | null) => {
  if (value === null || value === undefined || value === '') return '0,00%';
  const stringValue = String(value).replace(/[^\d.,]/g, '').replace(',', '.');
  const numValue = parseFloat(stringValue);
  if (isNaN(numValue)) return '0,00%';
  return `${numValue.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}%`;
};

const formatDate = (date?: string) => {
  if (!date) return 'Não informado';
  try {
    return format(new Date(date + 'T00:00:00'), "dd/MM/yyyy", { locale: ptBR });
  } catch {
    return date;
  }
};

const getStatusBadgeVariant = (status: string) => {
  const statusLower = status.toLowerCase();
  // Concluído - verde (success)
  if (statusLower === 'concluído') return 'default';
  // Em Andamento - azul (info)
  if (statusLower === 'em andamento') return 'outline';
  // Pendente - amarelo (warning) - usando destructive temporariamente
  if (statusLower === 'pendente') return 'destructive';
  // Em Aberto - cinza (secondary)
  if (statusLower === 'em aberto') return 'secondary';
  return 'outline';
};

export default function MedicaoDetalhes({
  measurement,
  onEdit,
  onDelete,
  onClose,
  loading = false,
  ...props
}: MedicaoDetalhesProps) {

  const handleDownloadAttachment = (attachmentId: number) => {
    // Implementar download do anexo
    window.open(`/api/medicoes/attachments/${attachmentId}/download`, '_blank');
  };

  return (
    <motion.div
      className="space-y-6 p-3"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      {...props}
    >
      {/* Botões de Ação */}
      <motion.div variants={itemVariants} className="flex gap-3">
        {onEdit && (
          <Button
            onClick={onEdit}
            className="flex-1 flex items-center justify-center gap-2 bg-[#FD0544] hover:bg-[#e8004c] text-white"
          >
            <Edit className="w-4 h-4" />
            <span>Editar</span>
          </Button>
        )}
        {onDelete && (
          <Button
            onClick={onDelete}
            variant="outline"
            className="flex-1 flex items-center justify-center gap-2 border-[#FD0544] text-[#FD0544] hover:bg-red-50"
          >
            <Trash2 className="w-4 h-4" />
            <span>Deletar</span>
          </Button>
        )}
      </motion.div>

      {/* Status */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Detalhes da Medição</h3>
        <Badge variant={getStatusBadgeVariant(measurement.status)}>
          {measurement.status}
        </Badge>
      </motion.div>

      {/* Informações da Medição */}
      <motion.div variants={itemVariants} className="space-y-2">
        <h4 className="font-semibold text-gray-700 text-sm uppercase tracking-wide">
          Dados da Medição
        </h4>

        <InfoField icon={<Hash className="w-4 h-4" />} label="Ticket">
          {measurement.ticket || 'Não informado'}
        </InfoField>

        <InfoField icon={<Calendar className="w-4 h-4" />} label="Data do Contrato">
          {formatDate(measurement.contractDate)}
        </InfoField>
      </motion.div>

      {/* Contrato e Cliente */}
      {(measurement.contract || measurement.client) && (
        <motion.div variants={itemVariants} className="space-y-2">
          <h4 className="font-semibold text-gray-700 text-sm uppercase tracking-wide">
            Contrato / Cliente
          </h4>

          <InfoField icon={<User className="w-4 h-4" />} label="Cliente">
            {measurement.contract?.client?.razao_social || measurement.client || 'Não informado'}
          </InfoField>

          {measurement.contract && (
            <>
              <InfoField icon={<FileText className="w-4 h-4" />} label="Contrato">
                {measurement.contract.title || 'Não informado'}
              </InfoField>

              {measurement.contract.contract_type && (
                <InfoField icon={<FileText className="w-4 h-4" />} label="Tipo de Contrato">
                  {measurement.contract.contract_type}
                </InfoField>
              )}
            </>
          )}
        </motion.div>
      )}

      {/* Valores Financeiros */}
      <motion.div variants={itemVariants} className="space-y-2">
        <h4 className="font-semibold text-gray-700 text-sm uppercase tracking-wide">
          Valores
        </h4>

        <InfoField icon={<Weight className="w-4 h-4" />} label="Peso Líquido">
          {formatWeight(measurement.netWeight)}
        </InfoField>

        <InfoField icon={<DollarSign className="w-4 h-4" />} label="Disposição Final">
          {formatCurrency(measurement.finalDisp)}
        </InfoField>

        <InfoField icon={<DollarSign className="w-4 h-4" />} label="Valor a Pagar">
          {formatCurrency(measurement.amountToPay)}
        </InfoField>

        <InfoField icon={<Calculator className="w-4 h-4" />} label="Alíquota">
          {formatPercent(measurement.aliquot)}
        </InfoField>

        <InfoField icon={<TrendingUp className="w-4 h-4" />} label="ISS">
          {formatCurrency(measurement.iss)}
        </InfoField>

        <InfoField icon={<TrendingUp className="w-4 h-4" />} label="IR">
          {formatCurrency(measurement.ir)}
        </InfoField>
      </motion.div>

      {/* Transporte */}
      <motion.div variants={itemVariants} className="space-y-2">
        <h4 className="font-semibold text-gray-700 text-sm uppercase tracking-wide">
          Transporte
        </h4>

        <InfoField icon={<User className="w-4 h-4" />} label="Motorista">
          {measurement.driver || 'Não informado'}
        </InfoField>

        <InfoField icon={<Truck className="w-4 h-4" />} label="Placa">
          {measurement.plate || 'Não informado'}
        </InfoField>

        {measurement.km && (
          <InfoField icon={<MapPin className="w-4 h-4" />} label="Quilometragem">
            {measurement.km}
          </InfoField>
        )}

        {measurement.custoViagem && (
          <InfoField icon={<DollarSign className="w-4 h-4" />} label="Custo da Viagem">
            {formatCurrency(measurement.custoViagem)}
          </InfoField>
        )}
      </motion.div>

      {/* Observações */}
      {measurement.observations && (
        <motion.div variants={itemVariants} className="space-y-2">
          <h4 className="font-semibold text-gray-700 text-sm uppercase tracking-wide">
            Observações
          </h4>
          <InfoField icon={<FileText className="w-4 h-4" />} label="Detalhes">
            {measurement.observations}
          </InfoField>
        </motion.div>
      )}

      {/* Anexos */}
      {measurement.attachments && measurement.attachments.length > 0 && (
        <motion.div variants={itemVariants} className="space-y-2">
          <h4 className="font-semibold text-gray-700 text-sm uppercase tracking-wide flex items-center gap-2">
            <Paperclip className="w-4 h-4" />
            Anexos ({measurement.attachments.length})
          </h4>
          <div className="space-y-2">
            {measurement.attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <Paperclip className="w-4 h-4 text-gray-500 flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {attachment.original_filename}
                    </p>
                    {attachment.file_size && (
                      <p className="text-xs text-gray-500">
                        {(attachment.file_size / 1024).toFixed(2)} KB
                      </p>
                    )}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDownloadAttachment(attachment.id)}
                  className="flex-shrink-0"
                >
                  <Download className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Data de Criação */}
      <motion.div variants={itemVariants} className="pt-4 border-t border-gray-200">
        <div className="text-xs text-gray-500 text-center">
          Criado em: {formatDate(measurement.created_at)}
        </div>
      </motion.div>
    </motion.div>
  );
}
