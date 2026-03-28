"use client";

import { Badge } from "../ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Send, MoreVertical, Plus, Save, Search, X, Edit2, Trash2, Check, CalendarDays } from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import { toast } from 'sonner';
import { format, isValid, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DateInput } from "@/components/ui/date-input";
import { vehicleService, Vehicle, implementService, ImplementCreate, commentService, Comment, CommentCreate, CommentUpdate } from "@/lib/frota";

interface ImplementToEdit {
  id: number;
  modelo: string;
  montadora: string;
  tipo: string;
  placa: string;
  chassi: string;
  renavam: string;
  ano?: string;
  status_ipva: string;
  status_antt?: string;
  data_vencimento?: string;
  data_vencimento2?: string;
  veiculo?: { placa: string } | string; 
  observacoes?: string;
  status?: string;
}

interface NewImplementPopupProps {
  onClose: () => void;
  implementToEdit?: ImplementToEdit;
}

export function NewImplementPopup({ onClose, implementToEdit }: NewImplementPopupProps) {
  // Parse do campo ano se estiver no formato "2020 - 2023"
  const parseAnoFields = (anoString?: string) => {
    if (!anoString) return { ano: '', ano_ate: '' };
    
    if (anoString.includes(' - ')) {
      const [ano, ano_ate] = anoString.split(' - ');
      return { ano: ano.trim(), ano_ate: ano_ate.trim() };
    } else {
      return { ano: anoString, ano_ate: anoString };
    }
  };

  const { ano, ano_ate } = parseAnoFields(implementToEdit?.ano);

  // Estados para os novos campos
  const [statusIPVA, setStatusIPVA] = useState<string>(implementToEdit?.status_ipva || '');
  const [statusANTT, setStatusANTT] = useState<string>(implementToEdit?.status_antt || '');
  const [dataVencimento, setDataVencimento] = useState(
    implementToEdit?.data_vencimento ? (() => {
      try {
        const date = new Date(implementToEdit.data_vencimento);
        return isValid(date) ? format(date, "yyyy-MM-dd") : "";
      } catch {
        return "";
      }
    })() : ""
  );
  const [dataVencimento2, setDataVencimento2] = useState(
    implementToEdit?.data_vencimento2 ? (() => {
      try {
        const date = new Date(implementToEdit.data_vencimento2);
        return isValid(date) ? format(date, "yyyy-MM-dd") : "";
      } catch {
        return "";
      }
    })() : ""
  );

  const [formData, setFormData] = useState({
    nome_modelo: implementToEdit?.modelo || '',
    montadora: implementToEdit?.montadora || '',
    tipo_implemento: implementToEdit?.tipo || '',
    placa: implementToEdit?.placa || '',
    chassi: implementToEdit?.chassi || '',
    renavam: implementToEdit?.renavam || '', 
    ano: ano,
    ano_ate: ano_ate,
    veiculo: typeof implementToEdit?.veiculo === 'string' ? implementToEdit.veiculo : implementToEdit?.veiculo?.placa || '',
    veiculo_selecionado: typeof implementToEdit?.veiculo === 'object' ? implementToEdit?.veiculo as Vehicle : null as Vehicle | null,
    observacoes: implementToEdit?.observacoes || '',
  });

  const [loading, setLoading] = useState(false);
  const [vehicleSearchValue, setVehicleSearchValue] = useState('');
  const [showVehicleSuggestions, setShowVehicleSuggestions] = useState(false);
  const [filteredVehicles, setFilteredVehicles] = useState<Vehicle[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const vehicleSearchRef = useRef<HTMLDivElement>(null);
  const [newComment, setNewComment] = useState('');
  const [commentsList, setCommentsList] = useState<Comment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingCommentText, setEditingCommentText] = useState('');
  const [showCommentMenu, setShowCommentMenu] = useState<number | null>(null);
  const [chassiError, setChassiError] = useState<string>('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif'
    ];
    
    const validFiles = files.filter(file => {
      if (!allowedTypes.includes(file.type)) {
        toast.error(`Tipo de arquivo não suportado: ${file.name}`);
        return false;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`Arquivo muito grande: ${file.name}`);
        return false;
      }
      return true;
    });
    
    setSelectedFiles(prev => [...prev, ...validFiles]);
    
    if (validFiles.length > 0) {
      toast.success(`${validFiles.length} arquivo(s) anexado(s) com sucesso!`);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    toast.success('Arquivo removido!');
  };

  useEffect(() => {
    const loadVehicles = async () => {
      try {
        const data = await vehicleService.getVehicles({ limit: 100 });
        setVehicles(data);
      } catch (error) {
        console.error('Erro ao carregar veículos:', error);
        toast.error('Erro ao carregar veículos');
      }
    };
    loadVehicles();
  }, []);

  useEffect(() => {
    if (implementToEdit?.id && implementToEdit.veiculo) {
      const vehicle = vehicles.find(v => v.placa === implementToEdit.veiculo);
      if (vehicle) {
        setFormData(prev => ({
          ...prev,
          veiculo: vehicle.placa,
          veiculo_selecionado: vehicle
        }));
      }
    }
  }, [implementToEdit?.id, implementToEdit?.veiculo, vehicles]);

  useEffect(() => {
    const validateChassi = async () => {
      if (implementToEdit?.id) {
        setChassiError('');
        return;
      }

      if (formData.chassi && formData.chassi.length >= 3) {
        try {
          const existingImplements = await implementService.getImplements({ search: formData.chassi });
          const chassiExists = existingImplements.some(imp => imp.chassi === formData.chassi);
          if (chassiExists) {
            setChassiError(`Chassi '${formData.chassi}' já está registrado`);
          } else {
            setChassiError('');
          }
        } catch {
          setChassiError('');
        }
      } else {
        setChassiError('');
      }
    };

    const timeoutId = setTimeout(validateChassi, 500);
    return () => clearTimeout(timeoutId);
  }, [formData.chassi, implementToEdit?.id]);

  useEffect(() => {
    if (implementToEdit?.id) {
      const loadComments = async () => {
        setLoadingComments(true);
        try {
          const data = await commentService.getCommentsByImplement(implementToEdit.id);
          setCommentsList(data);
        } catch (error) {
          console.error('Erro ao carregar comentários:', error);
        } finally {
          setLoadingComments(false);
        }
      };
      loadComments();
    }
  }, [implementToEdit?.id]);

  const searchVehicles = useCallback((query: string) => {
    if (query.length < 2) {
      setFilteredVehicles([]);
      setShowVehicleSuggestions(false);
      return;
    }

    const filtered = vehicles.filter(vehicle =>
      vehicle.placa.toLowerCase().includes(query.toLowerCase()) ||
      vehicle.modelo.toLowerCase().includes(query.toLowerCase()) ||
      vehicle.marca.toLowerCase().includes(query.toLowerCase()) ||
      vehicle.chassi.toLowerCase().includes(query.toLowerCase())
    );

    setFilteredVehicles(filtered);
    setShowVehicleSuggestions(filtered.length > 0);
  }, [vehicles]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      searchVehicles(vehicleSearchValue);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [vehicleSearchValue, searchVehicles]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (vehicleSearchRef.current && !vehicleSearchRef.current.contains(event.target as Node)) {
        setShowVehicleSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!(event.target as Element).closest('.comment-menu')) {
        setShowCommentMenu(null);
      }
    };

    if (showCommentMenu !== null) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showCommentMenu]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { id, value } = e.target;
    
    if (id === 'ano' || id === 'ano_ate') {
      if (id === 'ano' && formData.ano_ate) {
        const anoValue = parseInt(value);
        const anoAteValue = parseInt(formData.ano_ate);
        if (anoValue > anoAteValue) {
          setFormData((prev) => ({ ...prev, ano_ate: value }));
        }
      }
      if (id === 'ano_ate' && formData.ano) {
        const anoValue = parseInt(formData.ano);
        const anoAteValue = parseInt(value);
        if (anoAteValue < anoValue) {
          return;
        }
      }
    }
    
    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  const handleVehicleSelect = (vehicle: Vehicle) => {
    setFormData((prev) => ({ 
      ...prev, 
      veiculo: vehicle.placa,
      veiculo_selecionado: vehicle 
    }));
    setVehicleSearchValue('');
    setShowVehicleSuggestions(false);
  };

  const handleRemoveVehicle = () => {
    setFormData((prev) => ({ 
      ...prev, 
      veiculo: '',
      veiculo_selecionado: null 
    }));
  };

  const handleEditComment = (comment: Comment) => {
    setEditingCommentId(comment.id);
    setEditingCommentText(comment.text);
    setShowCommentMenu(null);
  };

  const handleSaveEditComment = async () => {
    if (!editingCommentText.trim() || !editingCommentId) return;

    try {
      const commentData: CommentUpdate = {
        text: editingCommentText
      };
      
      await commentService.updateComment(editingCommentId, commentData);
      setCommentsList(prev => prev.map(comment => 
        comment.id === editingCommentId ? { ...comment, text: editingCommentText } : comment
      ));
      setEditingCommentId(null);
      setEditingCommentText('');
      toast.success('Comentário atualizado!');
    } catch (error) {
      console.error('Erro ao atualizar comentário:', error);
      toast.error('Erro ao atualizar comentário');
    }
  };

  const handleCancelEdit = () => {
    setEditingCommentId(null);
    setEditingCommentText('');
  };

  const handleDeleteComment = async (commentId: number) => {
    try {
      await commentService.deleteComment(commentId);
      setCommentsList(prev => prev.filter(comment => comment.id !== commentId));
      setShowCommentMenu(null);
      toast.success('Comentário excluído!');
    } catch (error) {
      console.error('Erro ao excluir comentário:', error);
      toast.error('Erro ao excluir comentário');
    }
  };

  const handleAddComment = async () => {
    if (!implementToEdit?.id) {
      toast.error('Salve o implemento primeiro para adicionar comentários');
      return;
    }

    try {
      const commentData: CommentCreate = {
        text: newComment,
        implement_id: implementToEdit.id
      };
      
      const newCommentObj = await commentService.createComment(implementToEdit.id, commentData);
      setCommentsList([newCommentObj, ...commentsList]);
      setNewComment('');
      toast.success('Comentário adicionado!');
    } catch (error) {
      console.error('Erro ao adicionar comentário:', error);
      toast.error('Erro ao adicionar comentário');
    }
  };

  const getIpvaBadgeClass = (ipvaStatus: string) => {
    switch (ipvaStatus) {
      case "Pendente":
        return "bg-[#FFD260] text-[#333333]";
      case "Vencido":
        return "bg-[#FDBFCF] text-[#333333]";
      case "Pago":
        return "bg-[#B7FDAC] text-[#333333]";
      case "Isento":
        return "bg-[#E0E0E0] text-[#333333]";
      case "Parcelado":
        return "bg-[#FFE0B2] text-[#333333]";
      default:
        return "bg-gray-200 text-gray-800";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const requiredFields = [
      { key: 'nome_modelo', label: 'Nome Modelo' },
      { key: 'montadora', label: 'Montadora' },
      { key: 'chassi', label: 'Chassi' },
    ];

    if (!statusIPVA || statusIPVA.trim() === '') {
      toast.error('O campo Status do IPVA é obrigatório');
      return;
    }
    const missingFields = requiredFields.filter(f => !formData[f.key as keyof typeof formData]);
    if (missingFields.length > 0) {
      toast.error(
        'Preencha os campos obrigatórios:\n' +
        missingFields.map(f => `• ${f.label}`).join('\n')
      );
      return;
    }

    setLoading(true);

    try {
      let anoCompleto = formData.ano || '';
      if (formData.ano && formData.ano_ate && formData.ano !== formData.ano_ate) {
        anoCompleto = `${formData.ano} - ${formData.ano_ate}`;
      }

      const implementData: ImplementCreate = {
        modelo: formData.nome_modelo,
        montadora: formData.montadora,
        tipo: formData.tipo_implemento,
        placa: formData.placa,
        chassi: formData.chassi,
        renavam: formData.renavam || undefined, 
        ano: anoCompleto || undefined,
        status_ipva: statusIPVA,
        status_antt: statusANTT || undefined,
        data_vencimento: dataVencimento || undefined,
        data_vencimento2: dataVencimento2 || undefined,
        veiculo_id: formData.veiculo_selecionado?.id || undefined,
        observacoes: formData.observacoes || undefined,
        status: 'Ativo'
      };

      let savedImplementId: number;

      if (implementToEdit?.id) {
        await implementService.updateImplement(implementToEdit.id, implementData);
        savedImplementId = implementToEdit.id;
        toast.success('Implemento atualizado com sucesso!');
      } else {
        try {
          const existingImplements = await implementService.getImplements({ search: formData.chassi });
          const chassiExists = existingImplements.some(imp => imp.chassi === formData.chassi);
          if (chassiExists) {
            toast.error(`Chassi '${formData.chassi}' já está registrado. Use um chassi único.`);
            setLoading(false);
            return;
          }
        } catch (searchError) {
          console.warn('Erro ao verificar chassi existente:', searchError);
        }

        const newImplement = await implementService.createImplement(implementData);
        savedImplementId = newImplement.id;
        toast.success('Implemento cadastrado com sucesso!');
      }

      if (selectedFiles.length > 0) {
        try {
          await implementService.uploadAttachments(savedImplementId, selectedFiles);
          toast.success(`✓ ${selectedFiles.length} arquivo(s) anexado(s) com sucesso!`);
        } catch (error) {
          console.error('Erro no upload:', error);
          toast.error('Implemento salvo, mas houve erro no upload dos arquivos');
        }
      }
      
      onClose();
    } catch (error: unknown) {
      console.error('Erro ao salvar implemento:', error);
      const err = error as { response?: { data?: { detail?: string } } };
      const errorMessage = err?.response?.data?.detail || 'Erro ao salvar implemento. Tente novamente.';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-4"
      onClick={handleOverlayClick}
    >
      <Card className="bg-white rounded-2xl w-full max-w-6xl max-h-[90vh] flex flex-col shadow-xl">
        {/* Header */}
        <div className="flex justify-between items-center px-8 py-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">
            {implementToEdit ? 'Editar Implemento' : 'Cadastro de Implemento'}
          </h2>
          <button
            className="text-gray-400 hover:text-gray-700 text-2xl"
            type="button"
            onClick={onClose}
            aria-label="Fechar"
          >
            ×
          </button>
        </div>

        {/* DESKTOP */}
        <CardContent className="hidden md:grid flex-1 md:grid-cols-5 gap-6 px-8 py-6 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent hover:scrollbar-thumb-gray-400">
          {/* Left Section - Form */}
          <form onSubmit={handleSubmit} className="md:col-span-3 flex flex-col gap-6">
            {/* Primeira linha - Nome Modelo, Montadora, Tipo */}
            <div className="grid md:grid-cols-3 gap-6">
              <div className="flex flex-col gap-1">
                <Label htmlFor="nome_modelo" className="text-sm font-semibold text-gray-700">
                  Nome Modelo
                </Label>
                <Input
                  id="nome_modelo"
                  placeholder="Ex: Carreta 3 Eixos"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                  value={formData.nome_modelo}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="montadora" className="text-sm font-semibold text-gray-700">
                  Montadora
                </Label>
                <Input
                  id="montadora"
                  placeholder="Ex: Volvo"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                  value={formData.montadora}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="tipo_implemento" className="text-sm font-semibold text-gray-700">
                  Tipo Implemento
                </Label>
                <Input
                  id="tipo_implemento"
                  placeholder="Ex: Graneleiro"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                  value={formData.tipo_implemento}
                  onChange={handleChange}
                />
              </div>
            </div>

            {/* Segunda linha - Placa e Chassi */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="flex flex-col gap-1">
                <Label htmlFor="placa" className="text-sm font-semibold text-gray-700">
                  Placa
                </Label>
                <Input
                  id="placa"
                  placeholder="Ex: ABC1D23"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                  value={formData.placa}
                  onChange={handleChange}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="chassi" className="text-sm font-semibold text-gray-700">
                  Chassi
                </Label>
                <Input
                  id="chassi"
                  placeholder="Ex: 9BWZZZ377VT123456"
                  className={`bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400 ${chassiError ? 'border-red-500' : ''}`}
                  value={formData.chassi}
                  onChange={handleChange}
                  required
                />
                {chassiError && (
                  <p className="text-red-500 text-xs mt-1">{chassiError}</p>
                )}
              </div>
            </div>

            {/* Terceira linha - Renavam e Ano */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="flex flex-col gap-1">
                <Label htmlFor="renavam" className="text-sm font-semibold text-gray-700">
                  Renavam
                </Label>
                <Input
                  id="renavam"
                  value={formData.renavam}
                  onChange={handleChange}
                  placeholder="Digite o Renavam"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="ano" className="text-sm font-semibold text-gray-700">
                  Ano
                </Label>
                <Input
                  id="ano"
                  type="number"
                  placeholder="2024"
                  className="bg-gray-100 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400"
                  value={formData.ano}
                  onChange={handleChange}
                  min="1900"
                  max={new Date().getFullYear()}
                />
              </div>
            </div>

            {/* Seção IPVA */}
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="ipva" className="text-sm mb-2 font-semibold text-gray-700">
                  Status do IPVA 
                </Label>
                <Select value={statusIPVA} onValueChange={setStatusIPVA}>
                  <SelectTrigger
                    id="ipva"
                    className="bg-gray-100 w-full border-[1px] text-base py-6 px-4 rounded-xl placeholder:text-gray-400"
                  >
                    <SelectValue placeholder="Selecione o status do IPVA" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="Pago">Pago</SelectItem>
                    <SelectItem value="Pendente">Pendente</SelectItem>
                    <SelectItem value="Isento">Isento</SelectItem>
                    <SelectItem value="Parcelado">Parcelado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <DateInput
                  id="data-vencimento-ipva-implemento"
                  label="Data de vencimento"
                  value={dataVencimento}
                  onChange={(value) => setDataVencimento(value)}
                  placeholder="Selecione a data de vencimento"
                  className="w-full"
                />
              </div>
            </div>

            {/* Seção ANTT */}
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="antt" className="text-sm mb-2 font-semibold text-gray-700">
                  Status do ANTT
                </Label>
                <Select value={statusANTT} onValueChange={setStatusANTT}>
                  <SelectTrigger
                    id="antt"
                    className="bg-gray-100 w-full border-[1px] text-base py-6 px-4 rounded-xl placeholder:text-gray-400"
                  >
                    <SelectValue placeholder="Selecione o status do ANTT" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="Pago">Pago</SelectItem>
                    <SelectItem value="Pendente">Pendente</SelectItem>
                    <SelectItem value="Isento">Isento</SelectItem>
                    <SelectItem value="Parcelado">Parcelado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <DateInput
                  id="data-vencimento-antt-implemento"
                  label="Data de vencimento"
                  value={dataVencimento2}
                  onChange={(value) => setDataVencimento2(value)}
                  placeholder="Selecione a data de vencimento"
                  className="w-full"
                />
              </div>
            </div>

            {/* Veículo Associado */}
            <div className="flex flex-col gap-1">
              <Label htmlFor="veiculo" className="text-sm font-semibold text-gray-700">
                Veículo Associado
              </Label>
              <div className="relative" ref={vehicleSearchRef}>
                <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
                <Input
                  id="veiculo"
                  placeholder="Pesquisar veículo..."
                  className="pl-10 bg-gray-100 border-none text-base px-8 py-6 rounded-xl placeholder:text-gray-400"
                  value={vehicleSearchValue}
                  onChange={(e) => setVehicleSearchValue(e.target.value)}
                />
                
                {showVehicleSuggestions && (
                  <div className="absolute top-full left-0 right-0 z-50 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto mt-1">
                    {filteredVehicles.map((vehicle, index) => (
                      <button
                        key={index}
                        onClick={() => handleVehicleSelect(vehicle)}
                        className="w-full text-left p-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors cursor-pointer"
                      >
                        <div className="flex items-start gap-2">
                          <div className="flex-1">
                            <p className="text-sm text-gray-900 font-medium">
                              {vehicle.placa} - {vehicle.modelo}
                            </p>
                            <p className="text-xs text-gray-500">
                              {vehicle.marca} • Chassi: {vehicle.chassi}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge
                                className={`rounded-sm text-xs font-medium py-0.5 px-2 h-auto ${getIpvaBadgeClass(
                                  vehicle.status_ipva
                                )}`}
                              >
                                {vehicle.status_ipva}
                              </Badge>
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                vehicle.status === 'Ativo' 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-gray-100 text-gray-800'
                              }`}>
                                {vehicle.status}
                              </span>
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              
              {formData.veiculo_selecionado && (
                <div className="bg-[#485B6B] text-white rounded-xl px-4 py-3 flex items-center justify-between mt-2">
                  <div>
                    <span className="font-semibold">{formData.veiculo_selecionado.placa}</span>
                  </div>
                  <button 
                    type="button" 
                    className="text-white hover:text-gray-200"
                    onClick={handleRemoveVehicle}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>

            {/* Anexos e Observações */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Anexos */}
              <div>
                <Label className="text-sm font-semibold text-gray-700 mb-2 block">
                  Anexos
                </Label>
                <div className="h-32 flex flex-col">
                  <label
                    htmlFor="anexos-input"
                    className="flex items-center w-full p-4 border-2 border-[#FFDAE3] rounded-lg cursor-pointer bg-white hover:bg-[#FFDAE3]/20 text-[#FD0544] text-base font-medium gap-2 mb-3"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Anexar documentos</span>
                  </label>
                  <Input
                    id="anexos-input"
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleFileChange}
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
                  />
                  
                 {selectedFiles.length > 0 && (
                    <div className="flex-1 space-y-2 overflow-y-auto">
                      <div className="text-sm text-gray-600 font-medium">
                        Arquivos ({selectedFiles.length}):
                      </div>
                      {selectedFiles.map((file, index) => (
                        <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded-lg">
                          <span className="text-sm text-gray-700 truncate flex-1">
                            {file.name}
                          </span>
                          <span className="text-xs text-gray-500 mx-2">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </span>
                          <button
                            type="button"
                            onClick={() => removeFile(index)}
                            className="text-red-500 hover:text-red-700 p-1"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Observações Gerais */}
              <div>
                <Label htmlFor="observacoes" className="text-sm font-semibold text-gray-700">
                  Observações Gerais
                </Label>
                <Textarea
                  id="observacoes"
                  placeholder="Assunto..."
                  className="bg-gray-100 w-full h-32 border-none text-base px-4 py-6 rounded-xl placeholder:text-gray-400 resize-none"
                  value={formData.observacoes}
                  onChange={handleChange}
                />
              </div>
            </div>
          </form>

          {/* Right Section - Comments */}
          <div className="md:col-span-2 space-y-4 flex flex-row">
            <div className="border-none bg-gray-200 w-px h-full flex mr-4"></div>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-700 text-lg mb-4">
                Comentários
              </h3>
              
              <div className="flex-1 space-y-3 overflow-y-auto mb-4 max-h-60">
                {loadingComments ? (
                  <p className="text-center py-4">Carregando comentários...</p>
                ) : commentsList.length === 0 ? (
                  <p className="text-center py-4 text-gray-500">
                    {implementToEdit?.id ? 'Nenhum comentário encontrado.' : 'Salve o implemento primeiro para adicionar comentários'}
                  </p>
                ) : (
                  commentsList.map((comment, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <Avatar className="h-8 w-8 bg-red-500">
                        <AvatarImage src="" />
                        <AvatarFallback className="text-white text-xs">
                          {comment.user?.name?.substring(0, 2).toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <span className="text-sm font-semibold text-gray-900">
                              {comment.user?.name || 'Usuário'}
                            </span>
                            <span className="text-xs text-gray-500 ml-2">
                              {new Date(comment.created_at).toLocaleString('pt-BR')}
                            </span>
                            {editingCommentId === comment.id ? (
                              <div className="mt-2 flex items-center gap-2">
                                <Input
                                  value={editingCommentText}
                                  onChange={(e) => setEditingCommentText(e.target.value)}
                                  className="text-sm"
                                  onKeyPress={(e) => e.key === 'Enter' && handleSaveEditComment()}
                                />
                                <Button size="sm" onClick={handleSaveEditComment} className="h-8 w-8 p-0">
                                  <Check className="w-4 h-4" />
                                </Button>
                                <Button size="sm" variant="ghost" onClick={handleCancelEdit} className="h-8 w-8 p-0">
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            ) : (
                              <p className="text-sm text-gray-700 mt-1">
                                {comment.text}
                              </p>
                            )}
                          </div>
                          <div className="relative comment-menu">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 -mt-1"
                              onClick={() => setShowCommentMenu(showCommentMenu === comment.id ? null : comment.id)}
                            >
                              <MoreVertical className="w-4 h-4 text-gray-400" />
                            </Button>
                            {showCommentMenu === comment.id && (
                              <div className="absolute right-0 top-8 bg-white border border-gray-200 rounded-lg shadow-lg z-50 py-1 min-w-[120px]">
                                <button
                                  onClick={() => handleEditComment(comment)}
                                  className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left"
                                >
                                  <Edit2 className="w-4 h-4" />
                                  Editar
                                </button>
                                <button
                                  onClick={() => handleDeleteComment(comment.id)}
                                  className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 w-full text-left"
                                >
                                  <Trash2 className="w-4 h-4" />
                                  Excluir
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {implementToEdit?.id && (
                <div className="relative">
                  <Input
                    placeholder="Adicionar comentário..."
                    className="pr-10"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleAddComment()}
                  />
                  <Button
                    size="icon"
                    type="button"
                    onClick={handleAddComment}
                    className="absolute right-1 top-1/2 -translate-y-1/2 bg-[#FD0544] hover:bg-[#FD0544]/90 text-white h-8 w-8 rounded"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardContent>

        {/* MOBILE */}
        <CardContent className="flex md:hidden flex-1 flex-col gap-6 p-4 overflow-y-auto scrollbar-hide">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="nome_modelo" className="text-sm font-semibold text-gray-700">Nome Modelo</Label>
              <Input 
                id="nome_modelo" 
                placeholder="Ex: Carreta 3 Eixos" 
                className="bg-gray-100 border-none text-base px-4 py-3 rounded-lg placeholder:text-gray-400"
                value={formData.nome_modelo}
                onChange={handleChange}
              />
            </div>
            <div>
              <Label htmlFor="montadora" className="text-sm font-semibold text-gray-700">Montadora</Label>
              <Input 
                id="montadora" 
                placeholder="Ex: Volvo" 
                className="bg-gray-100 border-none text-base px-4 py-3 rounded-lg placeholder:text-gray-400"
                value={formData.montadora}
                onChange={handleChange}
              />
            </div>
            <div>
              <Label htmlFor="tipo_implemento" className="text-sm font-semibold text-gray-700">Tipo Implemento</Label>
              <Input 
                id="tipo_implemento" 
                placeholder="Ex: Graneleiro" 
                className="bg-gray-100 border-none text-base px-4 py-3 rounded-lg placeholder:text-gray-400"
                value={formData.tipo_implemento}
                onChange={handleChange}
              />
            </div>
            <div>
              <Label htmlFor="placa" className="text-sm font-semibold text-gray-700">Placa</Label>
              <Input 
                id="placa" 
                placeholder="Ex: ABC1D23" 
                className="bg-gray-100 border-none text-base px-4 py-3 rounded-lg placeholder:text-gray-400"
                value={formData.placa}
                onChange={handleChange}
              />
            </div>
            <div>
              <Label htmlFor="chassi" className="text-sm font-semibold text-gray-700">Chassi</Label>
              <Input 
                id="chassi" 
                placeholder="Ex: 9BWZZZ377VT123456" 
                className={`bg-gray-100 border-none text-base px-4 py-3 rounded-lg placeholder:text-gray-400 ${chassiError ? 'border-red-500' : ''}`} 
                value={formData.chassi}
                onChange={handleChange}
              />
              {chassiError && (
                <p className="text-red-500 text-xs mt-1">{chassiError}</p>
              )}
            </div>
            <div>
              <Label htmlFor="renavam" className="text-sm font-semibold text-gray-700">Renavam</Label>
              <Input 
                id="renavam" 
                placeholder="Digite o Renavam" 
                className="bg-gray-100 border-none text-base px-4 py-3 rounded-lg placeholder:text-gray-400"
                value={formData.renavam}
                onChange={handleChange}
              />
            </div>
            <div>
              <Label htmlFor="ano" className="text-sm font-semibold text-gray-700">Ano</Label>
              <Input 
                id="ano" 
                type="number" 
                placeholder="2024" 
                className="bg-gray-100 border-none text-base px-4 py-3 rounded-lg placeholder:text-gray-400"
                value={formData.ano}
                onChange={handleChange}
                min="1900"
                max={new Date().getFullYear()}
              />
            </div>

            {/* Seção IPVA - Mobile */}
            <div>
              <Label htmlFor="ipva" className="text-sm font-semibold text-gray-700">Status do IPVA</Label>
              <Select value={statusIPVA} onValueChange={setStatusIPVA}>
                <SelectTrigger 
                  id="ipva" 
                  className="bg-gray-100 border-none text-base px-4 py-3 rounded-lg"
                >
                  <SelectValue placeholder="Status IPVA" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Pago">Pago</SelectItem>
                  <SelectItem value="Pendente">Pendente</SelectItem>
                  <SelectItem value="Isento">Isento</SelectItem>
                  <SelectItem value="Parcelado">Parcelado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-sm font-semibold text-gray-700">Data vencimento IPVA</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="bg-gray-100 w-full border-none text-base py-3 px-4 rounded-lg justify-start">
                    {(dataVencimento && isValid(parseISO(dataVencimento))) ? format(parseISO(dataVencimento), "dd/MM/yyyy") : "Selecione"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar 
                    mode="single" 
                    selected={dataVencimento ? parseISO(dataVencimento) : undefined} 
                    onSelect={(date) => setDataVencimento(date ? format(date, 'yyyy-MM-dd') : '')} 
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Seção ANTT - Mobile */}
            <div>
              <Label htmlFor="antt" className="text-sm font-semibold text-gray-700">Status do ANTT</Label>
              <Select value={statusANTT} onValueChange={setStatusANTT}>
                <SelectTrigger id="antt" className="bg-gray-100 border-none text-base px-4 py-3 rounded-lg">
                  <SelectValue placeholder="Status ANTT" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Pago">Pago</SelectItem>
                  <SelectItem value="Pendente">Pendente</SelectItem>
                  <SelectItem value="Isento">Isento</SelectItem>
                  <SelectItem value="Parcelado">Parcelado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-sm font-semibold text-gray-700">Data vencimento ANTT</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="bg-gray-100 w-full border-none text-base py-3 px-4 rounded-lg justify-start">
                    {(dataVencimento2 && isValid(parseISO(dataVencimento2))) ? format(parseISO(dataVencimento2), "dd/MM/yyyy") : "Selecione"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar 
                    mode="single" 
                    selected={dataVencimento2 ? parseISO(dataVencimento2) : undefined} 
                    onSelect={(date) => setDataVencimento2(date ? format(date, 'yyyy-MM-dd') : '')} 
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <Label htmlFor="veiculo" className="text-sm font-semibold text-gray-700">Veículo Associado</Label>
              <Input 
                id="veiculo" 
                placeholder="Pesquisar veículo..." 
                className="bg-gray-100 border-none text-base px-4 py-3 rounded-lg placeholder:text-gray-400"
                value={vehicleSearchValue}
                onChange={(e) => setVehicleSearchValue(e.target.value)}
              />
              {formData.veiculo_selecionado && (
                <div className="bg-[#485B6B] text-white rounded-2xl px-4 py-3 flex items-center justify-between mt-2">
                  <div>
                    <span className="font-semibold">{formData.veiculo_selecionado.placa}</span>
                  </div>
                  <button type="button" className="text-white hover:text-gray-200" onClick={handleRemoveVehicle}>
                    <X className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>
            <div>
              <Label className="block mb-2">Anexos</Label>
              <label htmlFor="anexos-input" className="inline-flex items-center px-4 py-2 border border-[#FD0544] rounded-2xl cursor-pointer bg-white hover:bg-red-50 text-[#FD0544] text-sm font-medium gap-2">
                <Plus className="w-4 h-4" />
                <span>Anexar documentos</span>
              </label>
              <Input id="anexos-input" type="file" multiple className="hidden" onChange={handleFileChange} />
            </div>
            <div>
              <Label htmlFor="observacoes" className="text-sm font-semibold text-gray-700">Observações</Label>
              <Textarea 
                id="observacoes" 
                placeholder="Digite aqui..." 
                className="bg-gray-100 border-none text-base px-4 py-3 rounded-lg placeholder:text-gray-400 resize-none"
                value={formData.observacoes}
                onChange={handleChange}
              />
            </div>
          </form>

          {/* Comentários - Mobile */}
          <div className="flex flex-col gap-3 mt-4">
            <h3 className="font-medium text-gray-700 text-base mb-2">Comentários</h3>
            <div className="flex-1 space-y-3 overflow-y-auto mb-4 max-h-40">
              {loadingComments ? (
                <p className="text-center py-4">Carregando comentários...</p>
              ) : commentsList.length === 0 ? (
                <p className="text-center py-4 text-gray-500">Nenhum comentário encontrado.</p>
              ) : (
                commentsList.map((comment, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <Avatar className="h-8 w-8 bg-red-500">
                      <AvatarImage src="" />
                      <AvatarFallback className="text-white text-xs">
                        {comment.user?.name?.substring(0, 2).toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <span className="text-sm font-semibold text-gray-900">
                            {comment.user?.name || 'Usuário'}
                          </span>
                          <span className="text-xs text-gray-500 ml-2">
                            {new Date(comment.created_at).toLocaleString('pt-BR')}
                          </span>
                          {editingCommentId === comment.id ? (
                            <div className="mt-2 flex items-center gap-2">
                              <Input
                                value={editingCommentText}
                                onChange={(e) => setEditingCommentText(e.target.value)}
                                className="text-sm"
                                onKeyPress={(e) => e.key === 'Enter' && handleSaveEditComment()}
                              />
                              <Button size="sm" onClick={handleSaveEditComment} className="h-8 w-8 p-0">
                                <Check className="w-4 h-4" />
                              </Button>
                              <Button size="sm" variant="ghost" onClick={handleCancelEdit} className="h-8 w-8 p-0">
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          ) : (
                            <p className="text-sm text-gray-700 mt-1">
                              {comment.text}
                            </p>
                          )}
                        </div>
                        <div className="relative comment-menu">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 -mt-1"
                            onClick={() => setShowCommentMenu(showCommentMenu === comment.id ? null : comment.id)}
                          >
                            <MoreVertical className="w-4 h-4 text-gray-400" />
                          </Button>
                          {showCommentMenu === comment.id && (
                            <div className="absolute right-0 top-8 bg-white border border-gray-200 rounded-lg shadow-lg z-50 py-1 min-w-[120px]">
                              <button
                                onClick={() => handleEditComment(comment)}
                                className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left"
                              >
                                <Edit2 className="w-4 h-4" />
                                Editar
                              </button>
                              <button
                                onClick={() => handleDeleteComment(comment.id)}
                                className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 w-full text-left"
                              >
                                <Trash2 className="w-4 h-4" />
                                Excluir
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="relative">
              <Input
                placeholder="Adicionar comentário..."
                className="pr-10"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddComment()}
              />
              <Button
                size="icon"
                type="button"
                onClick={handleAddComment}
                className="absolute right-1 top-1/2 -translate-y-1/2 bg-[#FD0544] hover:bg-[#FD0544]/90 text-white h-8 w-8 rounded"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>

        {/* Footer com botões */}
        <div className="flex justify-end items-center px-8 py-6 border-t border-gray-200 gap-4 bg-gray-50 rounded-b-2xl">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            className="text-base font-semibold px-6 py-2"
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            onClick={handleSubmit}
            disabled={loading}
            className="bg-[#FD0544] text-white hover:bg-[#FD0544]/90 text-base font-semibold px-6 py-2 flex items-center gap-2 rounded-lg shadow-md"
          >
            <Save className="w-4 h-4" />
            {loading ? "Salvando..." : (implementToEdit ? "Salvar" : "Salvar")}
          </Button>
        </div>
      </Card>
    </div>
  );
}