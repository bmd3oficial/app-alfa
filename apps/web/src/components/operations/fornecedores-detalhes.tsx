import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  FileText,
  Phone,
  MapPin,
  Building2,
  FileDigit,
  Paperclip,
  Edit,
  Download
} from 'lucide-react';
import * as React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { fornecedorService } from '@/lib/operations';
import { toast } from 'sonner';

export interface FornecedorDetailsData {
  id: number;
  name: string;
  cnpj: string;
  address: string;
  stateRegistration: string;
  numero: string;
  telefone: string;
  email: string;
  observacoes?: string;
  attachments: { id: number; filename: string; file_path?: string; file_size?: number; content_type?: string; uploaded_at?: string }[];
}

interface FornecedoresDetalhesProps extends HTMLMotionProps<'div'> {
  fornecedor: FornecedorDetailsData;
  onEdit?: () => void;
  onAttachmentsUpdate?: () => void;
  showEditButton?: boolean;
  loading?: boolean;
}

const InfoField = ({ icon, label, children, className }: { icon: React.ReactNode, label: string, children: React.ReactNode, className?: string }) => (
  <motion.div className={className}>
    <div className="flex items-center gap-2 text-sm text-gray-500">
      {icon}
      <span>{label}</span>
    </div>
    <div className="mt-1 text-base font-medium text-gray-900">
      {children}
    </div>
  </motion.div>
);

export default function FornecedoresDetalhes({ fornecedor, onEdit, onAttachmentsUpdate, showEditButton = true, loading = false, ...props }: FornecedoresDetalhesProps) {
  const [uploading, setUploading] = React.useState(false);
  
  const handleDownloadAttachment = async (attachmentId: number, filename: string) => {
    try {
      await fornecedorService.downloadAttachment(fornecedor.id, attachmentId, filename);
      toast.success(`Download iniciado: ${filename}`);
    } catch (error) {
      console.error('Erro ao baixar anexo:', error);
      toast.error('Erro ao baixar anexo');
    }
  };

  const handleUploadAttachments = async (files: FileList) => {
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      const fileArray = Array.from(files);
      await fornecedorService.uploadAttachments(fornecedor.id, fileArray);
      toast.success(`${fileArray.length} arquivo(s) enviado(s) com sucesso!`);
      
      // Notify parent to refresh attachments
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
  return (
    <motion.div className="space-y-6 p-3" initial="hidden" animate="visible" {...props}>
      {/* Mobile edit button */}
      {showEditButton && onEdit && (
        <div className="sm:hidden">
          <Button
            onClick={onEdit}
            className="w-full flex items-center justify-center gap-2 bg-[#FD0544] hover:bg-[#e8004c] text-white"
          >
            <Edit className="w-4 h-4" />
            Editar Fornecedor
          </Button>
        </div>
      )}

      <InfoField icon={<Building2 className="h-5 w-5" />} label="Nome/Razão Social">
        {fornecedor.name}
      </InfoField>
      <InfoField icon={<FileDigit className="h-5 w-5" />} label="CNPJ">
        {fornecedor.cnpj}
      </InfoField>
      <InfoField icon={<MapPin className="h-5 w-5" />} label="Endereço">
        {fornecedor.address}
      </InfoField>
      <InfoField icon={<MapPin className="h-5 w-5" />} label="Inscrição Estadual">
        {fornecedor.stateRegistration}
      </InfoField>
      <InfoField icon={<MapPin className="h-5 w-5" />} label="Número">
        {fornecedor.numero}
      </InfoField>
      <InfoField icon={<Phone className="h-5 w-5" />} label="Contato">
        {fornecedor.telefone}
      </InfoField>
      <InfoField icon={<Phone className="h-5 w-5" />} label="E-mail">
        {fornecedor.email}
      </InfoField>
      {fornecedor.observacoes && (
        <InfoField icon={<FileText className="h-5 w-5" />} label="Observações">
          {fornecedor.observacoes}
        </InfoField>
      )}
      <motion.div>
         <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
            <Paperclip className="h-5 w-5" />
            <span>Anexos</span>
         </div>
         <div className="flex flex-col gap-2">
            {loading ? (
              <span className="text-sm text-gray-400">Carregando anexos...</span>
            ) : fornecedor.attachments && fornecedor.attachments.length > 0 ? (
             fornecedor.attachments.map((attachment) => (
               <div key={attachment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
                 <div className="flex flex-col gap-1 flex-1 min-w-0">
                   <button
                     onClick={() => handleDownloadAttachment(attachment.id, attachment.filename)}
                     className="text-sm font-medium text-blue-600 hover:text-blue-800 underline truncate text-left"
                     title={`Baixar ${attachment.filename}`}
                   >
                     {attachment.filename}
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
                   onClick={() => handleDownloadAttachment(attachment.id, attachment.filename)}
                   className="text-gray-600 hover:text-blue-600 p-2"
                   title={`Baixar ${attachment.filename}`}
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
      <div className="flex flex-col sm:flex-row gap-3 pt-4">
        <Button 
          variant="outline" 
          className="border-[#FD0544] text-[#FD0544] hover:bg-[#FD0544]/10 flex-1"
          onClick={handleAddAttachmentClick}
          disabled={uploading}
        >
          <Paperclip className="mr-2 h-4 w-4" />
          {uploading ? 'Enviando...' : 'Adicionar Anexo'}
        </Button>
      </div>
      
      {/* Desktop edit button */}
      {showEditButton && onEdit && (
        <div className="hidden sm:block">
          <Button
            onClick={onEdit}
            variant="outline"
            className="w-full flex items-center justify-center gap-2 border-[#FD0544] text-[#FD0544] hover:bg-[#FD0544]/10"
          >
            <Edit className="w-4 h-4" />
            Editar Fornecedor
          </Button>
        </div>
      )}
    </motion.div>
  );
} 