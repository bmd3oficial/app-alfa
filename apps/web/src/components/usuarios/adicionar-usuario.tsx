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
import { Card, CardContent } from "../ui/card";
import { toast } from "sonner";
import { userService, permissionService } from "@/lib/api";

interface PermissionGroup {
  id: number;
  name: string;
  description: string | null;
}

interface AdicionarUsuarioProps {
  isOpen: boolean;
  onClose: () => void;
  onUserAdded?: () => void;
}

interface UserFormData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  permission_group: string;
}

// Regex para validação de email, telefone e senha
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\(\d{2}\) \d{4,5}-\d{4}$/;

// Função de validação mais robusta
const validateForm = (data: UserFormData) => {
  if (!data.name.trim()) {
    return "Nome é obrigatório.";
  }
  if (!data.email.trim() || !EMAIL_REGEX.test(data.email.trim())) {
    return "Por favor, insira um e-mail válido.";
  }
  if (!data.phone.trim() || !PHONE_REGEX.test(data.phone.trim())) {
    return "Por favor, insira um número de telefone válido no formato (DD) 99999-9999.";
  }
  if (!data.permission_group) {
    return "O nível de acesso é obrigatório.";
  }
  if (!data.password.trim()) {
    return "A senha é obrigatória.";
  }
  if (data.password.length < 8) {
    return "A senha deve ter no mínimo 8 caracteres.";
  }
  if (data.password !== data.confirmPassword) {
    return "As senhas não coincidem.";
  }

  return null;
};

export default function AdicionarUsuario({
  isOpen,
  onClose,
  onUserAdded,
}: AdicionarUsuarioProps) {
  const [loading, setLoading] = useState(false);
  const [permissionGroups, setPermissionGroups] = useState<PermissionGroup[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [formData, setFormData] = useState<UserFormData>({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    permission_group: "",
  });

  // Load permission groups when modal opens
  useEffect(() => {
    if (isOpen) {
      loadPermissionGroups();
    }
  }, [isOpen]);

  const loadPermissionGroups = async () => {
    setLoadingGroups(true);
    try {
      const groups = await permissionService.getPermissionGroups();
      setPermissionGroups(groups);
    } catch (error) {
      console.error("Error loading permission groups:", error);
      toast.error("Erro ao carregar grupos de permissão");
    } finally {
      setLoadingGroups(false);
    }
  };

  if (!isOpen) return null;

  const handleInputChange = (field: keyof UserFormData, value: string) => {
    if (field === "phone") {
      let formattedValue = value.replace(/\D/g, "");
      if (formattedValue.length > 0) {
        formattedValue = `(${formattedValue.substring(
          0,
          2
        )}) ${formattedValue.substring(2, 7)}-${formattedValue.substring(
          7,
          11
        )}`;
      }
      setFormData((prev) => ({
        ...prev,
        [field]: formattedValue,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [field]: value,
      }));
    }
  };

  const handleSelectChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      permission_group: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationError = validateForm(formData);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setLoading(true);
    try {
      // Find the selected group to get its name for the role field
      const selectedGroup = permissionGroups.find(
        (g) => g.id === parseInt(formData.permission_group)
      );

      const userData = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password.trim(),
        contato: formData.phone.trim(),
        role: selectedGroup?.name || "Usuário",
        status: "active",
        is_active: true,
        permission_group_ids: [parseInt(formData.permission_group)],
      };

      await userService.createUser(userData);
      toast.success("Usuário criado com sucesso!");
      onUserAdded?.();
      onClose();

      setFormData({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
        phone: "",
        permission_group: "",
      });
    } catch (error: unknown) {
      console.error("Error creating user:", error);

      let errorMessage = "Erro ao criar usuário.";
      const err = error as {
        response?: { data?: { detail?: { msg: string }[] | string } };
      };

      if (err.response?.data?.detail) {
        if (Array.isArray(err.response.data.detail)) {
          errorMessage = err.response.data.detail
            .map((err: { msg: string }) => err.msg || String(err))
            .join(", ");
        } else {
          errorMessage = String(err.response.data.detail);
        }
      } else if ((error as Error).message) {
        errorMessage = (error as Error).message;
      }

      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-4">
        <div className="w-full max-w-5xl mx-auto">
          <form onSubmit={handleSubmit} className="space-y-6 p-0">
            <Card className="bg-white rounded-4xl overflow-x-auto">
              <CardContent className="space-y-4 md:space-y-6 min-w-[300px] md:min-w-[700px] overflow-y-auto max-h-[90vh] p-4 md:p-6 scrollbar-hide">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg md:text-xl font-poppins font-medium text-black">
                    Cadastro de Novo Usuário
                  </h2>
                  <button
                    className="text-[#FD0544] text-lg font-bold"
                    type="button"
                    onClick={onClose}
                  >
                    ✕
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label
                      className="font-poppins font-medium text-[#485B6B] p-1 mb-2"
                      htmlFor="razao"
                    >
                      Nome Completo *
                    </Label>
                    <Input
                      id="razao"
                      className="bg-[#E8ECEF] py-6 border-none"
                      placeholder="Ex: João Silva"
                      value={formData.name}
                      onChange={(e) =>
                        handleInputChange("name", e.target.value)
                      }
                    />
                  </div>

                  <div>
                    <Label
                      className="font-poppins font-medium text-[#485B6B] p-1 mb-2"
                      htmlFor="email"
                    >
                      Email *
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      className="bg-[#E8ECEF] py-6 border-none"
                      placeholder="Ex: email@email.com"
                      value={formData.email}
                      onChange={(e) =>
                        handleInputChange("email", e.target.value)
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label
                      className="font-poppins font-medium text-[#485B6B] p-1 mb-2"
                      htmlFor="telefone"
                    >
                      Contato *
                    </Label>
                    <Input
                      id="telefone"
                      className="bg-[#E8ECEF] py-6 border-none"
                      placeholder="(00) 00000-0000"
                      value={formData.phone}
                      onChange={(e) =>
                        handleInputChange("phone", e.target.value)
                      }
                    />
                  </div>

                  <div className="flex-1 w-full">
                    <Label
                      className="font-poppins font-medium text-[#485B6B] mb-2"
                      htmlFor="estado"
                    >
                      Permissões/Nível de Acesso *
                    </Label>
                    <Select
                      value={formData.permission_group}
                      onValueChange={handleSelectChange}
                      disabled={loadingGroups}
                    >
                      <SelectTrigger
                        className="bg-[#E8ECEF] text-[#5E5B5B] hover:*:text-[black] py-6 px-10 border border-[#5E5B5B] w-full"
                        id="estado"
                      >
                        <SelectValue
                          className="text-[#5E5B5B]"
                          placeholder={loadingGroups ? "Carregando..." : "Selecione o nível"}
                        />
                      </SelectTrigger>
                      <SelectContent className="bg-[#E8ECEF] border-none">
                        {permissionGroups.map((group) => (
                          <SelectItem key={group.id} value={group.id.toString()}>
                            {group.name}
                          </SelectItem>
                        ))}
                        {permissionGroups.length === 0 && !loadingGroups && (
                          <SelectItem value="no-groups" disabled>
                            Nenhum grupo disponível
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label
                      className="font-poppins font-medium text-[#485B6B] p-1 mb-2"
                      htmlFor="password"
                    >
                      Senha *
                    </Label>
                    <Input
                      id="password"
                      type="password"
                      className="bg-[#E8ECEF] py-6 border-none"
                      placeholder="Ex: senha123"
                      value={formData.password}
                      onChange={(e) =>
                        handleInputChange("password", e.target.value)
                      }
                    />
                  </div>

                  <div>
                    <Label
                      className="font-poppins font-medium text-[#485B6B] p-1 mb-2"
                      htmlFor="confirmPassword"
                    >
                      Confirmar Senha *
                    </Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      className="bg-[#E8ECEF] py-6 border-none"
                      placeholder="Ex: senha123"
                      value={formData.confirmPassword}
                      onChange={(e) =>
                        handleInputChange("confirmPassword", e.target.value)
                      }
                    />
                  </div>
                </div>

                <div className="justify-center text-center rounded-full h-[1px] border-[1px] border-[#E8ECEF] bg-gray-200"></div>

                <div className="flex flex-col sm:flex-row justify-start gap-2 pt-4">
                  <Button
                    type="submit"
                    className="w-full sm:w-auto bg-[#FD0544] text-white hover:bg-[#FD0544]/90"
                    disabled={loading}
                  >
                    {loading ? "Criando..." : "Completar cadastro"}
                  </Button>
                  <Button
                    type="button"
                    className="w-full sm:w-auto text-[#485B6B]"
                    variant="ghost"
                    onClick={onClose}
                  >
                    Cancelar
                  </Button>
                </div>
              </CardContent>
            </Card>
          </form>
        </div>
      </div>
    </>
  );
}
