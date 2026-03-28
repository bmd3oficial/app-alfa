"use client";
import "@/app/globals.css";
import {
  Home,
  GitCompareArrows as Strategy,
  Truck,
  Wallet,
  FileText,
  AlertTriangle,
  Users,
  ChevronDown,
  ChevronRight,
  Building2,
  Factory,
  LogOut,
  Menu,
  X,
  Car,
  Wrench,
  UserCheck,
  Fuel,
  Receipt,
  Settings,
  ClipboardList,
} from "lucide-react";
import { useState, useEffect } from "react";
import Image from "next/image";
import api from "../lib/api";

interface SidebarProps {
  activeItem?: string;
  onItemClick?: (item: string) => void;
  onCollapseChange?: (collapsed: boolean) => void;
}

export default function Sidebar({
  activeItem = "dashboard",
  onItemClick,
  onCollapseChange,
}: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    name?: string;
    email?: string;
  } | null>(null);
  const [operacoesExpanded, setOperacoesExpanded] = useState(false);
  const [frotaExpanded, setFrotaExpanded] = useState(false);
  const [financeiroExpanded, setFinanceiroExpanded] = useState(false);
  const [medicoesExpanded, setMedicoesExpanded] = useState(false);
  const [contratosExpanded, setContratosExpanded] = useState(false);

  useEffect(() => {
    const getCurrentUser = async () => {
      try {
        // Session cookie is sent automatically — no token check needed
        const response = await api.get("/api/v1/auth/me");
        const data = response.data?.data || response.data;
        setCurrentUser(data);
      } catch (error) {
        console.error("Erro ao carregar dados do usuário:", error);
        // Try loading from localStorage as fallback
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
          try { setCurrentUser(JSON.parse(storedUser)); } catch { /* ignore parse error */ }
        } else {
          setCurrentUser({
            name: "Usuário",
            email: "usuario@alfa.com",
          });
        }
      }
    };

    getCurrentUser();
  }, []);

  useEffect(() => {
    if (onCollapseChange) {
      onCollapseChange(isCollapsed);
    }
  }, [isCollapsed, onCollapseChange]);

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: Home },
    {
      id: "operacoes",
      label: "Cadastro",
      icon: Strategy,
      hasSubmenu: true,
      submenu: [
        { id: "clientes", label: "Clientes", icon: Building2 },
        { id: "fornecedores", label: "Fornecedores", icon: Factory },
      ],
    },
        {
      id: "contratos",
      label: "Contratos",
      icon: FileText,
      hasSubmenu: true,
      submenu: [
        { id: "contratos-clientes", label: "Contratos de Clientes", icon: FileText },
        { id: "contratos-fornecedores", label: "Contratos de Fornecedores", icon: FileText },
      ],
    },
    {
      id: "frota",
      label: "Frota",
      icon: Truck,
      hasSubmenu: true,
      submenu: [
        { id: "veiculos", label: "Veículos", icon: Car },
        { id: "implementos", label: "Implementos", icon: Wrench },
        { id: "motoristas", label: "Motoristas", icon: UserCheck },
        { id: "abastecimentos", label: "Abastecimentos", icon: Fuel },
      ],
    },
    {
      id: "financeiro",
      label: "Financeiro",
      icon: Wallet,
      hasSubmenu: true,
      submenu: [
        { id: "transacoes", label: "Resumo", icon: Receipt },
        { id: "contas-pagar", label: "Contas a Pagar", icon: Receipt },
        { id: "contas-receber", label: "Contas a Receber", icon: Receipt },
        { id: "parametros-financeiro", label: "Parâmetros", icon: Settings },
      ],
    },
    {
      id: "medicoes",
      label: "Medições",
      icon: FileText,
      hasSubmenu: true,
      submenu: [
        { id: "medicoes-lista", label: "Medições", icon: FileText },
        { id: "ordem-servico-medicoes", label: "Ordem de Serviço Medições", icon: ClipboardList },
      ],
    },
    { id: "ocorrencias", label: "Ocorrências", icon: AlertTriangle },
  ];

  const bottomMenuItems: Array<{
    id: string;
    label: string;
    icon: React.ComponentType<{ size?: number }>;
  }> = [
    { id: "acesso", label: "Acesso", icon: Users },
    { id: "logs", label: "Logs", icon: FileText },
  ];

  const handleItemClick = (itemId: string) => {
    if (isCollapsed && itemId === "operacoes") {
      if (onItemClick) {
        onItemClick("clientes");
      }
      return;
    }

    if (isCollapsed && itemId === "frota") {
      if (onItemClick) {
        onItemClick("veiculos");
      }
      return;
    }

    if (isCollapsed && itemId === "financeiro") {
      if (onItemClick) {
        onItemClick("transacoes");
      }
      return;
    }

    if (isCollapsed && itemId === "medicoes") {
      if (onItemClick) {
        onItemClick("medicoes-lista");
      }
      return;
    }

    if (itemId === "operacoes") {
      setOperacoesExpanded(!operacoesExpanded);
      return;
    }
    if (itemId === "frota") {
      setFrotaExpanded(!frotaExpanded);
      return;
    }
    if (itemId === "financeiro") {
      setFinanceiroExpanded(!financeiroExpanded);
      return;
    }
    if (itemId === "medicoes") {
      setMedicoesExpanded(!medicoesExpanded);
      return;
    }
    if (itemId === "contratos") {
      setContratosExpanded(!contratosExpanded);
      return;
    }
    
    // CORREÇÃO: Removida a lógica específica problemática
    // A lógica padrão abaixo já redireciona corretamente para o itemId
    
    if (onItemClick) {
      onItemClick(itemId);
    }
  };

  return (
    <div className="relative">
      {/* Botão de hambúrguer posicionado fora do container com overflow */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -right-3 top-4 bg-[#FD0544] text-white p-1.5 rounded-full z-10 hover:bg-red-700 transition-colors shadow-lg hidden lg:block"
      >
        {isCollapsed ? <Menu size={14} /> : <X size={14} />}
      </button>

      {/* Container da sidebar */}
      <div
        className={`flex flex-col bg-[#1B2228] h-screen transition-all duration-300 ease-in-out ${
          isCollapsed ? "w-20" : "w-64"
        }`}
      >
        {/* Header */}
        <div
          className={`flex flex-col items-center p-4 py-6 ${
            isCollapsed ? "hidden" : "block"
          }`}
        >
          <Image
            src="/alfa-logo.svg"
            alt="Alfa Logo"
            width={90}
            height={40}
            priority
          />
        </div>

        <div
          className={`flex justify-center py-6 ${
            isCollapsed ? "block" : "hidden"
          }`}
        >
          <Image
            src="/alfa-logo.svg"
            alt="Alfa Logo"
            width={40}
            height={40}
            priority
          />
        </div>

        {/* Main Navigation */}
        <nav className="grow px-4 overflow-y-auto">
          <ul className="space-y-2">
            {menuItems.map((item: any) => {
              const Icon = item.icon;
              const isActive = activeItem === item.id;
              const hasSubmenu = item.hasSubmenu && !isCollapsed;

              return (
                <li key={item.id}>
                  <a
                    href="#"
                    className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                      isActive && !hasSubmenu
                        ? "bg-[#FD0544] text-white"
                        : "text-gray-300 hover:bg-gray-700 hover:text-white"
                    } ${isCollapsed ? "justify-center" : ""}`}
                    onClick={() => handleItemClick(item.id)}
                  >
                    <Icon size={20} />
                    {!isCollapsed && (
                      <span className="font-medium text-sm">{item.label}</span>
                    )}
                    {hasSubmenu && (
                      <div className="ml-auto">
                        {(item.id === "operacoes" && operacoesExpanded) ||
                        (item.id === "frota" && frotaExpanded) ||
                        (item.id === "financeiro" && financeiroExpanded) ||
                        (item.id === "medicoes" && medicoesExpanded) ||
                        (item.id === "contratos" && contratosExpanded) ? (
                          <ChevronDown size={16} className="text-gray-400" />
                        ) : (
                          <ChevronRight size={16} className="text-gray-400" />
                        )}
                      </div>
                    )}
                  </a>

                  {/* Submenu */}
                  {hasSubmenu &&
                    ((item.id === "operacoes" && operacoesExpanded) ||
                      (item.id === "frota" && frotaExpanded) ||
                      (item.id === "financeiro" && financeiroExpanded) ||
                      (item.id === "medicoes" && medicoesExpanded) ||
                      (item.id === "contratos" && contratosExpanded)) &&
                    item.submenu && (
                      <ul className="ml-4 mt-2 space-y-1 border-l border-gray-600 pl-4 overflow-hidden">
                        {item.submenu.map((subItem: any) => {
                          const SubIcon = subItem.icon;
                          const isSubActive = activeItem === subItem.id;

                          return (
                            <li key={subItem.id}>
                              <a
                                href="#"
                                className={`flex items-center gap-3 p-2 rounded-lg transition-colors text-sm ${
                                  isSubActive
                                    ? "bg-[#FD0544] text-white"
                                    : "text-gray-400 hover:bg-gray-700 hover:text-white"
                                }`}
                                onClick={() => handleItemClick(subItem.id)}
                              >
                                <SubIcon size={16} />
                                <span className="font-medium">
                                  {subItem.label}
                                </span>
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer Navigation */}
        <div className="px-4 py-4 border-t border-gray-700/50">
          <ul className="space-y-2">
            {bottomMenuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeItem === item.id;
              return (
                <li key={item.id}>
                  <a
                    href="#"
                    className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                      isActive
                        ? "bg-[#FD0544] text-white"
                        : "text-gray-400 hover:bg-gray-700 hover:text-white"
                    } ${isCollapsed ? "justify-center" : ""}`}
                    onClick={() => handleItemClick(item.id)}
                  >
                    <Icon size={18} />
                    {!isCollapsed && (
                      <span className="font-medium text-xs">{item.label}</span>
                    )}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>

        {/* User Profile / Logout */}
        <div className="px-4 py-4 border-t border-gray-700/50">
          <a
            href="#"
            className={`flex items-center gap-3 p-2 rounded-lg transition-colors text-gray-300 hover:bg-gray-700 hover:text-white ${
              isCollapsed ? "justify-center" : ""
            }`}
            onClick={() => handleItemClick("sair")}
          >
            {currentUser?.name ? (
              <div className="w-8 h-8 rounded-full bg-[#FD0544] flex items-center justify-center text-white font-bold text-sm">
                {currentUser.name
                  .split(" ")
                  .map((n: string) => n[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
            ) : (
              <div className="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center text-white font-bold text-sm">
                U
              </div>
            )}
            {!isCollapsed && (
              <div className="grow">
                <span className="font-semibold text-sm block">
                  {currentUser?.name || "Carregando..."}
                </span>
                {currentUser?.email && (
                  <span className="text-xs text-gray-400 block truncate">
                    {currentUser.email}
                  </span>
                )}
              </div>
            )}
            {!isCollapsed && <LogOut size={18} className="text-red-400" />}
          </a>
        </div>
      </div>
    </div>
  );
}