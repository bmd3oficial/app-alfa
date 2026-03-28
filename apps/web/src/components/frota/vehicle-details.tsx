"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Car, Hash, Calendar, FileText, AlertTriangle, Paperclip, Download, Edit } from "lucide-react";
import { isValid } from "date-fns";
import * as React from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { Vehicle } from '@/lib/frota';
import api from "@/lib/api";
import { toast } from "sonner";

interface VehicleAttachment {
  id: number;
  vehicle_id: number;
  filename: string;
  original_filename: string;
  file_size: number;
  content_type: string;
  uploaded_at: string;
}

interface VehicleDetailsProps extends HTMLMotionProps<"div"> {
  vehicle: Vehicle;
  onEdit?: () => void;
  onAttachmentsUpdate?: () => void;
  showEditButton?: boolean;
  loading?: boolean;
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

export function VehicleDetails({ vehicle, onEdit, onAttachmentsUpdate, showEditButton = true, loading = false, ...props }: VehicleDetailsProps) {
  const [uploading, setUploading] = React.useState(false);
  const [attachments, setAttachments] = React.useState<VehicleAttachment[]>([]);
  const [loadingAttachments, setLoadingAttachments] = React.useState(false);

  React.useEffect(() => {
    const loadAttachments = async () => {
      if (!vehicle.id) return;
      
      setLoadingAttachments(true);
      try {
        const response = await api.get(`/api/v1/fleet/vehicles/${vehicle.id}/attachments`);
        const data = response.data?.data ?? response.data;
        setAttachments(data);
      } catch (error) {
        console.error('Erro ao carregar anexos:', error);
        toast.error('Erro ao carregar anexos do veículo');
      } finally {
        setLoadingAttachments(false);
      }
    };

    loadAttachments();
  }, [vehicle.id, onAttachmentsUpdate]);

  const handleDownloadAttachment = async (attachment: VehicleAttachment) => {
    try {
      // TODO: Vehicle attachment download endpoint not yet available in new backend
      const response = await api.get(`/api/v1/fleet/vehicles/${vehicle.id}/attachments/${attachment.id}/download`, {
        responseType: 'blob',
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', attachment.original_filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Erro ao fazer download:', error);
      toast.error('Erro ao fazer download do arquivo');
    }
  };

  const handleUploadAttachments = async (files: FileList) => {
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      const fileArray = Array.from(files);
      await api.post(`/api/v1/fleet/vehicles/${vehicle.id}/attachments`, fileArray);
      toast.success(`${fileArray.length} arquivo(s) enviado(s) com sucesso!`);
      
      if (onAttachmentsUpdate) {
        onAttachmentsUpdate();
      }
    } catch (error) {
      console.error('Erro ao enviar anexos:', error);
      toast.error('Erro ao enviar anexos');
    } finally {
      setUploading(false);
    }
  };

  const handleAddAttachmentClick = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = '*/*';
    input.onchange = (event) => {
      const files = (event.target as HTMLInputElement).files;
      if (files) {
        handleUploadAttachments(files);
      }
    };
    input.click();
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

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
            Editar Veículo
          </Button>
        </motion.div>
      )}

      <InfoField icon={<Car className="h-5 w-5" />} label="Modelo">
        {vehicle.modelo}
      </InfoField>
      <InfoField icon={<Hash className="h-5 w-5" />} label="Placa">
        {vehicle.placa}
      </InfoField>
      <InfoField icon={<Car className="h-5 w-5" />} label="Montadora">
        {vehicle.montadora || '-'}
      </InfoField>
      <InfoField icon={<Hash className="h-5 w-5" />} label="Chassi">
        {vehicle.chassi}
      </InfoField>
      <InfoField icon={<AlertTriangle className="h-5 w-5" />} label="Status">
        <Badge
          className={`text-xs px-2 py-1 rounded-full ${
            vehicle.status === "Disponível"
              ? "bg-green-200 text-green-800"
              : vehicle.status === "Em rota"
              ? "bg-blue-200 text-blue-800"
              : "bg-orange-200 text-orange-800"
          }`}
        >
          {vehicle.status}
        </Badge>
      </InfoField>
      <InfoField icon={<Calendar className="h-5 w-5" />} label="Situação do IPVA">
        <div className="flex flex-col gap-1">
          <Badge
            className={`text-xs px-2 py-1 rounded-full ${
              vehicle.status_ipva === "Pago"
                ? "bg-green-200 text-green-800"
                : vehicle.status_ipva === "Pendente"
                ? "bg-yellow-200 text-yellow-800"
                : "bg-red-200 text-red-800"
            }`}
          >
            {vehicle.status_ipva}
          </Badge>
          {vehicle.data_vencimento && (() => {
            try {
              const date = new Date(vehicle.data_vencimento);
              return isValid(date) ? (
                <span className="text-sm text-gray-500">
                  Vencimento: {date.toLocaleDateString('pt-BR')}
                </span>
              ) : null;
            } catch {
              return null;
            }
          })()}
        </div>
      </InfoField>

      {vehicle.observacoes && (
        <InfoField icon={<FileText className="h-5 w-5" />} label="Observações">
          <div className="bg-gray-100 border border-gray-300 rounded-xl p-3">
            <p className="text-sm">{vehicle.observacoes}</p>
          </div>
        </InfoField>
      )}

      <motion.div variants={itemVariants}>
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
          <Paperclip className="h-5 w-5" />
          <span>Anexos ({attachments.length})</span>
        </div>
        <div className="flex flex-col gap-2">
          {loadingAttachments ? (
            <span className="text-sm text-gray-400">Carregando anexos...</span>
          ) : attachments.length > 0 ? (
            attachments.map((attachment) => (
              <div key={attachment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <button
                    onClick={() => handleDownloadAttachment(attachment)}
                    className="text-sm font-medium text-blue-600 hover:text-blue-800 underline truncate text-left"
                    title={`Baixar ${attachment.original_filename}`}
                  >
                    {attachment.original_filename}
                  </button>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">
                      {formatFileSize(attachment.file_size)}
                    </span>
                    <span className="text-xs text-gray-400">•</span>
                    <span className="text-xs text-gray-500">
                      {new Date(attachment.uploaded_at).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDownloadAttachment(attachment)}
                  className="text-gray-600 hover:text-blue-600 p-2"
                  title={`Baixar ${attachment.original_filename}`}
                >
                  <Download className="w-4 h-4" />
                </Button>
              </div>
            ))
          ) : (
            <span className="text-sm text-gray-400">Nenhum anexo</span>
          )}
        </div>
      </motion.div>
      
      {/* Action buttons */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-3 pt-4">
        <Button 
          variant="outline" 
          className="border-[#FD0544] text-[#FD0544] hover:bg-[#FD0544]/10 flex-1"
          onClick={handleAddAttachmentClick}
          disabled={uploading}
        >
          <Paperclip className="mr-2 h-4 w-4" />
          {uploading ? 'Enviando...' : 'Adicionar Anexo'}
        </Button>
      </motion.div>
      
      {/* Desktop edit button */}
      {showEditButton && onEdit && (
        <motion.div variants={itemVariants} className="hidden sm:block">
          <Button
            onClick={onEdit}
            variant="outline"
            className="w-full flex items-center justify-center gap-2 border-[#FD0544] text-[#FD0544] hover:bg-[#FD0544]/10"
          >
            <Edit className="w-4 h-4" />
            Editar Veículo
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}