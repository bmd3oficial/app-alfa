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
  MapPin,
  Calculator
} from 'lucide-react';
import * as React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';

export interface ContractDetailsData {
  id: number;
  contract_number?: string;
  title: string;
  description?: string;
  contract_type?: string;
  client_name?: string;
  contract_value?: number | string;
  monthly_value?: number | string;
  unit_type?: string;
  total_quantity?: number | string;
  consumed_quantity?: number | string;
  progress_percentage?: number;
  start_date: string;
  end_date: string;
  signing_date?: string;
  status: string;
  payment_terms?: string;
  delivery_terms?: string;
  billing_frequency?: string;
  observations?: string;
  // Novos campos adicionados
  local_coleta?: string;
  valor_disposicao?: number | string;
  valor_cobrado?: number | string;
  valor_viagem?: number | string;
  valor_km_rodado?: number | string;
}

interface ContratosDetalhesProps extends HTMLMotionProps<"div"> {
  contract: ContractDetailsData;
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

const formatCurrency = (value?: number | string) => {
  if (value === null || value === undefined) return 'R$ 0,00';
  const numValue = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(numValue)) return 'R$ 0,00';
  return numValue.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
};

const formatQuantity = (value?: number | string, unit?: string) => {
  if (value === null || value === undefined) return '0,00';
  const numValue = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(numValue)) return '0,00';
  const formatted = numValue.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return unit ? `${formatted} ${unit}` : formatted;
};

const formatDate = (date?: string) => {
  if (!date) return 'Não informado';
  return new Date(date).toLocaleDateString('pt-BR');
};

const getStatusBadgeVariant = (status: string) => {
  const statusLower = status.toLowerCase();
  if (statusLower === 'ativo') return 'default';
  if (statusLower === 'inativo') return 'secondary';
  if (statusLower === 'suspenso') return 'destructive';
  if (statusLower === 'encerrado') return 'outline';
  return 'default';
};

export default function ContratosDetalhes({
  contract,
  onEdit,
  onDelete,
  onClose,
  loading = false,
  ...props
}: ContratosDetalhesProps) {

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
            Editar
          </Button>
        )}
        {onDelete && (
          <Button
            onClick={onDelete}
            variant="outline"
            className="flex-1 flex items-center justify-center gap-2 border-red-500 text-red-500 hover:bg-red-50"
          >
            <Trash2 className="w-4 h-4" />
            Deletar
          </Button>
        )}
      </motion.div>

      {/* Informações Principais */}
      <InfoField icon={<FileText className="h-5 w-5" />} label="Título do Contrato">
        <p className="font-semibold text-lg">{contract.title}</p>
      </InfoField>

      {contract.contract_number && (
        <InfoField icon={<FileText className="h-5 w-5" />} label="Número do Contrato">
          {contract.contract_number}
        </InfoField>
      )}

      {contract.client_name && (
        <InfoField icon={<User className="h-5 w-5" />} label="Cliente">
          {contract.client_name}
        </InfoField>
      )}

      {contract.contract_type && (
        <InfoField icon={<FileText className="h-5 w-5" />} label="Tipo de Contrato">
          <Badge variant="outline" className="bg-blue-50">
            {contract.contract_type}
          </Badge>
        </InfoField>
      )}

      {/* Status */}
      <InfoField icon={<TrendingUp className="h-5 w-5" />} label="Status">
        <Badge variant={getStatusBadgeVariant(contract.status)}>
          {contract.status}
        </Badge>
      </InfoField>

      {/* Datas */}
      <InfoField icon={<Calendar className="h-5 w-5" />} label="Período do Contrato">
        <div className="space-y-1">
          <p><span className="text-gray-500">Início:</span> {formatDate(contract.start_date)}</p>
          <p><span className="text-gray-500">Fim:</span> {formatDate(contract.end_date)}</p>
          {contract.signing_date && (
            <p><span className="text-gray-500">Assinatura:</span> {formatDate(contract.signing_date)}</p>
          )}
        </div>
      </InfoField>

      {/* Valores Financeiros */}
      {(contract.contract_value || contract.monthly_value) && (
        <InfoField icon={<DollarSign className="h-5 w-5" />} label="Valores">
          <div className="space-y-1">
            {contract.contract_value && (
              <p><span className="text-gray-500">Valor Total:</span> {formatCurrency(contract.contract_value)}</p>
            )}
            {contract.monthly_value && (
              <p><span className="text-gray-500">Valor Mensal:</span> {formatCurrency(contract.monthly_value)}</p>
            )}
          </div>
        </InfoField>
      )}

      {/* Campos Específicos por Tipo */}
      {contract.local_coleta && (
        <InfoField icon={<MapPin className="h-5 w-5" />} label="Local de Coleta">
          {contract.local_coleta}
        </InfoField>
      )}

      {/* Valores Específicos */}
      {(contract.valor_disposicao || contract.valor_cobrado || contract.valor_viagem || contract.valor_km_rodado) && (
        <InfoField icon={<Calculator className="h-5 w-5" />} label="Valores Específicos">
          <div className="space-y-1">
            {contract.valor_disposicao && (
              <p><span className="text-gray-500">Valor Disposição:</span> {formatCurrency(contract.valor_disposicao)}</p>
            )}
            {contract.valor_cobrado && (
              <p><span className="text-gray-500">Valor Cobrado:</span> {formatCurrency(contract.valor_cobrado)}</p>
            )}
            {contract.valor_viagem && (
              <p><span className="text-gray-500">Valor por Viagem:</span> {formatCurrency(contract.valor_viagem)}</p>
            )}
            {contract.valor_km_rodado && (
              <p><span className="text-gray-500">Valor por KM:</span> {formatCurrency(contract.valor_km_rodado)}</p>
            )}
          </div>
        </InfoField>
      )}

      {/* Quantidades */}
      {(contract.total_quantity || contract.consumed_quantity) && (
        <InfoField icon={<TrendingUp className="h-5 w-5" />} label="Quantidades">
          <div className="space-y-1">
            {contract.total_quantity && (
              <p><span className="text-gray-500">Total:</span> {formatQuantity(contract.total_quantity, contract.unit_type)}</p>
            )}
            {contract.consumed_quantity && (
              <p><span className="text-gray-500">Consumida:</span> {formatQuantity(contract.consumed_quantity, contract.unit_type)}</p>
            )}
            {contract.progress_percentage !== undefined && (
              <p><span className="text-gray-500">Progresso:</span> {contract.progress_percentage}%</p>
            )}
          </div>
        </InfoField>
      )}

      {/* Condições */}
      {(contract.payment_terms || contract.delivery_terms || contract.billing_frequency) && (
        <InfoField icon={<FileText className="h-5 w-5" />} label="Condições">
          <div className="space-y-1">
            {contract.payment_terms && (
              <p><span className="text-gray-500">Pagamento:</span> {contract.payment_terms}</p>
            )}
            {contract.delivery_terms && (
              <p><span className="text-gray-500">Entrega:</span> {contract.delivery_terms}</p>
            )}
            {contract.billing_frequency && (
              <p><span className="text-gray-500">Faturamento:</span> {contract.billing_frequency}</p>
            )}
          </div>
        </InfoField>
      )}

      {/* Observações */}
      {contract.observations && (
        <InfoField icon={<FileText className="h-5 w-5" />} label="Observações">
          <p className="whitespace-pre-wrap text-sm">{contract.observations}</p>
        </InfoField>
      )}

      {/* Descrição */}
      {contract.description && (
        <InfoField icon={<FileText className="h-5 w-5" />} label="Descrição">
          <p className="whitespace-pre-wrap text-sm">{contract.description}</p>
        </InfoField>
      )}

    </motion.div>
  );
}
