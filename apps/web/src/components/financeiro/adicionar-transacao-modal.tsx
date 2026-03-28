"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Save, X, Upload, Plus, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { financeiroService } from "@/lib/api";
import { costCenterService, bankAccountService, CostCenter, BankAccount } from "@/lib/parametros";
import { transactionAttachmentsService } from "@/lib/dashboard";
import { toast } from "sonner";

interface AdicionarTransacaoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  defaultTransactionType?: "Despesa" | "Receita";
  editingTransaction?: {
    id: number;
    transaction_type: string;
    category: string;
    amount: number;
    description: string;
    date: string;
    status?: string;
    payment_method?: string;
    reference_number?: string;
    cost_center_id?: number;
    bank_account_id?: number;
    original_data?: any;
  };
}

interface TransactionForm {
  transaction_type: string;
  category: string;
  amount: string;
  description: string;
  date: string;
  status: string;
  payment_method?: string;
  reference_number?: string;
  cost_center_id?: string;
  bank_account_id?: string;
}

interface PaymentMethod {
  id: number;
  name: string;
  type: string;
  description?: string;
}

interface Category {
  id: number;
  name: string;
  description?: string;
  color?: string;
  is_active: boolean;
}

interface Attachment {
  id?: number;
  transaction_id?: number;
  filename: string;
  original_filename: string;
  file_path?: string;
  file_size?: number;
  content_type?: string;
  uploaded_at?: string;
  file?: File;
  name?: string;
  size?: number;
  type?: string;
}

interface Installment {
  id: string;
  amount: string;
  date: string;
}

export default function AdicionarTransacaoModal({
  isOpen,
  onClose,
  onSuccess,
  defaultTransactionType = "Despesa",
  editingTransaction,
}: AdicionarTransacaoModalProps) {
  if (!isOpen) return null;
  const [loading, setLoading] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);

  // Estados para parcelamento
  const [isInstallment, setIsInstallment] = useState(false);
  const [installments, setInstallments] = useState<Installment[]>([
    { id: '1', amount: '', date: '' }
  ]);

  // Estados para recorrência
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceMonths, setRecurrenceMonths] = useState<string>('');

  const [formData, setFormData] = useState<TransactionForm>({
    transaction_type: defaultTransactionType,
    category: "",
    amount: "",
    description: "",
    date: new Date().toISOString().split("T")[0],
    status: "Em Aberto",
    payment_method: "",
    reference_number: "",
    cost_center_id: "",
    bank_account_id: "",
  });

  // Função para carregar anexos existentes
const loadExistingAttachments = async (transactionId: number) => {
  try {
      const existingAttachments = await transactionAttachmentsService.getAttachments(transactionId);
      setAttachments(existingAttachments.map(att => ({
      id: att.id,
      transaction_id: att.transaction_id,
      filename: att.filename,
      original_filename: att.original_filename,
      file_path: att.file_path,
      file_size: att.file_size,
      content_type: att.content_type,
      uploaded_at: att.uploaded_at,
      name: att.original_filename || att.filename,
      size: att.file_size,
    })));
  } catch (error) {
    console.error("Erro ao carregar anexos existentes:", error);
    // Não mostrar erro para o usuário, pois pode ser que não haja anexos
  }
};

  // Preencher dados quando está editando
  useEffect(() => {
    if (editingTransaction) {
      // Formatar valor sem símbolo de moeda para edição
      const formattedAmount =
        typeof editingTransaction.amount === "number"
          ? editingTransaction.amount.toLocaleString("pt-BR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })
          : String(editingTransaction.amount);

      console.log("editingTransaction", editingTransaction);

      setFormData({
        transaction_type:
          editingTransaction.transaction_type || defaultTransactionType || "",
         category: editingTransaction.category || "",
        amount: formattedAmount,
        description: editingTransaction.description || "",
        date: editingTransaction.date
          ? new Date(editingTransaction.date).toISOString().split("T")[0]
          : new Date().toISOString().split("T")[0],
        status: editingTransaction.status || "Em Aberto",
        payment_method: editingTransaction.payment_method || "",
        reference_number: editingTransaction.reference_number || "",
        cost_center_id: editingTransaction.cost_center_id?.toString() || "",
        bank_account_id: editingTransaction.bank_account_id?.toString() || "",
      });

      // Carregar anexos existentes se estiver editando
      if (editingTransaction.id > 0) {
        loadExistingAttachments(editingTransaction.id);
      }

      // Preencher dados de parcelamento e recorrência se existirem em original_data
      if (editingTransaction.original_data?.is_installment) {
        setIsInstallment(true);
        setInstallments(editingTransaction.original_data.installments.map((inst: any) => ({
          id: inst.id.toString(),
          amount: inst.amount.toLocaleString("pt-BR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
          date: new Date(inst.due_date).toISOString().split("T")[0],
        })));
      }

      if (editingTransaction.original_data?.is_recurring) {
        setIsRecurring(true);
        setRecurrenceMonths(editingTransaction.original_data.recurrence_months.toString());
      }
    } else {
      // Se não está editando, limpar anexos
      setAttachments([]);
    }
  }, [editingTransaction, isOpen, defaultTransactionType]);

  // Carregar métodos de pagamento, categorias, centros de custo e contas bancárias
  useEffect(() => {
    const loadData = async () => {
      try {
        const [methods, cats, costCentersData, bankAccountsData] = await Promise.all([
          financeiroService.getPaymentMethods(),
          financeiroService.getCategories(),
          costCenterService.getCostCenters({ is_active: true }),
          bankAccountService.getBankAccounts({ is_active: true }),
        ]);

        setPaymentMethods(
          methods.map((method) => ({
            id: method.id,
            name: method.name,
            type: method.type,
            description: method.description,
          }))
        );

        // Filtrar categorias ativas ou usar categorias padrão se não houver nenhuma
        const activeCategories = cats.filter((cat: Category) => cat.is_active);
        setCategories(
          activeCategories.length > 0
            ? activeCategories
            : [
              { id: 1, name: "Combustível", is_active: true },
              { id: 2, name: "Manutenção", is_active: true },
              { id: 3, name: "Salários", is_active: true },
              { id: 4, name: "Impostos", is_active: true },
              { id: 5, name: "Seguro", is_active: true },
              { id: 6, name: "Licenciamento", is_active: true },
              { id: 7, name: "Material de Escritório", is_active: true },
              { id: 8, name: "Telefone/Internet", is_active: true },
              { id: 9, name: "Energia Elétrica", is_active: true },
              { id: 10, name: "Aluguel", is_active: true },
              { id: 11, name: "Transporte", is_active: true },
              { id: 12, name: "Consultoria", is_active: true },
              { id: 13, name: "Outros", is_active: true },
            ]
        );

        setCostCenters(costCentersData);
        setBankAccounts(bankAccountsData);

        if (editingTransaction) {
          setFormData((prev) => ({
            ...prev,
            category: editingTransaction.category || "",
            payment_method: editingTransaction.payment_method || "",
            cost_center_id: editingTransaction.cost_center_id?.toString() || "",
            bank_account_id: editingTransaction.bank_account_id?.toString() || "",
          }));
        }
      } catch (error) {
        console.error("Erro ao carregar dados:", error);
        // Em caso de erro, usar categorias padrão
        setCategories([
          { id: 1, name: "Combustível", is_active: true },
          { id: 2, name: "Manutenção", is_active: true },
          { id: 3, name: "Salários", is_active: true },
          { id: 4, name: "Impostos", is_active: true },
          { id: 5, name: "Seguro", is_active: true },
          { id: 6, name: "Licenciamento", is_active: true },
          { id: 7, name: "Material de Escritório", is_active: true },
          { id: 8, name: "Telefone/Internet", is_active: true },
          { id: 9, name: "Energia Elétrica", is_active: true },
          { id: 10, name: "Aluguel", is_active: true },
          { id: 11, name: "Transporte", is_active: true },
          { id: 12, name: "Consultoria", is_active: true },
          { id: 13, name: "Outros", is_active: true },
        ]);
      }
    };

    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  const handleInputChange = (field: keyof TransactionForm, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleAmountChange = (value: string) => {
    // Formatar valor como moeda
    const numericValue = value.replace(/\D/g, "");
    if (numericValue) {
      const formatted = (parseInt(numericValue) / 100).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      });
      setFormData((prev) => ({ ...prev, amount: formatted }));
    } else {
      setFormData((prev) => ({ ...prev, amount: "" }));
    }
  };

  // Funções para gerenciar parcelamento
  const handleInstallmentToggle = (checked: boolean) => {
    setIsInstallment(checked);
    if (checked) {
      // Quando ativar parcelamento, criar 2 parcelas iniciais
      setInstallments([
        { id: '1', amount: '', date: '' },
        { id: '2', amount: '', date: '' }
      ]);
    } else {
      // Quando desativar, limpar parcelas
      setInstallments([{ id: '1', amount: '', date: '' }]);
    }
  };

  const addInstallment = () => {
    const newId = (installments.length + 1).toString();
    setInstallments([...installments, { id: newId, amount: '', date: '' }]);
  };

  const removeInstallment = (id: string) => {
    if (installments.length > 1) {
      setInstallments(installments.filter(inst => inst.id !== id));
    }
  };

  const updateInstallment = (id: string, field: 'amount' | 'date', value: string) => {
    setInstallments(installments.map(inst =>
      inst.id === id ? { ...inst, [field]: value } : inst
    ));
  };

  const formatInstallmentAmount = (id: string, value: string) => {
    const numericValue = value.replace(/\D/g, "");
    if (numericValue) {
      const formatted = (parseInt(numericValue) / 100).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      });
      updateInstallment(id, 'amount', formatted);
    } else {
      updateInstallment(id, 'amount', '');
    }
  };

  const distributeAmountEqually = () => {
    if (!formData.amount || installments.length === 0) return;

    const totalAmount = parseFloat(formData.amount.replace(/[^\d,]/g, "").replace(",", "."));
    const amountPerInstallment = totalAmount / installments.length;

    const formattedAmount = amountPerInstallment.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });

    setInstallments(installments.map(inst => ({
      ...inst,
      amount: formattedAmount
    })));
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      const newAttachments: Attachment[] = Array.from(files).map((file) => ({
        file,
        filename: file.name,
        original_filename: file.name,
        name: file.name, 
        size: file.size, 
        type: file.type, 
      }));
      setAttachments((prev) => [...prev, ...newAttachments]);
    }
    event.target.value = "";
  };

const removeAttachment = async (index: number) => {
  try {
    const attachment = attachments[index];
    
    if (!attachment) {
      toast.error("Anexo não encontrado");
      return;
    }

    if (attachment.id) {
      try {
        await transactionAttachmentsService.deleteAttachment(attachment.id);
      } catch (error: any) {
        if (error.response?.status !== 404) {
          throw error; 
        }
       
      }
    }

    setAttachments((prev) => prev.filter((_, i) => i !== index));
    toast.success("Anexo removido com sucesso!");

  } catch (error: any) {
    if (error.response?.status !== 404) {
      console.error("Erro ao remover anexo:", error);
      toast.error("Erro ao remover anexo");
    }
  }
};

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const handleSave = async () => {
    try {
      setLoading(true);

      if (
        !formData.transaction_type ||
        !formData.category ||
        !formData.amount ||
        !formData.description
      ) {
        toast.error("Por favor, preencha todos os campos obrigatórios");
        return;
      }

      // Validações específicas para parcelamento
      if (isInstallment) {
        // Verificar se todas as parcelas têm valor e data
        const invalidInstallments = installments.filter(inst => !inst.amount || !inst.date);
        if (invalidInstallments.length > 0) {
          toast.error("Por favor, preencha o valor e data de todas as parcelas");
          return;
        }

        // Verificar se a soma das parcelas bate com o valor total
        const totalInstallments = installments.reduce((sum, inst) => {
          const amount = parseFloat(inst.amount.replace(/[^\d,]/g, "").replace(",", "."));
          return sum + amount;
        }, 0);

        const totalAmount = parseFloat(formData.amount.replace(/[^\d,]/g, "").replace(",", "."));

        if (Math.abs(totalInstallments - totalAmount) > 0.01) {
          toast.error("A soma das parcelas deve ser igual ao valor total da transação");
          return;
        }
      }

      // Validações específicas para recorrência
      if (isRecurring) {
        if (!recurrenceMonths || parseInt(recurrenceMonths) <= 0) {
          toast.error("Por favor, informe quantos meses a transação deve se repetir");
          return;
        }

        if (parseInt(recurrenceMonths) > 60) {
          toast.error("O número máximo de meses para recorrência é 60");
          return;
        }
      }

      // Validar e converter amount
      const amountValue = parseFloat(
        formData.amount.replace(/[^\d,]/g, "").replace(",", ".")
      );
      if (isNaN(amountValue) || amountValue <= 0) {
        toast.error("Por favor, insira um valor válido maior que zero");
        return;
      }

      // Converter payment_method_id se existe
      let paymentMethodId: number | undefined = undefined;
      if (formData.payment_method && formData.payment_method !== "") {
        const parsed = parseInt(formData.payment_method);
        if (!isNaN(parsed)) {
          paymentMethodId = parsed;
        }
      }

      // Converter cost_center_id se existe
      let costCenterId: number | undefined = undefined;
      if (formData.cost_center_id && formData.cost_center_id !== "") {
        const parsed = parseInt(formData.cost_center_id);
        if (!isNaN(parsed)) {
          costCenterId = parsed;
        }
      }

      // Converter bank_account_id se existe
      let bankAccountId: number | undefined = undefined;
      if (formData.bank_account_id && formData.bank_account_id !== "") {
        const parsed = parseInt(formData.bank_account_id);
        if (!isNaN(parsed)) {
          bankAccountId = parsed;
        }
      }

      const payload: any = {
        transaction_type: formData.transaction_type,
        category: formData.category,
        amount: amountValue.toFixed(2),
        percentage: "0",
        description: formData.description,
        transaction_date: formData.date,
        status: formData.status,
        is_installment: isInstallment,
        is_recurring: isRecurring,
        recurrence_months: isRecurring ? parseInt(recurrenceMonths) : null,
      };

      // Adicionar dados de parcelamento se aplicável
      if (isInstallment) {
        payload.installments = installments.map((inst, index) => ({
          installment_number: index + 1,
          amount: parseFloat(inst.amount.replace(/[^\d,]/g, "").replace(",", ".")).toFixed(2),
          due_date: inst.date,
          status: "Em Aberto"
        }));
      }

      // Adicionar campos opcionais apenas se existirem
      if (formData.payment_method && formData.payment_method !== "") {
        payload.payment_method_id = parseInt(formData.payment_method);
      }

      if (formData.cost_center_id && formData.cost_center_id !== "") {
        payload.cost_center_id = parseInt(formData.cost_center_id);
      }

      if (formData.bank_account_id && formData.bank_account_id !== "") {
        payload.bank_account_id = parseInt(formData.bank_account_id);
      }

      if (formData.reference_number && formData.reference_number.trim()) {
        payload.reference_number = formData.reference_number.trim();
      }

      // Se a transação não for parcelada, garantir que installments não seja enviado
      if (!isInstallment) {
        delete payload.installments;
      }

      let transactionId: number;

      if (editingTransaction && editingTransaction.id > 0) {
        await financeiroService.updateTransaction(
          editingTransaction.id,
          payload
        );
        transactionId = editingTransaction.id;
        toast.success("Transação atualizada com sucesso!");
      } else {
        const newTransaction = await financeiroService.createTransaction(
          payload
        );
        transactionId = newTransaction.id;

        if (isRecurring) {
          toast.success(`Transação recorrente criada com sucesso! ${recurrenceMonths} transações foram criadas.`);
        } else if (isInstallment) {
          toast.success("Transação parcelada criada com sucesso!");
        } else {
          toast.success("Transação criada com sucesso!");
        }
      }

      // Upload attachments usando a rota correta de anexos
      if (attachments.length > 0 && transactionId) {
        try {
          for (const attachment of attachments) {
            if (attachment.file) {
              // É um novo arquivo, fazer upload
              await transactionAttachmentsService.uploadAttachment(
                transactionId,
                attachment.file
              );
            }
            // Se não tem .file, é um anexo existente que já está no servidor
          }
          toast.success("Anexos processados com sucesso!");
        } catch (attachmentError) {
          console.error("Erro ao processar anexos:", attachmentError);
          toast.warning("Transação salva, mas houve erro no processamento dos anexos");
        }
      }

      // Trigger refresh para atualizar os cards
      if (onSuccess) {
        onSuccess();
      }

      // Reset form
      setFormData({
        transaction_type: defaultTransactionType,
        category: "",
        amount: "",
        description: "",
        date: new Date().toISOString().split("T")[0],
        status: "Em Aberto",
        payment_method: "",
        reference_number: "",
        cost_center_id: "",
        bank_account_id: "",
      });
      setAttachments([]);
      setIsInstallment(false);
      setInstallments([{ id: '1', amount: '', date: '' }]);
      setIsRecurring(false);
      setRecurrenceMonths('');

      onClose();
    } catch (error: any) {
      console.error("Erro ao criar/atualizar transação:", error);
      console.error("Detalhes do erro:", {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        statusText: error.response?.statusText,
        headers: error.response?.headers,
      });

      // Log dos dados que foram enviados
      console.error("Dados enviados que causaram o erro:", {
        formData,
        payload: {
          transaction_type: formData.transaction_type,
          category: formData.category,
          amount: parseFloat(
            formData.amount.replace(/[^\d,]/g, "").replace(",", ".")
          ),
          percentage: 0,
          description: formData.description,
          transaction_date: new Date(formData.date).toISOString(),
          payment_method_id: formData.payment_method
            ? parseInt(formData.payment_method)
            : null,
          reference_number: formData.reference_number || null,
          cost_center_id: formData.cost_center_id
            ? parseInt(formData.cost_center_id)
            : null,
          bank_account_id: formData.bank_account_id
            ? parseInt(formData.bank_account_id)
            : null,
        },
      });

      let errorMessage = "Erro desconhecido ao criar transação";

      if (error.response?.data) {
        if (typeof error.response.data === "string") {
          errorMessage = error.response.data;
        } else if (error.response.data.detail) {
          if (Array.isArray(error.response.data.detail)) {
            errorMessage = error.response.data.detail
              .map((d: any) => d.msg || d.message || d)
              .join(", ");
          } else {
            errorMessage = error.response.data.detail;
          }
        } else if (error.response.data.message) {
          errorMessage = error.response.data.message;
        } else {
          errorMessage = JSON.stringify(error.response.data);
        }
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast.error(`Erro: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      transaction_type: defaultTransactionType,
      category: "",
      amount: "",
      description: "",
      date: new Date().toISOString().split("T")[0],
      status: "Em Aberto",
      payment_method: "",
      reference_number: "",
      cost_center_id: "",
      bank_account_id: "",
    });
    setAttachments([]);
    setIsInstallment(false);
    setInstallments([{ id: '1', amount: '', date: '' }]);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-4"
      {...(motion
        ? {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          exit: { opacity: 0 },
        }
        : {})}
    >
      <div
        className="bg-white rounded-[32px] p-4 md:p-8 w-full max-w-[969px] max-h-[90vh] overflow-y-auto scroll-smooth scrollbar-hide"
        {...(motion
          ? {
            initial: { opacity: 0, scale: 0.95 },
            animate: { opacity: 1, scale: 1 },
            exit: { opacity: 0, scale: 0.95 },
            transition: { duration: 0.3 },
          }
          : {})}
      >
        <div className="flex justify-between items-center w-full mb-6">
          <h2 className="font-medium text-lg md:text-2xl leading-9 text-black">
            {editingTransaction && editingTransaction.id
              ? "Editar Transação"
              : "Nova Transação"}
          </h2>
          <button
            className="text-[#5E5B5B] text-xl md:text-2xl font-bold cursor-pointer"
            type="button"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <style jsx global>{`
          .scrollbar-hide {
            scrollbar-width: none;
            -ms-overflow-style: none;
          }
          .scrollbar-hide::-webkit-scrollbar {
            display: none;
          }
        `}</style>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSave();
          }}
          className="flex flex-col gap-6"
        >
          <div className="space-y-6">
            {/* Linha 1: Tipo de Transação e Categoria */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Tipo de Transação (fixo) */}
              <div className="space-y-1">
                <Label className="text-sm font-medium text-[#485B6B]">
                  Tipo de Transação *
                </Label>
                <div className="h-14 bg-[#E8ECEF] rounded-lg flex items-center px-4 text-[#5E5B5B]">
                  {formData.transaction_type === "Receita"
                    ? "Receita"
                    : "Despesa"}
                </div>
              </div>

              {/* Categoria */}
              <div className="space-y-1">
                <Label className="text-sm font-medium text-[#485B6B]">
                  Categoria *
                </Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) =>
                    handleInputChange("category", value)
                  }
                >
                  <SelectTrigger className="h-14 bg-[#E8ECEF] rounded-lg border-0 px-4 text-[#5E5B5B] w-full py-7">
                    <SelectValue placeholder="Selecione a categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.name}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Linha 2: Valor e Data */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Valor */}
              <div className="space-y-1">
                <Label className="text-sm font-medium text-[#485B6B]">
                  Valor Total *
                </Label>
                <Input
                  className="h-14 bg-[#E8ECEF] rounded-lg border-0 px-4 text-[#5E5B5B]"
                  placeholder="R$ 0,00"
                  value={formData.amount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                />
              </div>

              {/* Data */}
              <div className="space-y-1">
                <Label className="text-sm font-medium text-[#485B6B]">
                  Data
                </Label>
                <Input
                  type="date"
                  className="h-14 bg-[#E8ECEF] rounded-lg border-0 px-4 text-[#5E5B5B]"
                  value={formData.date}
                  onChange={(e) => handleInputChange("date", e.target.value)}
                />
              </div>
            </div>

            {/* Linha 3: Status e Método de Pagamento */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Status */}
              <div className="space-y-1">
                <Label className="text-sm font-medium text-[#485B6B]">
                  Status *
                </Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => handleInputChange("status", value)}
                  className="w-full"
                >
                  <SelectTrigger className="force-height bg-[#E8ECEF] rounded-lg border-0 px-4 text-[#5E5B5B] w-full flex items-center py-7">
                    <SelectValue placeholder="Selecione o status">
                      {formData.status || "Selecione o status"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Em Aberto" className="hover:bg-gray-100">
                      Em Aberto
                    </SelectItem>
                    <SelectItem value="Paga" className="hover:bg-gray-100">
                      Paga
                    </SelectItem>
                    <SelectItem value="Vencida" className="hover:bg-gray-100">
                      Vencida
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Método de Pagamento */}
              <div className="space-y-1">
                <Label className="text-sm font-medium text-[#485B6B]">
                  Método de Pagamento
                </Label>
                <Select
                  value={formData.payment_method}
                  onValueChange={(value) =>
                    handleInputChange("payment_method", value)
                  }
                  className="w-full"
                >
                  <SelectTrigger className="force-height bg-[#E8ECEF] rounded-lg border-0 px-4 text-[#5E5B5B] w-full flex items-center py-7">
                    <SelectValue placeholder="Selecione o método">
                      {formData.payment_method
                        ? paymentMethods.find(
                          (m) => m.id.toString() === formData.payment_method
                        )?.name || "Selecione o método"
                        : "Selecione o método"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {paymentMethods.map((method) => (
                      <SelectItem
                        key={method.id}
                        value={method.id.toString()}
                        className="hover:bg-gray-100"
                      >
                        {method.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Linha 4: Centro de Custo e Conta Bancária */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Centro de Custo */}
              <div className="space-y-1">
                <Label className="text-sm font-medium text-[#485B6B]">
                  Centro de Custo
                </Label>
                <Select
                  value={formData.cost_center_id}
                  onValueChange={(value) =>
                    handleInputChange("cost_center_id", value)
                  }
                  className="w-full"
                >
                  <SelectTrigger className="force-height bg-[#E8ECEF] rounded-lg border-0 px-4 text-[#5E5B5B] w-full flex items-center py-7">
                    <SelectValue placeholder="Selecione o centro de custo">
                      {formData.cost_center_id
                        ? costCenters.find(
                          (cc) => cc.id.toString() === formData.cost_center_id
                        )?.name || "Selecione o centro de custo"
                        : "Selecione o centro de custo"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {costCenters.map((costCenter) => (
                      <SelectItem
                        key={costCenter.id}
                        value={costCenter.id.toString()}
                        className="hover:bg-gray-100"
                      >
                        {costCenter.code} - {costCenter.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Conta Bancária */}
              <div className="space-y-1">
                <Label className="text-sm font-medium text-[#485B6B]">
                  Conta Bancária
                </Label>
                <Select
                  value={formData.bank_account_id}
                  onValueChange={(value) =>
                    handleInputChange("bank_account_id", value)
                  }
                  className="w-full"
                >
                  <SelectTrigger className="force-height bg-[#E8ECEF] rounded-lg border-0 px-4 text-[#5E5B5B] w-full flex items-center py-7">
                    <SelectValue placeholder="Selecione a conta bancária">
                      {formData.bank_account_id
                        ? bankAccounts.find(
                          (ba) => ba.id.toString() === formData.bank_account_id
                        )?.bank_name || "Selecione a conta bancária"
                        : "Selecione a conta bancária"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {bankAccounts.map((bankAccount) => (
                      <SelectItem
                        key={bankAccount.id}
                        value={bankAccount.id.toString()}
                        className="hover:bg-gray-100"
                      >
                        {bankAccount.bank_name} - {bankAccount.account_type} - Ag: {bankAccount.agency} - Conta: {bankAccount.account_number}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Número de Referência */}
            <div className="space-y-1">
              <Label className="text-sm font-medium text-[#485B6B]">
                Número de Referência
              </Label>
              <Input
                className="h-14 bg-[#E8ECEF] rounded-lg border-0 px-4 text-[#5E5B5B]"
                placeholder="Ex: 123456, NF-001, etc."
                value={formData.reference_number || ""}
                onChange={(e) =>
                  handleInputChange("reference_number", e.target.value)
                }
              />
            </div>
          </div>

          {/* Anexos e Descrição */}
          <div className="flex flex-col md:flex-row items-start gap-4">
            <div className="flex flex-col gap-1 w-full md:flex-1">
              <Label className="text-sm font-medium text-[#485B6B]">
                Anexos
              </Label>
              <div className="min-h-20">
                <label
                  htmlFor="file-upload"
                  className="flex items-center w-full p-4 border-2 border-[#FFDAE3] rounded-lg cursor-pointer bg-white hover:bg-[#FFDAE3]/20 text-[#FD0544] text-base font-medium gap-2 mb-3"
                >
                  <Upload className="w-5 h-5" />
                  <span>Anexar documentos</span>
                </label>
                <input
                  type="file"
                  multiple
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="file-upload"
                />

                {/* Lista de anexos - CORRIGIDA */}
                {attachments.length > 0 && (
                  <div className="border border-gray-200 rounded-lg p-3 mt-2 max-h-40 overflow-y-auto">
                    <div className="text-sm text-[#485B6B] font-medium mb-2">
                      Arquivos ({attachments.length}):
                    </div>
                    <div className="space-y-2">
                      {attachments.map((attachment, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between bg-gray-50 p-2 rounded-lg border"
                        >
                          <div className="flex items-center flex-1 min-w-0">
                            <span className="text-sm text-gray-700 truncate">
                              {attachment.name || attachment.original_filename || attachment.filename}
                            </span>
                            {attachment.id && (
                              <span className="text-xs text-green-600 ml-2">(Existente)</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 ml-2">
                            <span className="text-xs text-gray-500 whitespace-nowrap">
                              {formatFileSize(attachment.size || attachment.file_size || 0)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeAttachment(index)}
                              className="text-red-500 hover:text-red-700 p-1"
                              title="Remover anexo"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>


            <div className="flex flex-col gap-1 w-full md:flex-1">
              <Label className="text-sm font-medium text-[#485B6B]">
                Descrição *
              </Label>
              <Textarea
                placeholder="Descreva a transação..."
                value={formData.description}
                onChange={(e) =>
                  handleInputChange("description", e.target.value)
                }
                className="h-40 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 resize-none"
              />
            </div>
          </div>

          {/* Checkbox de Parcelamento */}
          <div className="flex items-center space-x-2 p-4 bg-[#F8F9FA] rounded-lg border border-[#E8ECEF]">
            <Checkbox
              id="installment"
              checked={isInstallment}
              onCheckedChange={handleInstallmentToggle}
              className="data-[state=checked]:bg-[#FD0544] data-[state=checked]:border-[#FD0544]"
            />
            <Label
              htmlFor="installment"
              className="text-sm font-medium text-[#485B6B] cursor-pointer"
            >
              Esta transação é parcelada
            </Label>
          </div>

          {/* Checkbox de Recorrência */}
          <div className="flex items-center space-x-2 p-4 bg-[#F0F8FF] rounded-lg border border-[#B0D4F1]">
            <Checkbox
              id="recurring"
              checked={isRecurring}
              onCheckedChange={(checked) => setIsRecurring(checked as boolean)}
              className="data-[state=checked]:bg-[#0066CC] data-[state=checked]:border-[#0066CC]"
            />
            <Label
              htmlFor="recurring"
              className="text-sm font-medium text-[#485B6B] cursor-pointer"
            >
              Essa transação é recorrente?
            </Label>
          </div>

          {/* Campo para número de meses */}
          {isRecurring && (
            <div className="p-4 bg-[#F0F8FF] rounded-lg border border-[#B0D4F1]">
              <div className="space-y-2">
                <Label className="text-sm font-medium text-[#485B6B]">
                  Por quantos meses? *
                </Label>
                <Input
                  type="number"
                  min="1"
                  max="60"
                  className="h-12 bg-white rounded-lg border border-[#B0D4F1] px-4 text-[#5E5B5B] w-32"
                  placeholder="Ex: 12"
                  value={recurrenceMonths}
                  onChange={(e) => setRecurrenceMonths(e.target.value)}
                />
                <p className="text-xs text-[#666] mt-1">
                  Será criada uma transação para cada mês, sempre no mesmo dia ({new Date(formData.date).getDate()})
                </p>
              </div>
            </div>
          )}

          {/* Seção de Parcelamento */}
          {isInstallment && (
            <div className="space-y-4 p-4 bg-[#F8F9FA] rounded-lg border border-[#E8ECEF]">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium text-[#485B6B]">
                  Detalhes do Parcelamento
                </h3>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={distributeAmountEqually}
                    className="text-xs"
                    disabled={!formData.amount}
                  >
                    Dividir Igualmente
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addInstallment}
                    className="text-xs"
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    Adicionar Parcela
                  </Button>
                </div>
              </div>

              <div className="space-y-3">
                {installments.map((installment, index) => (
                  <div key={installment.id} className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 bg-white rounded-lg border border-[#E8ECEF]">
                    <div className="space-y-1">
                      <Label className="text-xs font-medium text-[#485B6B]">
                        Parcela {index + 1}
                      </Label>
                      <div className="text-xs text-[#5E5B5B]">
                        {index + 1}ª de {installments.length}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs font-medium text-[#485B6B]">
                        Valor *
                      </Label>
                      <Input
                        className="h-10 bg-[#E8ECEF] rounded-lg border-0 px-3 text-[#5E5B5B] text-sm"
                        placeholder="R$ 0,00"
                        value={installment.amount}
                        onChange={(e) => formatInstallmentAmount(installment.id, e.target.value)}
                      />
                    </div>

                    <div className="space-y-1 flex items-end gap-2">
                      <div className="flex-1">
                        <Label className="text-xs font-medium text-[#485B6B]">
                          Data de Vencimento *
                        </Label>
                        <Input
                          type="date"
                          className="h-10 bg-[#E8ECEF] rounded-lg border-0 px-3 text-[#5E5B5B] text-sm"
                          value={installment.date}
                          onChange={(e) => updateInstallment(installment.id, 'date', e.target.value)}
                        />
                      </div>
                      {installments.length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeInstallment(installment.id)}
                          className="h-10 w-10 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Resumo do Parcelamento */}
              <div className="p-3 bg-white rounded-lg border border-[#E8ECEF]">
                <div className="text-sm text-[#485B6B]">
                  <div className="flex justify-between">
                    <span>Total de Parcelas:</span>
                    <span className="font-medium">{installments.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Valor Total:</span>
                    <span className="font-medium">{formData.amount || "R$ 0,00"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Soma das Parcelas:</span>
                    <span className="font-medium">
                      {installments.reduce((sum, inst) => {
                        const amount = parseFloat(inst.amount.replace(/[^\d,]/g, "").replace(",", ".")) || 0;
                        return sum + amount;
                      }, 0).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
          {/* Botões de Ação */}
          <div className="flex flex-col md:flex-row items-center gap-4 pt-6">
            <Button
              type="button"
              variant="ghost"
              onClick={handleCancel}
              className="w-full md:w-[107px] rounded-xl h-12 text-base font-semibold text-[#5E5B5B] cursor-pointer"
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={loading}
              className="w-full md:w-[226px] bg-[#FD0544] text-white hover:bg-[#FD0544]/90 rounded-xl h-12 text-base font-semibold gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {loading
                ? "Salvando..."
                : editingTransaction
                  ? "Atualizar Transação"
                  : "Salvar Transação"}
            </Button>
          </div>
        </form>

        <hr className="border-t border-[#E6E6E6] my-6" />
      </div>
    </div>
  );
}

