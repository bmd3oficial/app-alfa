"use client";

import React, { useState } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { X, Eye, EyeOff, Lock, Shield, ShieldOff } from "lucide-react";
import { userService } from "@/lib/api";
import { toast } from "sonner";

interface ModificarSenhaProps {
  isOpen: boolean;
  onClose: () => void;
  userData?: Record<string, unknown>;
}

interface FormData {
  newPassword: string;
  confirmPassword: string;
  skipSecurity: boolean;
}

interface FormErrors {
  newPassword?: string;
  confirmPassword?: string;
}

interface SecurityScore {
  score: number;
  level: "Muito Fraca" | "Fraca" | "Média" | "Forte" | "Muito Forte";
  color: string;
  details: {
    length: number;
    hasLowercase: boolean;
    hasUppercase: boolean;
    hasNumbers: boolean;
    hasSymbols: boolean;
    hasRepeatedChars: boolean;
    hasSequentialChars: boolean;
  };
}

export default function ModificarSenha({
  isOpen,
  onClose,
  userData,
}: ModificarSenhaProps) {
  const [isClosing, setIsClosing] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [hasStartedTyping, setHasStartedTyping] = useState(false);
  const [showSecurityPanel, setShowSecurityPanel] = useState(false);

  const [formData, setFormData] = useState<FormData>({
    newPassword: "",
    confirmPassword: "",
    skipSecurity: true,
  });

  const [errors, setErrors] = useState<FormErrors>({});

  // Calculate security score
  const calculateSecurityScore = (password: string): SecurityScore => {
    if (!password) {
      return {
        score: 0,
        level: "Muito Fraca",
        color: "bg-red-500",
        details: {
          length: 0,
          hasLowercase: false,
          hasUppercase: false,
          hasNumbers: false,
          hasSymbols: false,
          hasRepeatedChars: false,
          hasSequentialChars: false,
        },
      };
    }

    const details = {
      length: password.length,
      hasLowercase: /[a-z]/.test(password),
      hasUppercase: /[A-Z]/.test(password),
      hasNumbers: /\d/.test(password),
      hasSymbols: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
      hasRepeatedChars: /(.)\1{2,}/.test(password),
      hasSequentialChars:
        /(abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz|123|234|345|456|567|678|789|012)/i.test(
          password
        ),
    };

    let score = 0;

    // Length points (0-30 points)
    if (details.length >= 16) score += 30;
    else if (details.length >= 14) score += 28;
    else if (details.length >= 12) score += 25;
    else if (details.length >= 10) score += 20;
    else if (details.length >= 8) score += 15;
    else if (details.length >= 6) score += 10;
    else if (details.length >= 4) score += 5;

    // Character variety points (0-40 points)
    if (details.hasLowercase) score += 10;
    if (details.hasUppercase) score += 10;
    if (details.hasNumbers) score += 10;
    if (details.hasSymbols) score += 10;

    // Complexity bonus (0-30 points)
    if (
      details.length >= 12 &&
      details.hasLowercase &&
      details.hasUppercase &&
      details.hasNumbers &&
      details.hasSymbols
    )
      score += 30;
    else if (
      details.length >= 10 &&
      details.hasLowercase &&
      details.hasUppercase &&
      details.hasNumbers &&
      details.hasSymbols
    )
      score += 25;
    else if (
      details.length >= 8 &&
      details.hasLowercase &&
      details.hasUppercase &&
      details.hasNumbers
    )
      score += 20;

    // Penalties (can go below 0, but we'll cap at 0)
    if (details.hasRepeatedChars) score -= 5;
    if (details.hasSequentialChars) score -= 10;

    // Ensure score is between 0 and 100
    score = Math.max(0, Math.min(100, score));

    // Determine level and color
    let level: SecurityScore["level"];
    let color: string;

    if (score >= 90) {
      level = "Muito Forte";
      color = "bg-green-500";
    } else if (score >= 70) {
      level = "Forte";
      color = "bg-green-400";
    } else if (score >= 50) {
      level = "Média";
      color = "bg-yellow-500";
    } else if (score >= 30) {
      level = "Fraca";
      color = "bg-orange-500";
    } else {
      level = "Muito Fraca";
      color = "bg-red-500";
    }

    return { score, level, color, details };
  };

  const securityScore = calculateSecurityScore(formData.newPassword);

  const handleInputChange = (
    field: keyof FormData,
    value: string | boolean
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    // Mark as started typing when user begins typing password
    if (
      field === "newPassword" &&
      typeof value === "string" &&
      value.length > 0
    ) {
      setHasStartedTyping(true);
    }

    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({
        ...prev,
        [field as keyof FormErrors]: undefined,
      }));
    }
  };

  const toggleSecurityPanel = () => {
    const newShowSecurityPanel = !showSecurityPanel;
    setShowSecurityPanel(newShowSecurityPanel);
    setFormData((prev) => ({
      ...prev,
      skipSecurity: !newShowSecurityPanel,
    }));
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Validate new password
    if (!formData.newPassword.trim()) {
      newErrors.newPassword = "Nova senha é obrigatória";
    } else if (!formData.skipSecurity) {
      // Only validate security if not skipping security
      if (formData.newPassword.length < 8) {
        newErrors.newPassword = "Nova senha deve ter pelo menos 8 caracteres";
      } else if (!/(?=.*[a-z])/.test(formData.newPassword)) {
        newErrors.newPassword =
          "Nova senha deve conter pelo menos uma letra minúscula";
      } else if (!/(?=.*[A-Z])/.test(formData.newPassword)) {
        newErrors.newPassword =
          "Nova senha deve conter pelo menos uma letra maiúscula";
      } else if (!/(?=.*\d)/.test(formData.newPassword)) {
        newErrors.newPassword = "Nova senha deve conter pelo menos um número";
      } else if (!/(?=.*[!@#$%^&*])/.test(formData.newPassword)) {
        newErrors.newPassword =
          "Nova senha deve conter pelo menos um caractere especial (!@#$%^&*)";
      }
    }

    // Validate confirm password
    if (!formData.confirmPassword.trim()) {
      newErrors.confirmPassword = "Confirmação de senha é obrigatória";
    } else if (formData.newPassword !== formData.confirmPassword) {
      newErrors.confirmPassword = "As senhas não coincidem";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      const passwordData = {
        new_password: formData.newPassword,
        confirm_password: formData.confirmPassword,
      };

      await userService.changePassword(userData.id as number, passwordData);
      toast.success("Senha alterada com sucesso!");

      setFormData({
        newPassword: "",
        confirmPassword: "",
        skipSecurity: false,
      });
      setErrors({});
      setHasStartedTyping(false);
      setShowSecurityPanel(false);

      setIsClosing(true);
      setTimeout(() => {
        setIsClosing(false);
        onClose();
      }, 300);
    } catch (error) {
      console.error("Error changing password:", error);
      alert("Erro ao alterar senha. Tente novamente.");
    }
  };

  const handleCancel = () => {
    setIsClosing(true);
    setTimeout(() => {
      // Reset form
      setFormData({
        newPassword: "",
        confirmPassword: "",
        skipSecurity: false,
      });
      setErrors({});
      setHasStartedTyping(false);
      setShowSecurityPanel(false);
      setIsClosing(false);
      onClose();
    }, 300);
  };

  if (!isOpen && !isClosing) return null;

  return (
    <div
      className={`fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all duration-300 ${
        isOpen && !isClosing ? "animate-fadeIn" : "animate-fadeOut"
      }`}
    >
      <div
        className={`bg-white p-8 rounded-2xl shadow-lg w-full max-w-2xl transition-all duration-300 ${
          isOpen && !isClosing
            ? "animate-slideInScale"
            : "animate-slideOutScale"
        }`}
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <Lock className="h-6 w-6 text-red-600" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-[#1B2228]">
                Modificar Senha
              </h2>
              <p className="text-sm text-gray-500">
                {(userData?.name as string) || "Usuário"}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="text-gray-500 hover:text-gray-700 hover:cursor-pointer"
            onClick={handleCancel}
          >
            <X className="h-6 w-6" />
          </Button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex gap-6">
          {/* Left side - Form fields */}
          <div className="flex-1 space-y-6">
            <div>
              <Label
                htmlFor="newPassword"
                className="text-sm font-medium text-gray-600 mb-2 block"
              >
                Nova Senha
              </Label>
              <div className="relative">
                <Input
                  id="newPassword"
                  type={showNewPassword ? "text" : "password"}
                  value={formData.newPassword}
                  onChange={(e) =>
                    handleInputChange("newPassword", e.target.value)
                  }
                  placeholder="Digite a nova senha"
                  className={`bg-[#E8ECEF] border-none rounded-lg pr-10 ${
                    errors.newPassword ? "border-red-500" : ""
                  }`}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 h-auto hover:cursor-pointer"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                >
                  {showNewPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-500" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-500" />
                  )}
                </Button>
              </div>
              {errors.newPassword && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.newPassword}
                </p>
              )}
            </div>

            <div>
              <Label
                htmlFor="confirmPassword"
                className="text-sm font-medium text-gray-600 mb-2 block"
              >
                Confirmar Nova Senha
              </Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={formData.confirmPassword}
                  onChange={(e) =>
                    handleInputChange("confirmPassword", e.target.value)
                  }
                  placeholder="Confirme a nova senha"
                  className={`bg-[#E8ECEF] border-none rounded-lg pr-10 ${
                    errors.confirmPassword ? "border-red-500" : ""
                  }`}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 h-auto"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-500" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-500" />
                  )}
                </Button>
              </div>
              {errors.confirmPassword && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            {/* Security Toggle */}
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={toggleSecurityPanel}
                className={`p-2 rounded-lg transition-colors ${
                  showSecurityPanel
                    ? "bg-green-100 text-green-600"
                    : "bg-gray-200 text-gray-600 hover:bg-gray-300"
                }`}
              >
                {showSecurityPanel ? (
                  <Shield className="h-4 w-4" />
                ) : (
                  <ShieldOff className="h-4 w-4" />
                )}
              </Button>
              <div>
                <p className="text-sm font-medium text-gray-700">
                  {showSecurityPanel
                    ? "Validação de segurança ativa"
                    : "Validação de segurança desativada"}
                </p>
                <p className="text-xs text-gray-500">
                  {showSecurityPanel
                    ? "Exige senha forte com caracteres especiais"
                    : "Permite senhas simples sem requisitos especiais"}
                </p>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center gap-4 pt-4">
              <Button
                type="submit"
                className="bg-[#E50000] hover:bg-[#c20000] text-white font-bold py-3 px-6 rounded-lg flex-1 hover:cursor-pointer"
              >
                Alterar Senha
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="text-gray-700 font-bold hover:cursor-pointer"
                onClick={handleCancel}
              >
                Cancelar
              </Button>
            </div>
          </div>

          {/* Right side - Security panel with animation */}
          <div
            className={`transition-all duration-700 ease-out ${
              showSecurityPanel && hasStartedTyping && !formData.skipSecurity
                ? "w-80 opacity-100 translate-x-0"
                : "w-0 opacity-0 translate-x-8 overflow-hidden"
            }`}
          >
            <div className="w-80 p-4 bg-blue-50 rounded-lg border border-blue-200 shadow-lg">
              <div className="flex items-center gap-2 mb-4">
                <Shield className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-medium text-blue-700">
                  Análise de Segurança
                </h3>
              </div>

              {/* Score Display */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-blue-700 font-medium">
                    Pontuação:
                  </span>
                  <span className="text-lg font-bold text-blue-800">
                    {securityScore.score}/100
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
                  <div
                    className={`h-3 rounded-full transition-all duration-500 ${securityScore.color}`}
                    style={{ width: `${securityScore.score}%` }}
                  ></div>
                </div>
                <p
                  className={`text-xs font-medium ${securityScore.color.replace(
                    "bg-",
                    "text-"
                  )}`}
                >
                  {securityScore.level}
                </p>
              </div>

              {/* Detailed Analysis */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-blue-700 mb-2">
                  Análise Detalhada:
                </h4>

                <div
                  className={`flex items-center justify-between text-xs ${
                    securityScore.details.length >= 8
                      ? "text-green-600"
                      : "text-red-500"
                  }`}
                >
                  <span>
                    Comprimento ({securityScore.details.length} chars)
                  </span>
                  <span>{securityScore.details.length >= 8 ? "✓" : "✗"}</span>
                </div>

                <div
                  className={`flex items-center justify-between text-xs ${
                    securityScore.details.hasLowercase
                      ? "text-green-600"
                      : "text-red-500"
                  }`}
                >
                  <span>Letras minúsculas</span>
                  <span>{securityScore.details.hasLowercase ? "✓" : "✗"}</span>
                </div>

                <div
                  className={`flex items-center justify-between text-xs ${
                    securityScore.details.hasUppercase
                      ? "text-green-600"
                      : "text-red-500"
                  }`}
                >
                  <span>Letras maiúsculas</span>
                  <span>{securityScore.details.hasUppercase ? "✓" : "✗"}</span>
                </div>

                <div
                  className={`flex items-center justify-between text-xs ${
                    securityScore.details.hasNumbers
                      ? "text-green-600"
                      : "text-red-500"
                  }`}
                >
                  <span>Números</span>
                  <span>{securityScore.details.hasNumbers ? "✓" : "✗"}</span>
                </div>

                <div
                  className={`flex items-center justify-between text-xs ${
                    securityScore.details.hasSymbols
                      ? "text-green-600"
                      : "text-red-500"
                  }`}
                >
                  <span>Símbolos especiais</span>
                  <span>{securityScore.details.hasSymbols ? "✓" : "✗"}</span>
                </div>

                {securityScore.details.hasRepeatedChars && (
                  <div className="flex items-center justify-between text-xs text-red-500">
                    <span>Caracteres repetidos</span>
                    <span>⚠️</span>
                  </div>
                )}

                {securityScore.details.hasSequentialChars && (
                  <div className="flex items-center justify-between text-xs text-red-500">
                    <span>Sequências óbvias</span>
                    <span>⚠️</span>
                  </div>
                )}
              </div>

              {/* Recommendations */}
              {securityScore.score < 70 && (
                <div className="mt-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                  <h4 className="text-xs font-medium text-yellow-700 mb-2">
                    Recomendações:
                  </h4>
                  <ul className="text-xs text-yellow-600 space-y-1">
                    {securityScore.details.length < 16 && (
                      <li>
                        • Use pelo menos 16 caracteres para pontuação máxima
                      </li>
                    )}
                    {!securityScore.details.hasSymbols && (
                      <li>• Adicione símbolos especiais</li>
                    )}
                    {!securityScore.details.hasNumbers && (
                      <li>• Inclua números</li>
                    )}
                    {!securityScore.details.hasUppercase && (
                      <li>• Use letras maiúsculas</li>
                    )}
                    {!securityScore.details.hasLowercase && (
                      <li>• Use letras minúsculas</li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </form>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes fadeOut {
          from {
            opacity: 1;
          }
          to {
            opacity: 0;
          }
        }

        @keyframes slideInScale {
          from {
            opacity: 0;
            transform: scale(0.95) translateY(-20px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }

        @keyframes slideOutScale {
          from {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
          to {
            opacity: 0;
            transform: scale(0.95) translateY(20px);
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }

        .animate-fadeOut {
          animation: fadeOut 0.3s ease-out;
        }

        .animate-slideInScale {
          animation: slideInScale 0.3s ease-out;
        }

        .animate-slideOutScale {
          animation: slideOutScale 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
