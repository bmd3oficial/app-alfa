"use client";

import React, { useState, useEffect } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Save, X, Search, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { DateInput } from "@/components/ui/date-input";
import {
  measurementService,
  type MeasurementCreate,
  type Measurement,
  type MeasurementUpdate,
  type MeasurementAttachment,
} from "@/lib/medicoes";
import {
  driverService,
  vehicleService,
  type Driver,
  type Vehicle,
} from "@/lib/frota";
import { clientService, type Client } from "@/lib/clients";
import { contractsAPI, type Contract } from "@/lib/contracts";
import { toast } from "sonner";
import { format } from "date-fns";
import MeasurementAttachments from "@/components/medicoes/measurement-attachments";

interface AdicionarMedicaoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  editingMeasurement?: Measurement | null;
}

const formatDateTimeForInput = (date: Date | string, time?: string): string => {
  const dateObj =
    typeof date === "string" ? new Date(date + "T00:00:00") : date;

  if (time) {
    const [hours, minutes] = time.split(":");
    const dateWithTime = new Date(dateObj);
    dateWithTime.setHours(parseInt(hours, 10));
    dateWithTime.setMinutes(parseInt(minutes, 10));
    return format(dateWithTime, "yyyy-MM-dd'T'HH:mm");
  }

  return format(new Date(), "yyyy-MM-dd'T'HH:mm");
};

const formatContractDisplay = (
  contract: Contract,
  clients: Client[]
): string => {
  // Encontra o cliente pelo ID
  const client = clients.find((c) => c.id === contract.client_id);
  const clientName = client?.razao_social || `Cliente ${contract.client_id}`;

  if (contract.contract_number) {
    return contract.title
      ? `${contract.contract_number} - ${contract.title}`
      : `${contract.contract_number} - ${clientName}`;
  }

  if (contract.title) {
    return `${contract.title} - ${clientName}`;
  }

  if (contract.description) {
    return `${contract.description} (${clientName})`;
  }

  return `${clientName} - Contrato ${contract.id}`;
};

function formatCurrencyBRL(value: string) {
  const onlyNums = value.replace(/\D/g, "");
  if (!onlyNums) return "";
  const number = parseFloat(onlyNums) / 100;
  return number.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Helper function to parse numeric values in Brazilian format
// Handles: 39.960 → 39.96, 39,960 → 39.96, 1.234,56 → 1234.56
function parseNumericBR(value: string | number): number {
  if (typeof value === 'number') return value;
  if (!value) return 0;

  let cleaned = String(value).replace(/[R$%\s]/g, '').trim();
  if (!cleaned) return 0;

  const hasComma = cleaned.includes(',');
  const hasDot = cleaned.includes('.');

  if (hasComma && hasDot) {
    // Formato BR completo: 1.234,56 → ponto é milhar, vírgula é decimal
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (hasComma) {
    // Só vírgula: 39,96 → vírgula é decimal
    cleaned = cleaned.replace(',', '.');
  } else if (hasDot) {
    // Só ponto: verificar se é milhar ou decimal
    const parts = cleaned.split('.');
    // Se tem 4+ dígitos antes do ponto E exatamente 3 depois, é milhar
    if (parts.length === 2 && parts[0].length >= 4 && parts[1].length === 3) {
      cleaned = cleaned.replace(/\./g, '');
    }
    // Caso contrário, mantém ponto como decimal
  }

  return parseFloat(cleaned) || 0;
}

function formatTotalQuantity(contract: Contract | null): string {
  if (!contract) {
    return "Selecione um contrato";
  }

  if (contract.total_quantity === null || contract.total_quantity === undefined) {
    // Return contextual messages based on contract type
    switch (contract.unit_type) {
      case "TONELADA":
        return "Não definido";
      case "FIXO":
        return "Não definido";
      case "VIAGEM":
        return "Não aplicável";
      default:
        return "Não definido";
    }
  }

  const quantity = Number(contract.total_quantity);
  const formattedQuantity = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(quantity);

  switch (contract.unit_type) {
    case "TONELADA":
      return `${formattedQuantity} t`;
    case "FIXO":
      return `${formattedQuantity} km`;
    case "VIAGEM":
      return formattedQuantity;
    default:
      return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
      }).format(quantity);
  }
}

function formatPercent(value: string) {
  // Remove tudo que não for número, vírgula ou ponto
  let clean = value.replace(/[^\d.,]/g, "");
  // Troca ponto por vírgula para padrão brasileiro
  clean = clean.replace(".", ",");
  // Remove zeros à esquerda
  clean = clean.replace(/^0+([1-9])/, "$1");
  // Evita múltiplas vírgulas
  const parts = clean.split(",");
  if (parts.length > 2) clean = parts[0] + "," + parts[1];
  // Adiciona o símbolo %
  if (clean && !clean.endsWith("%")) clean += "%";
  return clean;
}

export default function AdicionarMedicaoModal({
  isOpen,
  onClose,
  onSuccess,
  editingMeasurement,
}: AdicionarMedicaoModalProps) {
  const [formData, setFormData] = useState({
    contract: null,
    contract_id: null,
    contract_type: "",
    tipoMedicao: "",
    date: format(new Date(), "dd/MM/yyyy"),
    ticket: "",
    net_weight: "",
    final_disposition: "",
    amount_to_pay: "",
    aliquot: "5%",
    iss: "5",
    ir: "5",
    driver: "",
    driver_id: null,
    plate: "",
    status: "Em Aberto",
    kmInicial: "",
    kmFinal: "",
    km: "",
    custoViagem: "", // NOVO CAMPO: Custo da Viagem
  });

  const [comentarioMotorista, setComentarioMotorista] = useState("");

  const [loading, setLoading] = useState(false);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [searchContract, setSearchContract] = useState("");
  const [searchClient, setSearchClient] = useState("");
  const [searchDriver, setSearchDriver] = useState("");
  const [searchVehicle, setSearchVehicle] = useState("");
  const [showContractDropdown, setShowContractDropdown] = useState(false);
  const [showDriverDropdown, setShowDriverDropdown] = useState(false);
  const [showVehicleDropdown, setShowVehicleDropdown] = useState(false);
  const [selectedContract, setSelectedContract] = useState<Contract | null>(
    null
  );
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [connectionIssues, setConnectionIssues] = useState<string[]>([]);

  const [attachments, setAttachments] = useState<MeasurementAttachment[]>([]);
  const [loadingAttachments, setLoadingAttachments] = useState(false);
  const [dataIsReady, setDataIsReady] = useState(false);
  const [weightWarning, setWeightWarning] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadApiData().then(() => setDataIsReady(true));
    } else {
      setConnectionIssues([]);
      setDataIsReady(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (editingMeasurement && dataIsReady) {
      const cleanValue = (
        value: string | number | undefined | null,
        type: "currency" | "percentage" | "text" = "text"
      ) => {
        if (!value && value !== 0) return "";

        // Converte para string se for número
        const stringValue = String(value);

        switch (type) {
          case "currency":
            return stringValue.replace(/[R$\s,]/g, "").replace(".", "");
          case "percentage":
            return stringValue.replace(/[%\s]/g, "");
          default:
            return stringValue.trim();
        }
      };

      const contract = contracts.find(
        (c) => c.id === editingMeasurement.contract_id
      );

      // Load contract info when editing
      if (contract) {
        console.log('📝 Editing mode: Loading contract info for contract ID:', contract.id);
        selectContract(contract);
      }

      const contractDate = editingMeasurement.contractDate
        ? new Date(editingMeasurement.contractDate + "T00:00:00")
        : new Date();

      // Extrair data do campo datetime ou contractDate
      const dateValue = editingMeasurement.contractDate
        ? format(new Date(editingMeasurement.contractDate + "T00:00:00"), "dd/MM/yyyy")
        : format(new Date(), "dd/MM/yyyy");

      // Extrair km inicial e final se existir no campo km
      let kmInicial = "";
      let kmFinal = "";
      if (editingMeasurement.km) {
        const kmParts = editingMeasurement.km.split("-");
        kmInicial = kmParts[0] || "";
        kmFinal = kmParts[1] || "";
      }

      setFormData({
        contract: contract
          ? formatContractDisplay(contract, clients)
          : editingMeasurement.contract || "",
        contract_id: contract?.id || editingMeasurement.contract_id || null,
        contract_type: editingMeasurement.contract?.contract_type || contract?.unit_type || "Não especificado",
        tipoMedicao: editingMeasurement.contract?.contract_type || contract?.unit_type || "",
        date: dateValue,
        ticket: editingMeasurement.ticket || "",
        net_weight: editingMeasurement.netWeight ? String(editingMeasurement.netWeight) : "",
        final_disposition: editingMeasurement.finalDisp ? String(editingMeasurement.finalDisp) : "",
        amount_to_pay: cleanValue(editingMeasurement.amountToPay, "currency"),
        aliquot: cleanValue(editingMeasurement.aliquot, "percentage"),
        iss: cleanValue(editingMeasurement.iss, "currency"),
        ir: cleanValue(editingMeasurement.ir, "currency"),
        driver: editingMeasurement.driver || "",
        driver_id: editingMeasurement.driver_id || null,
        plate: editingMeasurement.plate || "",
        status: editingMeasurement.status || "Em Aberto",
        kmInicial: kmInicial,
        kmFinal: kmFinal,
        km: editingMeasurement.km || "",
        custoViagem: editingMeasurement.custoViagem ? String(editingMeasurement.custoViagem) : "", // NOVO CAMPO
      });

      console.log(
        "editingMeasurement.observations",
        editingMeasurement.observations
      );

      if (editingMeasurement.observations) {
        setComentarioMotorista(editingMeasurement.observations);
      }

      if (contract && contract.client_id) {
        const client = clients.find((c) => c.id === contract.client_id);
        setSearchClient(
          client?.razao_social || editingMeasurement.client || ""
        );
      } else {
        setSearchClient(editingMeasurement.client || "");
      }

      setSearchDriver(editingMeasurement.driver || "");
      setSearchVehicle(editingMeasurement.plate || "");

      // Carregar contrato - buscar da API se não encontrado na lista
      if (contract) {
        setSelectedContract(contract);
        setSearchContract(formatContractDisplay(contract, clients));
      } else if (editingMeasurement.contract_id) {
        // Se contrato não está na lista, buscar da API
        (async () => {
          try {
            const fullContract = await contractsAPI.getContract(editingMeasurement.contract_id!);
            const contractInfo = await measurementService.getContractInfo(editingMeasurement.contract_id!);

            // Merge fullContract with contractInfo to include pricing fields
            setSelectedContract({
              ...fullContract,
              price_per_ton: contractInfo.price_per_ton,
              iss_rate: contractInfo.iss_rate,
              ir_rate: contractInfo.ir_rate,
            });

            setSearchContract(formatContractDisplay(fullContract, clients));
          } catch (error) {
            console.error("Erro ao carregar contrato:", error);
            // Fallback: usar dados do contrato da medição se disponível
            if (editingMeasurement.contract) {
              setSearchContract(
                typeof editingMeasurement.contract === 'string'
                  ? editingMeasurement.contract
                  : formatContractDisplay(editingMeasurement.contract, clients)
              );
            }
          }
        })();
      } else if (editingMeasurement.contract) {
        // Fallback: usar dados do contrato embutidos na medição
        setSearchContract(
          typeof editingMeasurement.contract === 'string'
            ? editingMeasurement.contract
            : formatContractDisplay(editingMeasurement.contract, clients)
        );
      }

      if (editingMeasurement.id) {
        loadMeasurementAttachments(editingMeasurement.id);
      }
    } else if (!editingMeasurement) {
      setFormData({
        contract: "",
        contract_id: null,
        contract_type: "",
        tipoMedicao: "",
        date: format(new Date(), "dd/MM/yyyy"),
        ticket: "",
        net_weight: "",
        final_disposition: "",
        amount_to_pay: "",
        aliquot: "5%",
        iss: "5",
        ir: "5",
        driver: "",
        driver_id: null,
        plate: "",
        status: "Em Aberto",
        kmInicial: "",
        kmFinal: "",
        km: "",
        custoViagem: "", // NOVO CAMPO
      });
      setSearchContract("");
      setSearchClient("");
      setSearchDriver("");
      setSearchVehicle("");
      setSelectedContract(null);
      setAttachments([]);
    }
  }, [editingMeasurement, contracts, clients]);

  useEffect(() => {
    if (selectedContract && formData.net_weight) {
      calculateAmount();
    }
  }, [selectedContract, formData.net_weight]);

  const loadMeasurementAttachments = async (measurementId: number) => {
    try {
      setLoadingAttachments(true);
      const attachmentsData =
        await measurementService.getMeasurementAttachments(measurementId);
      setAttachments(attachmentsData);
    } catch (error) {
      console.error("Erro ao carregar anexos:", error);
    } finally {
      setLoadingAttachments(false);
    }
  };

  const loadApiData = async () => {
    try {
      setLoadingData(true);

      const withTimeout = (promise: Promise<any>, timeoutMs: number) => {
        return Promise.race([
          promise,
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error("Timeout")), timeoutMs)
          ),
        ]);
      };

      const [driversResult, vehiclesResult, clientsResult, contractsResult] =
        await Promise.allSettled([
          withTimeout(
            driverService.getDrivers({ status: "Ativo", limit: 100 }),
            5000
          ).catch((error) => {
            console.error("Erro ao carregar motoristas:", {
              error: error.message,
              type: error.name,
              isTimeout: error.message === "Timeout",
              isNetworkError: error.message.includes("Network Error"),
            });
            return [];
          }),
          withTimeout(vehicleService.getVehicles({ limit: 100 }), 5000).catch(
            (error) => {
              console.error("Erro ao carregar veículos:", {
                error: error.message,
                type: error.name,
                isTimeout: error.message === "Timeout",
              });
              return [];
            }
          ),
          withTimeout(clientService.getClients({ limit: 100 }), 5000).catch(
            (error) => {
              console.error("Erro ao carregar clientes:", {
                error: error.message,
                type: error.name,
                isTimeout: error.message === "Timeout",
              });
              return [];
            }
          ),
          withTimeout(
            contractsAPI.getContracts({
              limit: 100,
              status: "Ativo",
            }),
            5000
          )
            .then((data) => {
              return data;
            })
            .catch((error) => {
              console.error(
                "Erro ao carregar contratos - detalhes completos:",
                {
                  error: error.message,
                  type: error.name,
                  isTimeout: error.message === "Timeout",
                  response: error.response?.data,
                  status: error.response?.status,
                  url: error.config?.url,
                  timestamp: new Date().toISOString(),
                }
              );
              return [];
            }),
        ]);

      const driversData =
        driversResult.status === "fulfilled" ? driversResult.value : [];
      const vehiclesData =
        vehiclesResult.status === "fulfilled" ? vehiclesResult.value : [];
      const clientsResponse =
        clientsResult.status === "fulfilled" ? clientsResult.value : [];
      const contractsData =
        contractsResult.status === "fulfilled" ? contractsResult.value : [];

      const clientsData = Array.isArray(clientsResponse)
        ? clientsResponse
        : clientsResponse?.items || [];

      const issues = [];
      let hasNetworkErrors = false;
      let hasTimeoutErrors = false;

      if (driversResult.status === "rejected") {
        const reason = driversResult.reason?.message || "erro desconhecido";
        issues.push("Motoristas");
        if (reason === "Timeout") hasTimeoutErrors = true;
        if (reason.includes("Network Error")) hasNetworkErrors = true;
      }
      if (vehiclesResult.status === "rejected") {
        const reason = vehiclesResult.reason?.message || "erro desconhecido";
        issues.push("Veículos");
        if (reason === "Timeout") hasTimeoutErrors = true;
        if (reason.includes("Network Error")) hasNetworkErrors = true;
      }
      if (clientsResult.status === "rejected") {
        const reason = clientsResult.reason?.message || "erro desconhecido";
        issues.push("Clientes");
        if (reason === "Timeout") hasTimeoutErrors = true;
        if (reason.includes("Network Error")) hasNetworkErrors = true;
      }
      if (contractsResult.status === "rejected") {
        const reason = contractsResult.reason?.message || "erro desconhecido";
        issues.push("Contratos");
        if (reason === "Timeout") hasTimeoutErrors = true;
        if (reason.includes("Network Error")) hasNetworkErrors = true;
        toast.error(
          "Erro ao carregar contratos. Você pode digitar manualmente."
        );
      }

      if (issues.length > 0) {
        let errorType = "";
        if (hasNetworkErrors) errorType = " (Erro de rede)";
        else if (hasTimeoutErrors) errorType = " (Timeout)";

        setConnectionIssues(issues.map((issue) => issue + errorType));
      } else {
        setConnectionIssues([]);
      }

      const validContracts = contractsData.filter((contract) => {
        const hasBasicInfo = contract?.id && contract?.status === "Ativo";

        if (!hasBasicInfo) {
          console.warn("Contrato sem info básica:", {
            id: contract?.id,
            status: contract?.status,
            contract,
          });
        }

        return hasBasicInfo;
      });

      const uniqueContracts = Array.from(
        new Map(
          validContracts
            .sort(
              (a, b) =>
                new Date(b.start_date).getTime() -
                new Date(a.start_date).getTime()
            )
            .map((contract) => [contract.id, contract])
        ).values()
      );

      setDrivers(driversData);
      setVehicles(vehiclesData);
      setClients(clientsData);
      setContracts(uniqueContracts as Contract[]);
    } catch (error) {
      console.error("Erro ao carregar dados:", {
        error,
        message: error.message,
        stack: error.stack,
        timestamp: new Date().toISOString(),
      });
      toast.error("Erro ao carregar dados do sistema");
    } finally {
      setLoadingData(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleContractSearch = (value: string) => {
    setSearchContract(value);

    setFormData((prev) => ({
      ...prev,
      contract: value,
    }));

    if (!value.trim()) {
      setSelectedContract(null);
      setFormData((prev) => ({
        ...prev,
        contract: "",
      }));
      setShowContractDropdown(false);
      return;
    }

    setShowContractDropdown(value.length > 0);
  };

  const selectContract = async (contract: Contract) => {
    const contractDisplay = formatContractDisplay(contract, clients);
    const client = clients.find((c) => c.id === contract.client_id);
    const clientName = client?.razao_social || `Cliente ${contract.client_id}`;

     try {
      // Busca os detalhes completos do contrato
      const fullContract = await contractsAPI.getContract(contract.id);

      // Busca informações adicionais do contrato (taxas, preço, quantidade restante)
      const contractInfo = await measurementService.getContractInfo(contract.id);

      // ===== LOGGING DETALHADO PARA DEBUG =====
      console.log("=== DEBUG: selectContract ===");
      console.log("1. Resposta completa de getContractInfo:", contractInfo);
      console.log("2. pricePerTon recebido:", contractInfo.pricePerTon);
      console.log("3. issRate recebido:", contractInfo.issRate);
      console.log("4. irRate recebido:", contractInfo.irRate);
      console.log("5. progressPercentage recebido:", contractInfo.progressPercentage);
      console.log("6. Tipo do contrato:", fullContract.unit_type);

      // Validação: Verificar se contractInfo existe e tem dados essenciais
      if (!contractInfo) {
        console.error("ERRO: contractInfo está null/undefined");
        toast.error("Erro ao carregar informações do contrato");
        throw new Error("ContractInfo inválido");
      }

      if (contractInfo.pricePerTon === null || contractInfo.pricePerTon === undefined) {
        console.warn("AVISO: pricePerTon está null/undefined no contrato ID:", contract.id);
      }

      // Merge fullContract with contractInfo to include pricing fields and quantities
      setSelectedContract({
        ...fullContract,
        price_per_ton: contractInfo.pricePerTon,
        iss_rate: contractInfo.issRate,
        ir_rate: contractInfo.irRate,
        total_quantity: contractInfo.totalQuantity,
        consumed_quantity: contractInfo.consumedQuantity,
        remaining_quantity: contractInfo.remainingQuantity,
        progress_percentage: contractInfo.progressPercentage,
      });

      // Auto-popula os campos com os dados do contrato
      setFormData((prev) => {
        // IMPORTANTE: Contratos podem ter dois campos diferentes:
        // - price_per_ton: Preço base por tonelada (usado em cálculos de medição)
        // - valor_disposicao: Valor fixo de disposição final
        // Tentamos price_per_ton primeiro (se > 0), depois valor_disposicao como fallback

        // Converter ambos para número usando parseNumericBR para formato brasileiro
        const priceTonNum = parseNumericBR(contractInfo.price_per_ton || "0");
        const disposicaoNum = parseNumericBR(contractInfo.valor_disposicao || "0");

        // Usar price_per_ton se > 0, senão usar valor_disposicao
        const pricePerTon = priceTonNum > 0 ? priceTonNum : disposicaoNum;

        // SEMPRE definir valor, mesmo que seja R$ 0,00
        const formattedPrice = formatCurrencyBRL(String(pricePerTon * 100));

        console.log("6a. price_per_ton recebido:", contractInfo.price_per_ton);
        console.log("6b. valor_disposicao recebido:", contractInfo.valor_disposicao);
        console.log("6c. priceTonNum:", priceTonNum);
        console.log("6d. disposicaoNum:", disposicaoNum);
        console.log("6e. pricePerTon escolhido:", pricePerTon);
        console.log("7. formattedPrice final:", formattedPrice);

        return {
          ...prev,
          contract: contractDisplay,
          contract_type: fullContract.unit_type || "Não especificado",
          tipoMedicao: fullContract.unit_type || "",
          contract_id: contract.id,
          // Auto-popular alíquotas do contrato
          aliquot: contractInfo.iss_rate ? `${contractInfo.iss_rate}%` : prev.aliquot,
          iss: contractInfo.iss_rate || prev.iss,
          ir: contractInfo.ir_rate || prev.ir,
          // Formatar preço para exibição (SEMPRE definir, nunca usar fallback)
          final_disposition: formattedPrice,
        };
      });

      console.log("8. Campos do formulário atualizados com sucesso");
      toast.success("Contrato carregado com sucesso!");

      // Disparar cálculo após carregar o contrato (se já tiver peso)
      setTimeout(() => {
        if (formData.net_weight) {
          calculateAmount();
        }
      }, 100);
    } catch (error) {
      console.error("=== ERRO ao buscar detalhes do contrato ===");
      console.error("Erro completo:", error);
      console.error("Stack trace:", error instanceof Error ? error.stack : "N/A");
      console.error("Contrato ID tentado:", contract.id);

      // Mostrar toast de erro para o usuário
      toast.error("Erro ao carregar informações do contrato. Verifique o console.");

      // Tentar preencher com valores padrão seguros
      setFormData((prev) => ({
        ...prev,
        contract: contractDisplay,
        contract_type: contract.unit_type || "Não especificado",
        tipoMedicao: contract.unit_type || "",
        contract_id: contract.id,
        // Definir valores padrão para campos críticos
        final_disposition: "R$ 0,00",
        aliquot: "5%",
        iss: "5",
        ir: "1.5",
      }));

      console.warn("Formulário preenchido com valores padrão devido ao erro");
    }

    setSearchContract(contractDisplay);
    setSearchClient(clientName);
    setShowContractDropdown(false);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (
        !target.closest(".contract-search") &&
        !target.closest(".driver-search") &&
        !target.closest(".vehicle-search")
      ) {
        setShowContractDropdown(false);
        setShowDriverDropdown(false);
        setShowVehicleDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSave = async () => {
    try {
      setLoading(true);

      // Validações de campos obrigatórios
      if (
        !formData.contract ||
        !formData.driver ||
        !formData.plate
      ) {
        toast.error("Por favor, preencha todos os campos obrigatórios (Contrato, Motorista, Placa)");
        return;
      }

      // Validar net_weight apenas quando status for "Concluído"
      if (editingMeasurement && formData.status === "Concluído") {
        const netWeightValue = parseFloat(String(formData.net_weight || "0"));
        if (isNaN(netWeightValue) || netWeightValue <= 0) {
          toast.error("Peso líquido é obrigatório para concluir a medição");
          return;
        }
      }

      // Convert dd/MM/yyyy to yyyy-MM-dd
      const [day, month, year] = formData.date.split("/");
      const formattedDate = `${year}-${month}-${day}`;
      const time = "00:00"; // Hora fixa

      let savedMeasurement: Measurement;

      if (editingMeasurement) {
        const client = clients.find(
          (c) => c.id === selectedContract?.client_id
        );
        const clientName =
          client?.razao_social || `Cliente ${selectedContract?.client_id}`;

        const updateData: MeasurementUpdate = {
          contract_id:
            formData.contract_id ||
            selectedContract?.id ||
            editingMeasurement.contract_id,
          client: clientName,
          contract_date: formattedDate,
          time: time,
          ticket: formData.ticket,
          net_weight: parseNumericBR(formData.net_weight),
          final_disposition: formData.final_disposition,
          amount_to_pay: parseNumericBR(formData.amount_to_pay),
          aliquot: formData.aliquot,
          iss: formData.iss,
          ir: formData.ir,
          driver: formData.driver,
          driver_id: formData.driver_id,
          plate: formData.plate,
          status: formData.status,
          km: formData.kmInicial && formData.kmFinal
            ? `${formData.kmInicial}-${formData.kmFinal}`
            : "",
          km_inicial: formData.kmInicial ? parseFloat(formData.kmInicial) : null,
          km_final: formData.kmFinal ? parseFloat(formData.kmFinal) : null,
          custoViagem: parseNumericBR(formData.custoViagem)
        };

        const pendingAttachments = attachments.filter(
          (att) => (att as any)._file
        );
        const files = pendingAttachments.map((att) => (att as any)._file);

        savedMeasurement = await measurementService.updateMeasurement(
          editingMeasurement.id,
          updateData,
          files
        );
        toast.success("Medição atualizada com sucesso!");
      } else {
        const client = clients.find(
          (c) => c.id === selectedContract?.client_id
        );
        const clientName =
          client?.razao_social ||
          `Cliente ${selectedContract?.client_id}` ||
          "Cliente não identificado";

        const createData: MeasurementCreate = {
          contract_id: formData.contract_id || selectedContract?.id,
          driver: formData.driver,
          driver_id: formData.driver_id,
          plate: formData.plate,
          time: time,
          client: clientName,
          contract_date: formattedDate,
          ticket: formData.ticket || "AUTO",
          net_weight: parseNumericBR(formData.net_weight),
          final_disposition: String(parseNumericBR(formData.final_disposition)),
          amount_to_pay: String(parseNumericBR(formData.amount_to_pay)),
          aliquot: String(parseNumericBR(formData.aliquot)),
          iss: String(parseNumericBR(formData.iss)),
          ir: String(parseNumericBR(formData.ir)),
          status: "Em Aberto",
          km: formData.km || "0",
          km_inicial: formData.kmInicial ? parseFloat(formData.kmInicial) : null,
          km_final: formData.kmFinal ? parseFloat(formData.kmFinal) : null,
          custoViagem: parseNumericBR(formData.custoViagem),
        };

        savedMeasurement = await measurementService.createMeasurement(
          createData
        );

        const pendingAttachments = attachments.filter(
          (att) => (att as any)._file
        );
        if (pendingAttachments.length > 0) {
          try {
            const files = pendingAttachments.map((att) => (att as any)._file);
            await measurementService.uploadMeasurementAttachments(
              savedMeasurement.id,
              files
            );
            toast.success(
              `Medição criada com ${pendingAttachments.length} anexo(s)!`
            );
          } catch (attachmentError) {
            console.error("Erro ao fazer upload dos anexos:", attachmentError);
            toast.warning(
              "Medição criada, mas houve erro no upload dos anexos"
            );
          }
        } else {
          toast.success("Medição criada com sucesso!");
        }
      }

      onSuccess?.();
      onClose();

      if (!editingMeasurement) {
        setFormData({
          contract: "",
          contract_id: null,
          contract_type: "",
          tipoMedicao: "",
          date: format(new Date(), "dd/MM/yyyy"),
          ticket: "",
          net_weight: "",
          final_disposition: "",
          amount_to_pay: "",
          aliquot: "5%",
          iss: "5",
          ir: "5",
          driver: "",
          driver_id: null,
          plate: "",
          status: "Em Aberto",
          kmInicial: "",
          kmFinal: "",
          km: "",
          custoViagem: "", // NOVO CAMPO
        });
        setSelectedContract(null);
        setSearchContract("");
        setSearchClient("");
        setSearchDriver("");
        setSearchVehicle("");
        setAttachments([]);
      }
    } catch (error: any) {
      console.error("Erro ao processar medição:", {
        error,
        message: error.message,
        response: error.response,
        formData,
        timestamp: new Date().toISOString(),
      });

      // Extrair mensagem de erro do backend
      let errorMessage = editingMeasurement
        ? "Erro ao atualizar medição"
        : "Erro ao criar medição";

      // Verificar se há resposta do backend
      if (error?.response?.data?.detail) {
        const detail = error.response.data.detail;

        // Tratar diferentes formatos de erro
        if (typeof detail === 'string') {
          errorMessage = detail;
        } else if (Array.isArray(detail)) {
          errorMessage = detail.map(e => e.msg || e.message || String(e)).join(', ');
        } else if (typeof detail === 'object') {
          errorMessage = detail.message || JSON.stringify(detail);
        }
      } else if (error?.userMessage) {
        errorMessage = error.userMessage;
      } else if (error?.message) {
        errorMessage = error.message;
      }

      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

   const calculateAmount = () => {

    const netWeightStr = String(formData.net_weight || "");
    const finalDispositionStr = String(formData.final_disposition || "");

    if (netWeightStr && finalDispositionStr) {
      const weight = parseNumericBR(netWeightStr);
      const disposition = parseNumericBR(finalDispositionStr);
      if (
        !isNaN(weight) &&
        !isNaN(disposition) &&
        weight > 0 &&
        disposition > 0
      ) {
        const totalAmount = weight * disposition;

        const aliquotPercent = parseFloat(String(formData.aliquot || "0")) || 5;
        const issPercent = parseFloat(String(formData.iss || "0")) || 5;
        const irPercent = parseFloat(String(formData.ir || "0")) || 5;

        const issAmount = (totalAmount * issPercent) / 100;
        const irAmount = (totalAmount * irPercent) / 100;

        handleInputChange("amount_to_pay", totalAmount.toFixed(2));
        handleInputChange("iss", issAmount.toFixed(2));
        handleInputChange("ir", irAmount.toFixed(2));
        return; 
      }
    }

    if (selectedContract && netWeightStr) {
      const weight = parseNumericBR(netWeightStr);
      if (weight <= 0) return;

      // Use price_per_ton from contract (correct field for measurements)
      const pricePerTon = Number(selectedContract.price_per_ton || 0);

      if (pricePerTon > 0) {
        const totalAmount = weight * pricePerTon;

        // Get tax rates from contract or use defaults
        const issPercent = Number(selectedContract.iss_rate || 5);
        const irPercent = Number(selectedContract.ir_rate || 1.5);

        const issAmount = (totalAmount * issPercent) / 100;
        const irAmount = (totalAmount * irPercent) / 100;

        handleInputChange("amount_to_pay", totalAmount.toFixed(2));
        handleInputChange("iss", issAmount.toFixed(2));
        handleInputChange("ir", irAmount.toFixed(2));
        handleInputChange("aliquot", issPercent.toString());

        return;
      } else {
        console.log(
          "Contrato selecionado mas sem price_per_ton configurado:",
          selectedContract
        );
      }
    }
  };

  const handleDriverSearch = (value: string) => {
    setSearchDriver(value);
    setFormData((prev) => ({
      ...prev,
      driver: value,
    }));

    setShowDriverDropdown(value.length > 0 && drivers.length > 0);
  };

  const handleVehicleSearch = (value: string) => {
    setSearchVehicle(value);
    setFormData((prev) => ({
      ...prev,
      plate: value,
    }));

    setShowVehicleDropdown(value.length > 0 && vehicles.length > 0);
  };

  const selectDriver = (driver: Driver) => {
    setSelectedDriver(driver);
    setFormData((prev) => ({
      ...prev,
      driver: driver.nome,
      driver_id: driver.id,
    }));
    setSearchDriver(driver.nome);
    setShowDriverDropdown(false);
  };

  const selectVehicle = (vehicle: Vehicle) => {
    setFormData((prev) => ({
      ...prev,
      plate: vehicle.placa,
    }));
    setSearchVehicle(`${vehicle.placa} - ${vehicle.marca} ${vehicle.modelo}`);
    setShowVehicleDropdown(false);
  };

  const filteredContracts = contracts.filter((contract) => {
    if (!searchContract) return true;
    const searchLower = searchContract.toLowerCase();

    const clientName =
      contract.client?.razao_social || `Cliente ${contract.client_id}` || "";
    const clientCnpj = contract.client?.cnpj || "";
    const contractTitle = contract.title || "";
    const contractDescription = contract.description || "";
    const contractNumber = contract.contract_number || "";
    const contractId = contract.id.toString();
    const contractType = contract.contract_type || "";

    return (
      clientName.toLowerCase().includes(searchLower) ||
      clientCnpj.toLowerCase().includes(searchLower) ||
      contractTitle.toLowerCase().includes(searchLower) ||
      contractDescription.toLowerCase().includes(searchLower) ||
      contractNumber.toLowerCase().includes(searchLower) ||
      contractId.includes(searchLower) ||
      contractType.toLowerCase().includes(searchLower)
    );
  });

  const filteredDrivers = drivers.filter(
    (driver) =>
      driver.nome?.toLowerCase().includes(searchDriver.toLowerCase()) ||
      driver.cpf?.toLowerCase().includes(searchDriver.toLowerCase())
  );

  const filteredVehicles = vehicles.filter(
    (vehicle) =>
      vehicle.placa?.toLowerCase().includes(searchVehicle.toLowerCase()) ||
      vehicle.marca?.toLowerCase().includes(searchVehicle.toLowerCase()) ||
      vehicle.modelo?.toLowerCase().includes(searchVehicle.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 flex items-center justify-center bg-black/50 z-[9998] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.3 }}
        className="bg-white rounded-[32px] p-4 md:p-8 w-full max-w-[969px] max-h-[90vh] overflow-y-auto scrollbar-hide"
      >
        <div className="flex flex-col gap-4 md:gap-8">
          <div className="flex justify-between items-center w-full">
            <h2 className="font-medium text-lg md:text-2xl leading-9 text-black">
              {editingMeasurement ? "Editar Medição" : "Nova Ordem de Serviço"}
            </h2>
            <button
              className="text-[#5E5B5B] text-xl md:text-2xl font-bold cursor-pointer"
              type="button"
              onClick={() => onClose()}
            >
              ✕
            </button>
          </div>

          {/* Connection Issues Warning */}
          {connectionIssues.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <div className="text-amber-600 text-sm">⚠️</div>
                <div>
                  <div className="text-amber-800 text-sm font-medium">
                    Problemas de conexão detectados
                  </div>
                  <div className="text-amber-700 text-xs mt-1">
                    Não foi possível carregar: {connectionIssues.join(", ")}.
                    Você pode digitar manualmente os dados necessários.
                    <button
                      onClick={() => loadApiData()}
                      className="text-blue-600 hover:text-blue-800 underline ml-2"
                    >
                      Tentar novamente
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-6">
            {/* Contrato */}
            <div className="flex flex-col gap-1 contract-search relative">
              <Label className="text-sm font-medium text-[#485B6B]">
                Contrato
              </Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5E5B5B]" />
                <Input
                  placeholder="Pesquise aqui dados do contrato (Ex: Número)"
                  value={searchContract}
                  onChange={(e) => handleContractSearch(e.target.value)}
                  className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 pl-10"
                  onFocus={() => setShowContractDropdown(true)}
                />
                {loadingData && (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-[#5E5B5B]" />
                )}
              </div>

              {/* Dropdown de Contratos - Precise positioning */}
              {showContractDropdown && (
                <div
                  className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto"
                  style={{ top: "calc(100% + 4px)" }}
                >
                  {loadingData ? (
                    <div className="p-3 text-sm text-gray-500 flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Carregando contratos...
                    </div>
                  ) : contracts.length === 0 ? (
                    <div className="p-3 text-sm text-gray-500">
                      <div>Nenhum contrato encontrado.</div>
                      <div className="text-xs mt-1">
                        Verifique se existem contratos ativos no sistema ou
                        digite manualmente.
                      </div>
                      <button
                        onClick={() => loadApiData()}
                        className="text-blue-500 hover:text-blue-700 text-xs mt-2 underline"
                      >
                        Tentar recarregar contratos
                      </button>
                    </div>
                  ) : filteredContracts.length === 0 ? (
                    <div className="p-3 text-sm text-gray-500">
                      <div>
                        Nenhum contrato encontrado para: "{searchContract}"
                      </div>
                      <div className="text-xs mt-1">
                        Tente outro termo de busca ou digite manualmente.
                      </div>
                    </div>
                  ) : (
                    filteredContracts.map((contract) => (
                      <div
                        key={contract.id}
                        onClick={() => selectContract(contract)}
                        className="p-3 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                      >
                        <div className="font-medium text-sm">
                          {formatContractDisplay(contract, clients)}
                        </div>
                        <div className="text-xs text-gray-500">
                          {contract.client?.razao_social ||
                            `Cliente ${contract.client_id}`}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Informações do Contrato Selecionado */}
            {selectedContract && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="text-sm font-medium text-blue-800 mb-3">
                  Informações do Contrato Selecionado
                </h3>

                {/* Progress Bar */}
                <div className="mb-4">
                  <div className="flex justify-between text-xs text-blue-600 mb-1">
                    <span>Progresso</span>
                    <span>{selectedContract.progress_percentage || 0}%</span>
                  </div>
                  <div className="w-full bg-blue-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{
                        width: `${selectedContract.progress_percentage || 0}%`,
                      }}
                    ></div>
                  </div>
                </div>

                {/* Main highlight: Available quantity */}
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-3">
                  <span className="text-green-700 font-medium text-xs">
                    Quantidade Disponível:
                  </span>
                  <p className="text-green-800 font-bold text-lg">
                    {formatTotalQuantity({
                      ...selectedContract,
                      total_quantity: selectedContract.remaining_quantity
                    })}
                  </p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-blue-600 font-medium">
                      Total do Contrato:
                    </span>
                    <p className="text-blue-800 font-semibold">
                      {formatTotalQuantity(selectedContract)}
                    </p>
                  </div>
                  <div>
                    <span className="text-blue-600 font-medium">Consumido:</span>
                    <p className="text-blue-800 font-semibold">
                      {formatTotalQuantity({
                        ...selectedContract,
                        total_quantity: selectedContract.consumed_quantity
                      })}
                    </p>
                  </div>
                  <div>
                    <span className="text-blue-600 font-medium">Status:</span>
                    <p className="text-blue-800 font-semibold">
                      {selectedContract.status}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Informações Básicas */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-[#485B6B] uppercase tracking-wide">
                Informações da Medição
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1">
                  <DateInput
                    id="date"
                    label="Data"
                    value={formData.date}
                    onChange={(value) => handleInputChange("date", value)}
                    placeholder="dd/mm/aaaa"
                    labelClassName="text-sm font-medium text-[#485B6B]"
                    inputClassName="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <Label className="text-sm font-medium text-[#485B6B]">
                    Tipo do Contrato
                  </Label>
                  <Input
                    type="text"
                    value={
                      formData.tipoMedicao === "TONELADA" ? "Tonelada" :
                      formData.tipoMedicao === "FIXO" ? "Km Rodado" :
                      formData.tipoMedicao === "VIAGEM" ? "Viagem" :
                      "Não especificado"
                    }
                    readOnly
                    className="h-14 bg-[#E8ECEF] rounded-lg border-0 text-gray-700 text-base p-4 cursor-not-allowed"
                  />
                </div>

                {editingMeasurement && (
                  <div className="flex flex-col gap-1">
                    <Label className="text-sm font-medium text-[#485B6B]">
                      Ticket
                    </Label>
                    <Input
                      type="text"
                      value={formData.ticket}
                      onChange={(e) => handleInputChange("ticket", e.target.value)}
                      className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                      placeholder="Ex: 24680"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Dados de Medição */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-[#485B6B] uppercase tracking-wide">
                Dados de Medição
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <Label className="text-sm font-medium text-[#485B6B]">
                    Peso Líquido (Ton.)
                  </Label>
                  <Input
                    type="text"
                    value={formData.net_weight}
                    onChange={(e) => {
                      const value = e.target.value;
                      handleInputChange("net_weight", value);
                      calculateAmount();

                      // Verificar se o valor parece estar em kg ao invés de toneladas
                      const numericValue = parseNumericBR(value);
                      if (!isNaN(numericValue) && numericValue > 100) {
                        setWeightWarning(`Você digitou ${numericValue}. Tem certeza que não é em kg? Se for, divida por 1000 (ex: ${(numericValue / 1000).toFixed(3)} ton)`);
                      } else {
                        setWeightWarning(null);
                      }
                    }}
                    className={`h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 ${weightWarning ? 'ring-2 ring-orange-400' : ''}`}
                    placeholder="Ex: 2.5"
                  />
                  {weightWarning && (
                    <p className="text-xs text-orange-600 mt-1 bg-orange-50 p-2 rounded">
                      ⚠️ {weightWarning}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  <Label className="text-sm font-medium text-[#485B6B]">
                    Disposição Final
                  </Label>
                  <Input
                    type="text"
                    value={formData.final_disposition}
                    onChange={(e) => {
                      const formatted = formatCurrencyBRL(e.target.value);
                      handleInputChange("final_disposition", formatted);
                      calculateAmount();
                    }}
                    className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                    placeholder="Ex: R$ 150,00"
                    inputMode="numeric"
                  />
                </div>
              </div>
            </div>

            {/* Kilometragem e Custo da Viagem */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-[#485B6B] uppercase tracking-wide">
                Transporte
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <Label className="text-sm font-medium text-[#485B6B]">
                    Kilometragem
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      placeholder="Inicial"
                      className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                      value={formData.kmInicial ?? ""}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          kmInicial: e.target.value,
                          km: `${e.target.value}-${prev.kmFinal ?? ""}`,
                        }))
                      }
                    />
                    <Input
                      type="number"
                      placeholder="Final"
                      className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                      value={formData.kmFinal ?? ""}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          kmFinal: e.target.value,
                          km: `${prev.kmInicial ?? ""}-${e.target.value}`,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <Label className="text-sm font-medium text-[#485B6B]">
                    Custo da Viagem
                  </Label>
                  <Input
                    type="text"
                    placeholder="R$ 0,00"
                    className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4"
                    value={formData.custoViagem}
                    onChange={(e) => {
                      const formatted = formatCurrencyBRL(e.target.value);
                      handleInputChange("custoViagem", formatted);
                    }}
                    inputMode="numeric"
                  />
                </div>
              </div>
            </div>

            {/* Valores Financeiros */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-[#485B6B] uppercase tracking-wide">
                Valores Financeiros
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <Label className="text-sm font-medium text-[#485B6B]">
                    Alíquota (%)
                  </Label>
                  <Input
                    type="text"
                    value={formData.aliquot}
                    onChange={(e) => {
                      const formatted = formatPercent(e.target.value);
                      handleInputChange("aliquot", formatted);
                    }}
                    disabled={!!selectedContract}
                    className={`h-14 rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 ${
                      selectedContract
                        ? "bg-gray-100 cursor-not-allowed opacity-75"
                        : "bg-[#E8ECEF]"
                    }`}
                    placeholder="Ex: 5%"
                    inputMode="decimal"
                  />
                </div>
              </div>

              {/* Valor a Pagar - Destaque */}
              <div className="flex flex-col gap-1">
                <Label className="text-sm font-medium text-[#485B6B]">
                  Valor a Pagar
                </Label>
              <Input
                  type="text"
                  value={
                    formData.amount_to_pay
                      ? `R$ ${Number(formData.amount_to_pay).toLocaleString(
                          "pt-BR",
                          {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          }
                        )}`
                      : ""
                  }
                  onChange={(e) => {
                    const value = e.target.value
                      .replace("R$ ", "")
                      .replace(/\./g, "")
                      .replace(",", ".");
                    handleInputChange("amount_to_pay", value);
                  }}
                  disabled={!!selectedContract}
                  className={`h-12 px-4 py-2 text-lg font-semibold rounded-lg ${
                    selectedContract
                      ? "bg-gray-100 text-gray-700 border-2 border-gray-300 cursor-not-allowed opacity-75"
                      : "text-pink-700 bg-pink-50 border-2 border-pink-200 focus:border-pink-400 focus:ring-1 focus:ring-pink-400"
                  }`}
                  placeholder="R$ 0,00"
                />
              </div>
            </div>

            {/* Motorista e Placa */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-[#485B6B] uppercase tracking-wide">
                Motorista e Veículo
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1 relative">
                <Label className="text-sm font-medium text-[#485B6B]">
                  Motorista
                </Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5E5B5B]" />
                  <Input
                    placeholder="Pesquise o motorista"
                    value={searchDriver}
                    onChange={(e) => handleDriverSearch(e.target.value)}
                    className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 pl-10"
                    onFocus={() => setShowDriverDropdown(true)}
                  />
                  {loadingData && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-[#5E5B5B]" />
                  )}
                </div>

                {/* Dropdown de Motoristas */}
                {showDriverDropdown && (
                  <div
                    className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto"
                    style={{ top: "calc(100% + 4px)" }}
                  >
                    {filteredDrivers.length === 0 ? (
                      <div className="p-3 text-sm text-gray-500">
                        Nenhum motorista encontrado
                      </div>
                    ) : (
                      filteredDrivers.map((driver) => (
                        <button
                          key={driver.id}
                          type="button"
                          tabIndex={0}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            selectDriver(driver);
                          }}
                          className="w-full text-left p-3 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                        >
                          <div className="font-medium text-sm">
                            {driver.nome}
                          </div>
                          <div className="text-xs text-gray-500">
                            CPF: {driver.cpf}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1 vehicle-search relative">
                <Label className="text-sm font-medium text-[#485B6B]">
                  Placa / Veículo
                </Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5E5B5B]" />
                  <Input
                    placeholder="Pesquise por placa, marca ou modelo"
                    value={searchVehicle}
                    onChange={(e) => handleVehicleSearch(e.target.value)}
                    className="h-14 bg-[#E8ECEF] rounded-lg border-0 placeholder:text-[#5E5B5B] text-base p-4 pl-10"
                    onFocus={() => setShowVehicleDropdown(true)}
                  />
                  {loadingData && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-[#5E5B5B]" />
                  )}
                </div>

                {/* Dropdown de Veículos */}
                {showVehicleDropdown && (
                  <div
                    className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto"
                    style={{ top: "calc(100% + 4px)" }}
                  >
                    {filteredVehicles.length === 0 ? (
                      <div className="p-3 text-sm text-gray-500">
                        Nenhum veículo encontrado
                      </div>
                    ) : (
                      filteredVehicles.map((vehicle) => (
                        <div
                          key={vehicle.id}
                          onClick={() => selectVehicle(vehicle)}
                          className="p-3 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                        >
                          <div className="font-medium text-sm">
                            {vehicle.placa}
                          </div>
                          <div className="text-xs text-gray-500">
                            {vehicle.marca} {vehicle.modelo}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
              </div>
            </div>

            {/* SEÇÃO DE STATUS - Visível apenas no modo de edição */}
            {editingMeasurement && (
              <div className="space-y-4 border-t border-gray-200 pt-6">
                <h3 className="text-sm font-semibold text-[#485B6B] uppercase tracking-wide">
                  Status da Medição
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <Label className="text-sm font-medium text-[#485B6B]">
                      Status Atual
                    </Label>
                    <select
                      value={formData.status || "Em Aberto"}
                      onChange={(e) => {
                        console.log("Status changed to:", e.target.value);
                        handleInputChange("status", e.target.value);
                      }}
                      className="h-14 bg-white border-2 border-gray-300 focus:border-pink-400 rounded-lg px-4 text-base cursor-pointer hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-pink-400/20"
                    >
                      <option value="Em Aberto">Em Aberto</option>
                      <option value="Pendente">Pendente</option>
                      <option value="Em Andamento">Em Andamento</option>
                      <option value="Concluído">Concluído</option>
                    </select>
                    <p className="text-xs text-gray-500">
                      Altere o status conforme o andamento da medição
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* SEÇÃO DE ANEXOS */}
            <div className="border-t border-gray-200 pt-6">
              <MeasurementAttachments
                measurementId={editingMeasurement?.id}
                attachments={attachments}
                onAttachmentsChange={setAttachments}
                disabled={loading}
                maxFiles={10}
                maxFileSize={10}
              />
            </div>

            <div className="flex justify-start gap-4 mt-6">
              <Button
                type="button"
                onClick={handleSave}
                disabled={loading || loadingData}
                 className="w-full md:w-[226px] bg-[#FD0544] text-white hover:bg-[#FD0544]/90 rounded-xl h-12 text-base font-semibold gap-2 cursor-pointer"
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <Save size={20} />
                Salvar dados
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={onClose}
                className="w-full md:w-[107px] rounded-xl h-12 text-base font-semibold text-[#5E5B5B] cursor-pointer"
              >
                Cancelar
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
