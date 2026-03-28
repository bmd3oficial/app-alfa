import { PiUserCircleFill } from "react-icons/pi";
import { TbPhoneFilled } from "react-icons/tb";
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MapPin, FileDigit, Paperclip, Edit, Download } from 'lucide-react';
import * as React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { clientService } from '@/lib/clients';
import { toast } from 'sonner';

export interface ClientDetailsData {
  id: number;
  name: string;
  cnpj: string;
  address: string;
  inscricao_estadual: string; // Corrigido para usar o nome do campo do backend
  contacts: { type: string, value: string }[];
  attachments: { id: number; filename: string; file_size?: number; content_type?: string; uploaded_at?: string }[];
}

interface ClientesDetalhesProps extends HTMLMotionProps<"div"> {
  client: ClientDetailsData;
  onEdit?: () => void;
  onAttachmentsUpdate?: () => void;
  showEditButton?: boolean;
  loading?: boolean;
}

const InfoField = ({ icon, label, children, className }: { icon: React.ReactNode, label: string, children: React.ReactNode, className?: string }) => (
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

export default function ClientesDetalhes({ client, onEdit, onAttachmentsUpdate, showEditButton = true, loading = false, ...props }: ClientesDetalhesProps) {
  
  const [uploading, setUploading] = React.useState(false);
  
  const handleDownloadAttachment = async (attachmentId: number, filename: string) => {
    try {
      await clientService.downloadAttachment(client.id, attachmentId, filename);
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
      await clientService.uploadAttachments(client.id, fileArray);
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
  
  return (
    <motion.div
      className="space-y-6 p-3"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      {...props}
    >
      {showEditButton && onEdit && (
        <motion.div variants={itemVariants} className="sm:hidden">
          <Button
            onClick={onEdit}
            className="w-full flex items-center justify-center gap-2 bg-[#FD0544] hover:bg-[#e8004c] text-white"
          >
            <Edit className="w-4 h-4" />
            Editar Cliente
          </Button>
        </motion.div>
      )}

      <InfoField icon={<PiUserCircleFill  className="h-5 w-5" />} label="Nome Fantasia / Razão Social">
        <p className="truncate">{client.name}</p>
      </InfoField>
      <InfoField icon={<FileDigit className="h-5 w-5" />} label="CNPJ">
        {client.cnpj}
      </InfoField>
      <InfoField icon={<MapPin className="h-5 w-5" />} label="Endereço">
        {client.address}
      </InfoField>
      <InfoField icon={<FileDigit className="h-5 w-5" />} label="Inscrição Estadual">
        {client.inscricao_estadual || 'Não informado'}
      </InfoField>
      <InfoField icon={<TbPhoneFilled className="h-5 w-5" />} label="Contatos">
        <ul className="space-y-2">
          {client.contacts.filter(contact => contact.value).map((contact, index) => (
            <li key={index} className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs px-2 py-1 bg-gray-100">
                {contact.type}
              </Badge>
              <span className="text-base font-medium text-gray-900">
                {contact.value}
              </span>
            </li>
          ))}
        </ul>
      </InfoField>
      <motion.div variants={itemVariants}>
         <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
            <Paperclip className="h-5 w-5" />
            <span>Anexos</span>
         </div>
         <div className="flex flex-col gap-2">
            {loading ? (
              <span className="text-sm text-gray-400">Carregando anexos...</span>
            ) : client.attachments && client.attachments.length > 0 ? (
             client.attachments.map((attachment) => (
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
      
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-3 pt-6">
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
      
      {showEditButton && onEdit && (
        <motion.div variants={itemVariants} className="hidden sm:block">
          <Button
            onClick={onEdit}
            variant="outline"
            className="w-full flex items-center justify-center gap-2 border-[#FD0544] text-[#FD0544] hover:bg-[#FD0544]/10"
          >
            <Edit className="w-4 h-4" />
            Editar Cliente
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}