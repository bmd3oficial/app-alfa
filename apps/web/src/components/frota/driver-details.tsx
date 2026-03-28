"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, FileText, Paperclip, Edit, Download, Calendar, Phone, Mail } from "lucide-react";
import { isValid } from "date-fns";
import * as React from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { Driver, driverService } from '@/lib/frota';
import { toast } from "sonner";
import { PiUserCircleFill } from "react-icons/pi";
import { TbPhoneFilled } from "react-icons/tb";
import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";

interface DriverAttachment {
  id: number;
  filename: string;
  original_filename: string;
  file_size: number;
  content_type: string;
  uploaded_at: string;
}

interface DriverDetailsProps extends HTMLMotionProps<"div"> {
  driver: Driver;
  onEdit?: () => void;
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

export function DriverDetails({ driver, onEdit, showEditButton = true, loading = false, ...props }: DriverDetailsProps) {
  const [attachments, setAttachments] = useState<DriverAttachment[]>([]);
  const [loadingAttachments, setLoadingAttachments] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const loadAttachments = async () => {
      if (!driver.id) return;
      
      setLoadingAttachments(true);
      try {
        const response = await driverService.getAttachments(driver.id);
        setAttachments(response);
      } catch (error) {
        console.error('Erro ao carregar anexos:', error);
        toast.error('Erro ao carregar anexos do motorista');
      } finally {
        setLoadingAttachments(false);
      }
    };

    loadAttachments();
  }, [driver.id]);

  const handleDownloadAttachment = async (attachmentId: number, filename: string) => {
    try {
      await driverService.downloadAttachment(driver.id, attachmentId, filename);
      toast.success(`Download de ${filename} iniciado!`);
    } catch (error) {
      console.error('Erro ao fazer download do anexo:', error);
      toast.error('Erro ao fazer download do anexo');
    }
  };

  const handleAddAttachment = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = ".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif";
    input.onchange = async (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (files && files.length > 0) {
        try {
          setUploading(true);
          await driverService.uploadAttachments(driver.id, Array.from(files));
          
          const updatedAttachments = await driverService.getAttachments(driver.id);
          setAttachments(updatedAttachments);
          toast.success(`${files.length} arquivo(s) adicionado(s) com sucesso!`);
        } catch (error) {
          console.error('Erro ao adicionar anexo:', error);
          toast.error('Erro ao adicionar anexo(s)');
        } finally {
          setUploading(false);
        }
      }
    };
    input.click();
  };

  const handleDeleteAttachment = async (attachmentId: number) => {
    try {
      await driverService.deleteAttachment(driver.id, attachmentId);
      setAttachments(attachments.filter(att => att.id !== attachmentId));
      toast.success('Anexo removido com sucesso');
    } catch (error) {
      console.error('Erro ao remover anexo:', error);
      toast.error('Erro ao remover anexo');
    }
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
            Editar Motorista
          </Button>
        </motion.div>
      )}

      <InfoField icon={<PiUserCircleFill className="h-5 w-5" />} label="Nome">
        {driver.nome}
      </InfoField>
      
      <InfoField icon={<FileText className="h-5 w-5" />} label="CPF">
        {driver.cpf}
      </InfoField>
      
      <InfoField icon={<MapPin className="h-5 w-5" />} label="Endereço">
        <div className="truncate max-w-[300px]" title={driver.endereco}>
          {driver.endereco}
        </div>
      </InfoField>
      
      <InfoField icon={<FileText className="h-5 w-5" />} label="Categoria CNH">
        {driver.cnh}
      </InfoField>
      
      <InfoField icon={<Calendar className="h-5 w-5" />} label="Vencimento CNH">
        {driver.vencimento_cnh ? (() => {
          try {
            const date = new Date(driver.vencimento_cnh);
            return isValid(date) ? date.toLocaleDateString('pt-BR') : '-';
          } catch {
            return '-';
          }
        })() : '-'}
      </InfoField>
      
      <InfoField icon={<TbPhoneFilled className="h-5 w-5" />} label="Telefone">
        {driver.telefone}
      </InfoField>
      
      {driver.email && (
        <InfoField icon={<Mail className="h-5 w-5" />} label="Email">
          {driver.email}
        </InfoField>
      )}
      
      <InfoField icon={<FileText className="h-5 w-5" />} label="Status">
        <Badge
          className={`text-xs px-3 py-1 rounded-lg border-0 shadow-none ${
            driver.status === "Ativo"
              ? "bg-green-200 text-green-800"
              : "bg-gray-200 text-gray-700"
          }`}
        >
          {driver.status}
        </Badge>
      </InfoField>
      
      <InfoField icon={<FileText className="h-5 w-5" />} label="Laudo Toxicológico">
        <Badge
          className={`text-xs px-3 py-1 rounded-lg border-0 shadow-none ${
            driver.laudo_toxicologico === 'Aprovado'
              ? "bg-green-200 text-green-800"
              : "bg-red-200 text-red-800"
          }`}
        >
          {driver.laudo_toxicologico}
        </Badge>
      </InfoField>

      {driver.observacoes && (
        <InfoField icon={<FileText className="h-5 w-5" />} label="Observações">
          <p className="text-sm bg-gray-50 p-3 rounded-lg">{driver.observacoes}</p>
        </InfoField>
      )}

      {/* Attachments Section - Final Version */}
      <motion.div variants={itemVariants} className="space-y-4">
        <div className="flex items-center gap-2 text-sm text-gray-500">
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
                    onClick={() => handleDownloadAttachment(attachment.id, attachment.original_filename)}
                    className="text-sm font-medium text-blue-600 hover:text-blue-800 underline truncate text-left"
                    title={`Baixar ${attachment.original_filename}`}
                  >
                    {attachment.original_filename}
                  </button>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">
                      {formatFileSize(attachment.file_size)}
                    </span>
                    <span className="text-xs text-gray-400">·</span>
                    <span className="text-xs text-gray-500">
                      {new Date(attachment.uploaded_at).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDownloadAttachment(attachment.id, attachment.original_filename)}
                    className="text-gray-600 hover:text-blue-600 p-2"
                    title={`Baixar ${attachment.original_filename}`}
                  >
                    <Download className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteAttachment(attachment.id)}
                    className="text-gray-600 hover:text-red-600 p-2"
                    title="Remover anexo"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <span className="text-sm text-gray-400">Nenhum anexo adicionado</span>
          )}
        </div>

        {/* Add Attachment Button */}
        <Button
          onClick={handleAddAttachment}
          disabled={uploading}
          variant="outline"
          className="w-full flex items-center justify-center gap-2 border-[#FD0544] text-[#FD0544] hover:bg-[#FD0544]/10"
        >
          <Plus className="w-4 h-4" />
          Adicionar Anexo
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
            Editar Motorista
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}