"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Car, Wrench, Hash, Paperclip, Download, Edit } from "lucide-react";
import * as React from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { implementService } from "@/lib/frota";
import { toast } from "sonner";

interface ImplementAttachment {
  id: number;
  filename: string;
  original_filename: string;
  file_size?: number;
  content_type?: string;
  uploaded_at?: string;
}

type Implement = {
  id: number;
  modelo: string;
  montadora: string;
  tipo: string;
  chassi: string;
  veiculo?: string | { placa: string };
  ano?: string;
  observacoes?: string;
  attachments?: ImplementAttachment[];
};

interface ImplementDetailsProps extends HTMLMotionProps<"div"> {
  implement: Implement;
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

export function ImplementDetails({ implement, onEdit, showEditButton = true, loading = false, ...props }: ImplementDetailsProps) {
  const [uploading, setUploading] = React.useState(false);

  const handleDownloadAttachment = async (attachmentId: number, filename: string) => {
    try {
      await implementService.downloadAttachment(implement.id, attachmentId, filename);
      toast.success(`Download de ${filename} iniciado!`);
    } catch (error) {
      console.error('Erro ao fazer download do anexo:', error);
      toast.error('Erro ao fazer download do anexo');
    }
  };

  const handleUploadAttachments = async (files: FileList) => {
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      const fileArray = Array.from(files);
      await implementService.uploadAttachments(implement.id, fileArray);
      toast.success(`${fileArray.length} arquivo(s) enviado(s) com sucesso!`);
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
            Editar Implemento
          </Button>
        </motion.div>
      )}

      <InfoField icon={<Wrench className="{ps://github.com/}h-5 w-5" />} label="Modelo">
        {implement.modelo}
      </InfoField>
      <InfoField icon={<Wrench className="h-5 w-5" />} label="Montadora">
        {implement.montadora}
      </InfoField>
      <InfoField icon={<Badge className="h-5 w-5 text-blue-800 bg-blue-100" />} label="Tipo">
        <Badge variant="outline" className="text-xs px-2 py-1 bg-blue-100 text-blue-800">
          {implement.tipo}
        </Badge>
      </InfoField>
      <InfoField icon={<Hash className="h-5 w-5" />} label="Chassi">
        {implement.chassi}
      </InfoField>
      <InfoField icon={<Car className="h-5 w-5" />} label="Veículo Vinculado">
        {implement.veiculo || 'Nenhum'}
      </InfoField>
      {implement.ano && (
        <InfoField icon={<Hash className="h-5 w-5" />} label="Ano">
          {implement.ano}
        </InfoField>
      )}
      {implement.observacoes && (
        <InfoField icon={<Hash className="h-5 w-5" />} label="Observações">
          <p className="text-sm bg-gray-50 p-3 rounded-lg">{implement.observacoes}</p>
        </InfoField>
      )}


      {/* Attachments section */}
      <motion.div variants={itemVariants}>
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
          <Paperclip className="h-5 w-5" />
          <span>Anexos</span>
        </div>
        <div className="flex flex-col gap-2">
          {loading ? (
            <span className="text-sm text-gray-400">Carregando anexos...</span>
          ) : implement.attachments && implement.attachments.length > 0 ? (
            implement.attachments.map((attachment) => (
              <div key={attachment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <button
                    onClick={() => handleDownloadAttachment(attachment.id, attachment.original_filename)}
                    className="text-sm font-medium text-blue-600 hover:text-blue-800 underline truncate text-left"
                    title={`Baixar ${attachment.original_filename}`}
                  >
                    {attachment.original_filename}
                  </button>
                  {attachment.file_size && (
                    <span className="text-xs text-gray-500">
                      {Math.round(attachment.file_size / 1024)} KB
                    </span>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDownloadAttachment(attachment.id, attachment.original_filename)}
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
            Editar Implemento
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}