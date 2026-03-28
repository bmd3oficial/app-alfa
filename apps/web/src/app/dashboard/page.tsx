"use client";

import Dashboard from "../../pages-dashboard/dashboard";
import ClientesPage from "../../pages-dashboard/clientes";
import FornecedoresPage from "../../pages-dashboard/fornecedores";
import Sidebar from "../../layout/sidebar";
import VeiculosPage from "../../pages-dashboard/veiculos";
import ImplementosPage from "../../pages-dashboard/implementos";
import MotoristasPage from "../../pages-dashboard/motoristas";
import AbastecimentosPage from "../../pages-dashboard/abastecimentos";
import ContasPagarPage from "../../pages-dashboard/contas-pagar";
import ContasReceberPage from "../../pages-dashboard/contas-receber";
import ContasPage from "../../pages-dashboard/contas";
import TransacoesPage from "../../pages-dashboard/transacoes";
import MetodosPage from "../../pages-dashboard/metodos";
import ParametrosFinanceiroPage from "../../pages-dashboard/parametros-financeiro";
import MedicoesPage from "../../pages-dashboard/medicoes";
import OcorrenciasPage from "../../pages-dashboard/ocorrencias";
import UsuariosPage from "../../pages-dashboard/usuarios";
import { useState, useEffect } from "react";
import { Menu, HelpCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import ContratosPage from "@/pages-dashboard/contratos";
import ContratosFornecedoresPage from "@/pages-dashboard/contratos-fornecedores";
import LogsPage from "@/pages-dashboard/logs";
import OrdemServicoPage from "@/pages-dashboard/ordem-servico";
import { NotificationProvider } from "@/components/notifications/notification-provider";
import { NotificationBell } from "@/components/notifications/notification-bell";

export default function DashboardPage() {
  const [activeItem, setActiveItem] = useState("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const router = useRouter();

  // Aplicar classes de background ao body e html
  useEffect(() => {
    document.body.classList.add("dashboard-body");
    document.documentElement.classList.add("dashboard-html");

    // Cleanup quando o componente desmontar
    return () => {
      document.body.classList.remove("dashboard-body");
      document.documentElement.classList.remove("dashboard-html");
    };
  }, []);

  const handleLogout = async () => {
    try {
      // Call backend logout to invalidate session cookie
      const { authService } = await import("@/lib/api");
      await authService.logout();

      // Clear any local state
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      }

      toast.success("Logout realizado com sucesso");
      router.push("/");
    } catch (error) {
      console.error("Erro ao fazer logout:", error);
      // Even if backend call fails, clear local state and redirect
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      }
      toast.error("Erro ao fazer logout");
      router.push("/");
    }
  };

  const handleItemClick = (itemId: string) => {
    if (itemId === "sair") {
      handleLogout();
      return;
    }

    setActiveItem(itemId);
    if (window.innerWidth < 1024) {
      setMobileMenuOpen(false);
    }
  };

  return (
    <NotificationProvider>
    <div className="min-h-screen flex bg-[#1E252B]">
      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="" onClick={() => setMobileMenuOpen(false)}></div>
      )}

      {/* Sidebar */}
      <div
        className={`fixed top-0 left-0 h-screen z-11 transition-transform transform ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        <Sidebar
          activeItem={activeItem}
          onItemClick={handleItemClick}
          onCollapseChange={setSidebarCollapsed}
        />
      </div>

      <div
        className={`flex-1 flex flex-col p-6 lg:p-8 bg-[#1E252B] relative z-auto transition-all duration-300 ${
          sidebarCollapsed ? "lg:ml-20" : "lg:ml-64"
        }`}
      >
        <button
          className="lg:hidden text-white mb-4 self-start"
          onClick={() => setMobileMenuOpen(true)}
        >
          <Menu size={24} />
        </button>
        <div className="grow">
          <div key={activeItem}>
              {activeItem === "dashboard" && <Dashboard />}
              {/* {activeItem === "operacoes" && <Operations />} */}
              {activeItem === "clientes" && <ClientesPage />}
              {activeItem === "fornecedores" && <FornecedoresPage />}
              {activeItem === "contratos-clientes" && <ContratosPage />}
              {activeItem === "contratos-fornecedores" && (
                <ContratosFornecedoresPage />
              )}
              {/* {activeItem === "frota" && <Frota />} */}
              {activeItem === "veiculos" && <VeiculosPage />}
              {activeItem === "implementos" && <ImplementosPage />}
              {activeItem === "motoristas" && <MotoristasPage />}
              {activeItem === "abastecimentos" && <AbastecimentosPage />}
              {/* {activeItem === "financeiro" && <FinanceiroPage />} */}
              {activeItem === "contas-pagar" && <ContasPagarPage />}
              {activeItem === "contas-receber" && <ContasReceberPage />}
              {activeItem === "contas" && <ContasPage />}
              {activeItem === "transacoes" && <TransacoesPage />}
              {activeItem === "metodos" && <MetodosPage />}
              {activeItem === "parametros-financeiro" && (
                <ParametrosFinanceiroPage />
              )}
              {activeItem === "medicoes" && <MedicoesPage />}
              {activeItem === "medicoes-lista" && <MedicoesPage />}{" "}
              {/* ← ADICIONE ESTE CASO */}
              {activeItem === "ordem-servico-medicoes" && (
                <OrdemServicoPage />
              )}{" "}
              {/* ← ADICIONE ESTE CASO */}
              {activeItem === "ocorrencias" && <OcorrenciasPage />}
              {activeItem === "acesso" && <UsuariosPage />}
              {activeItem === "logs" && <LogsPage />}
              {activeItem === "configuracoes" && (
                <div className="min-h-screen flex bg-gray-50">
                  <div className="flex-1 p-6 lg:p-8 overflow-auto">
                    <div className="mb-8">
                      <h1 className="text-2xl font-bold text-gray-800">
                        Configurações
                      </h1>
                      <p className="text-gray-500">Configure o sistema</p>
                    </div>
                  </div>
                </div>
              )}
              {activeItem === "suporte" && (
                <div className="flex flex-col flex-1 p-4 gap-4 font-poppins h-full">
                  <div className="bg-white rounded-2xl p-6 flex-1">
                    <div className="mb-6">
                      <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <HelpCircle className="w-6 h-6 text-[#FD0544]" />
                        Suporte Técnico
                      </h1>
                      <p className="text-gray-500">
                        Entre em contato conosco para obter ajuda
                      </p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Contact Information */}
                      <div className="space-y-6">
                        <div className="bg-gray-50 rounded-lg p-4">
                          <h3 className="font-semibold text-gray-800 mb-3">
                            Informações de Contato
                          </h3>
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">Email:</span>
                              <span className="text-blue-600">
                                suporte@alfa.com
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">Telefone:</span>
                              <span>(11) 99999-9999</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">Horário:</span>
                              <span>Segunda a Sexta, 8h às 18h</span>
                            </div>
                          </div>
                        </div>

                        <div className="bg-blue-50 rounded-lg p-4">
                          <h3 className="font-semibold text-blue-800 mb-3">
                            FAQ - Perguntas Frequentes
                          </h3>
                          <div className="space-y-3 text-sm">
                            <div>
                              <p className="font-medium text-blue-800">
                                Como resetar minha senha?
                              </p>
                              <p className="text-blue-600">
                                Entre em contato com o administrador do sistema.
                              </p>
                            </div>
                            <div>
                              <p className="font-medium text-blue-800">
                                Como exportar relatórios?
                              </p>
                              <p className="text-blue-600">
                                Use os botões de exportação em cada módulo.
                              </p>
                            </div>
                            <div>
                              <p className="font-medium text-blue-800">
                                Problemas de acesso?
                              </p>
                              <p className="text-blue-600">
                                Verifique suas permissões com o administrador.
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Support Form */}
                      <div className="bg-gray-50 rounded-lg p-4">
                        <h3 className="font-semibold text-gray-800 mb-4">
                          Enviar Solicitação
                        </h3>
                        <form className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Tipo de Problema
                            </label>
                            <select className="w-full p-3 border border-gray-300 rounded-lg">
                              <option>Selecione o tipo</option>
                              <option>Problema técnico</option>
                              <option>Dúvida sobre funcionalidade</option>
                              <option>Solicitação de acesso</option>
                              <option>Erro no sistema</option>
                              <option>Outro</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Prioridade
                            </label>
                            <select className="w-full p-3 border border-gray-300 rounded-lg">
                              <option>Baixa</option>
                              <option>Média</option>
                              <option>Alta</option>
                              <option>Crítica</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Descrição do Problema
                            </label>
                            <textarea
                              className="w-full p-3 border border-gray-300 rounded-lg h-32 resize-none"
                              placeholder="Descreva detalhadamente o problema ou dúvida..."
                            ></textarea>
                          </div>

                          <button
                            type="submit"
                            className="w-full bg-[#FD0544] text-white py-3 px-4 rounded-lg hover:bg-[#E0043A] transition-colors font-medium"
                          >
                            Enviar Solicitação
                          </button>
                        </form>
                      </div>
                    </div>

                    <div className="mt-6 text-center text-sm text-gray-500">
                      Sistema de Gestão Alfa - Versão 1.0.0
                    </div>
                  </div>
                </div>
              )}
          </div>
        </div>
      </div>
      <NotificationBell />
    </div>
    </NotificationProvider>
  );
}
