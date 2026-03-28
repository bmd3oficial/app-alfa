"use client";

import React, { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Upload, 
  X, 
  FileText, 
  Download, 
  Trash2, 
  Paperclip,
  AlertCircle,
  CheckCircle,
  Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { measurementService, type MeasurementAttachment } from "@/lib/medicoes";
import { toast } from "sonner";

interface MeasurementAttachmentsProps {
  measurementId?: number; // Opcional para modo de criação
  attachments: MeasurementAttachment[];
  onAttachmentsChange: (attachments: MeasurementAttachment[]) => void;
  disabled?: boolean;
  maxFiles?: number;
  maxFileSize?: number; // em MB
  acceptedFileTypes?: string[];
}

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const getFileIcon = (filename: string) => {
  const extension = filename.split('.').pop()?.toLowerCase();
  
  switch (extension) {
    case 'pdf':
      return <FileText className="w-4 h-4 text-red-500" />;
    case 'doc':
    case 'docx':
      return <FileText className="w-4 h-4 text-blue-500" />;
    case 'xls':
    case 'xlsx':
      return <FileText className="w-4 h-4 text-green-500" />;
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'gif':
      return <FileText className="w-4 h-4 text-purple-500" />;
    default:
      return <FileText className="w-4 h-4 text-gray-500" />;
  }
};

export default function MeasurementAttachments({
  measurementId,
  attachments,
  onAttachmentsChange,
  disabled = false,
  maxFiles = 10,
  maxFileSize = 10, // 10MB por padrão
  acceptedFileTypes = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.jpg', '.jpeg', '.png', '.gif', '.txt']
}: MeasurementAttachmentsProps) {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);
    
    // Validações
    if (attachments.length + fileArray.length > maxFiles) {
      toast.error(`Máximo de ${maxFiles} arquivos permitidos`);
      return;
    }

    const oversizedFiles = fileArray.filter(file => file.size > maxFileSize * 1024 * 1024);
    if (oversizedFiles.length > 0) {
      toast.error(`Arquivos muito grandes. Máximo: ${maxFileSize}MB`);
      return;
    }

    const invalidFiles = fileArray.filter(file => {
      const extension = '.' + file.name.split('.').pop()?.toLowerCase();
      return !acceptedFileTypes.includes(extension);
    });
    
    if (invalidFiles.length > 0) {
      toast.error(`Tipos de arquivo não permitidos: ${invalidFiles.map(f => f.name).join(', ')}`);
      return;
    }

    // Se temos um measurementId, fazer upload imediatamente
    if (measurementId) {
      try {
        setUploading(true);
        const uploadedAttachments = await measurementService.uploadMeasurementAttachments(
          measurementId, 
          fileArray
        );
        
        const newAttachments = [...attachments, ...uploadedAttachments];
        onAttachmentsChange(newAttachments);
        
        toast.success(`${fileArray.length} arquivo(s) enviado(s) com sucesso`);
      } catch (error) {
        console.error('Erro ao fazer upload:', error);
        toast.error('Erro ao enviar arquivos');
      } finally {
        setUploading(false);
      }
    } else {
      // Modo de criação - apenas adicionar à lista local
      const tempAttachments: MeasurementAttachment[] = fileArray.map((file, index) => ({
        id: Date.now() + index, // ID temporário
        measurement_id: 0, // Será definido após criar a medição
        filename: file.name,
        original_filename: file.name,
        file_path: '', // Será definido no backend
        file_size: file.size,
        content_type: file.type,
        uploaded_at: new Date().toISOString(),
        // Adicionar o arquivo para upload posterior
        _file: file
      } as MeasurementAttachment & { _file: File }));

      const newAttachments = [...attachments, ...tempAttachments];
      onAttachmentsChange(newAttachments);
      
      toast.success(`${fileArray.length} arquivo(s) adicionado(s) para upload`);
    }

    // Limpar input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [attachments, measurementId, maxFiles, maxFileSize, acceptedFileTypes, onAttachmentsChange]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    if (disabled) return;
    
    handleFileSelect(e.dataTransfer.files);
  }, [handleFileSelect, disabled]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) {
      setDragOver(true);
    }
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleDownload = async (attachment: MeasurementAttachment) => {
    if (!measurementId) {
      toast.error('Arquivo ainda não foi enviado');
      return;
    }

    try {
      await measurementService.downloadAttachmentWithName(measurementId, attachment);
      toast.success('Download iniciado');
    } catch (error) {
      console.error('Erro ao fazer download:', error);
      toast.error('Erro ao fazer download do arquivo');
    }
  };

  const handleDelete = async (attachment: MeasurementAttachment) => {
    try {
      // IDs temporários são gerados com Date.now() (> 1 bilhão)
      // IDs reais do banco de dados são sequenciais (1, 2, 3, ...)
      const isRealId = measurementId && attachment.id < 1_000_000_000;

      if (isRealId) {
        await measurementService.deleteMeasurementAttachment(measurementId, attachment.id);
        toast.success('Anexo removido com sucesso');
      }

      const newAttachments = attachments.filter(a => a.id !== attachment.id);
      onAttachmentsChange(newAttachments);
    } catch (error) {
      console.error('Erro ao deletar anexo:', error);
      toast.error('Erro ao remover anexo');
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Paperclip className="w-4 h-4 text-[#485B6B]" />
        <Label className="text-sm font-medium text-[#485B6B]">
          Anexos ({attachments.length}/{maxFiles})
        </Label>
      </div>

      {/* Área de Upload */}
      {!disabled && (
        <div
          className={`
            relative border-2 border-dashed rounded-lg p-6 text-center transition-all duration-200
            ${dragOver 
              ? 'border-[#FD0544] bg-red-50' 
              : 'border-gray-300 hover:border-gray-400'
            }
            ${uploading ? 'opacity-50 pointer-events-none' : 'cursor-pointer'}
          `}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={acceptedFileTypes.join(',')}
            onChange={(e) => handleFileSelect(e.target.files)}
            className="hidden"
            disabled={disabled || uploading}
          />
          
          {uploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="w-8 h-8 text-[#FD0544] animate-spin" />
              <p className="text-sm text-gray-600">Enviando arquivos...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Upload className="w-8 h-8 text-gray-400" />
              <div>
                <p className="text-sm text-gray-600">
                  <span className="font-medium text-[#FD0544]">Clique para enviar</span> ou arraste arquivos aqui
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Máximo {maxFiles} arquivos, {maxFileSize}MB cada
                </p>
                <p className="text-xs text-gray-500">
                  Formatos: {acceptedFileTypes.join(', ')}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Lista de Anexos */}
      {attachments.length > 0 && (
        <div className="space-y-2">
          <AnimatePresence>
            {attachments.map((attachment) => (
         <motion.div
  key={attachment.id}
  initial={{ opacity: 0, y: 10 }}
  animate={{ opacity: 1, y: 0 }}
  exit={{ opacity: 0, y: -10 }}
  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border"
>
  <div className="flex items-center gap-3 flex-1 min-w-0">
    {getFileIcon(attachment.original_filename)}
    <div className="flex-1 min-w-0">
      <p className="text-sm font-medium text-gray-900 truncate">
        {attachment.original_filename}
      </p>
      <div className="flex items-center gap-2 text-xs text-gray-500">
        {attachment.file_size && (
          <span>{formatFileSize(attachment.file_size)}</span>
        )}
        {attachment.content_type && (
          <span>• {attachment.content_type}</span>
        )}
        {!measurementId && (
          <span className="flex items-center gap-1 text-amber-600">
            <AlertCircle className="w-3 h-3" />
            Pendente upload
          </span>
        )}
        {measurementId && attachment.id < 1_000_000_000 && (
          <span className="flex items-center gap-1 text-green-600">
            <CheckCircle className="w-3 h-3" />
            Enviado
          </span>
        )}
      </div>
    </div>
  </div>

  <div className="flex items-center gap-2 ml-4"> {/* Adicionei ml-4 para margem */}
{measurementId && (
  <Button
    variant="outline"
    size="sm"
    onClick={() => handleDownload(attachment)}
    className="h-8 px-2 text-gray-700 hover:text-blue-600 gap-1 flex-shrink-0"
  >
    <Download className="w-3 h-3" />
    <span className="text-xs">Baixar</span>
  </Button>
)}
  
  {!disabled && (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => handleDelete(attachment)}
      className="h-8 w-8 p-0 text-gray-500 hover:text-red-600 flex-shrink-0" /* Adicionei flex-shrink-0 */
      title="Excluir arquivo"
    >
      <Trash2 className="w-4 h-4" />
    </Button>
  )}
</div>
</motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Informações adicionais */}
      {attachments.length === 0 && (
        <div className="text-center py-4">
          <p className="text-sm text-gray-500">Nenhum anexo adicionado</p>
        </div>
      )}
    </div>
  );
}

