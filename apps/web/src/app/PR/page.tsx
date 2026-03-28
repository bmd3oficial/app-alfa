"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Image from "next/image"
import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"
import { authService } from "../../lib/api"

export default function ForgotPassword() {
  const [loading, setLoading] = useState(false)
  const [email, setEmail] = useState("")

  const handleForgotPassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)

    if (!email) {
      toast.error("Por favor, digite seu email.")
      setLoading(false)
      return
    }

    try {
      const response = await authService.requestPasswordReset(email)
      toast.success(response.message || "Se o email estiver cadastrado, você receberá um link para redefinir sua senha.")
      
      // For demonstration purposes, show the success message
      // In a real app, the user would receive an email
      
    } catch (error: unknown) {
      console.error("Password reset error:", error)
      toast.error("Erro ao solicitar redefinição de senha. Tente novamente.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: "#1B2228" }}>
      {/* Main container - similar to login page */}
      <div className="flex flex-col items-center gap-16 w-[436px]">
        {/* Logo - 209px width, 201px height */}
        <div className="flex-none w-[209px] h-[201px] flex items-center justify-center">
          <Image src="/alfa-logo.svg" alt="Alfa Logo" width={209} height={201} priority className="w-auto h-auto object-contain p-4" />
        </div>

        {/* Title */}
        <h1 
          className="text-[#FEFEFE] text-2xl font-medium text-center"
          style={{ fontFamily: "Poppins" }}
        >
          Recuperação de senha
        </h1>

        {/* Description */}
        <div className="text-center max-w-md">
          <p 
            className="text-[#FEFEFE] text-base leading-6 mb-2"
            style={{ fontFamily: "Poppins" }}
          >
            Para recuperar sua senha, preencha o email utilizado no cadastro.
          </p>
          <p 
            className="text-[#FEFEFE] text-base leading-6"
            style={{ fontFamily: "Poppins" }}
          >
            Enviaremos um email com um link para trocar a senha.
          </p>
        </div>

        {/* Form Container */}
        <form onSubmit={handleForgotPassword} className="flex flex-col items-center gap-6 w-[436px]">
          {/* Email Field */}
          <div className="flex flex-col items-start gap-2 w-[436px]">
            <Label
              htmlFor="email"
              className="w-[436px] h-[18px] text-[#FEFEFE] font-medium text-xs leading-[18px]"
              style={{ fontFamily: "Poppins" }}
            >
              Email
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="exemplo@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              className="w-[436px] h-[56px] bg-[rgba(255,255,255,0.15)] border-2 border-[#FEFEFE] text-[#FEFEFE] placeholder:text-[#FEFEFE] px-4 text-base leading-6"
              style={{ fontFamily: "Poppins", boxSizing: "border-box" }}
              disabled={loading}
            />
          </div>

          {/* Buttons Container */}
          <div className="flex items-center w-[436px] h-[56px] gap-0">
            {/* Cancel Button */}
            <Link
              href="/"
              className="flex justify-center items-center px-4 gap-2.5 w-[218px] h-[56px] text-[#FEFEFE] font-semibold text-base leading-6 hover:text-[#FEFEFE]/80 rounded-sm"
              style={{
                fontFamily: "Poppins",
                filter:
                  "drop-shadow(0px 100px 80px rgba(0, 0, 0, 0.04)) drop-shadow(0px 41.7776px 33.4221px rgba(0, 0, 0, 0.02)) drop-shadow(0px 22.3363px 17.869px rgba(0, 0, 0, 0.0417275)) drop-shadow(0px 12.5216px 10.0172px rgba(0, 0, 0, 0.035)) drop-shadow(0px 6.6501px 5.32008px rgba(0, 0, 0, 0.0282725)) drop-shadow(0px 2.76726px 2.21381px rgba(0, 0, 0, 0.0196802))",
              }}
            >
              Cancelar
            </Link>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={loading}
              className="flex justify-center items-center px-4 gap-2.5 w-[218px] h-[56px] bg-[#FD0544] text-[#FEFEFE] font-semibold text-base leading-6 hover:bg-[#FD0544]/90 hover:scale-105 transition-all duration-200 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
              style={{
                fontFamily: "Poppins",
                boxShadow:
                  "0px 100px 80px rgba(0, 0, 0, 0.04), 0px 41.7776px 33.4221px rgba(0, 0, 0, 0.02), 0px 22.3363px 17.869px rgba(0, 0, 0, 0.0417275), 0px 12.5216px 10.0172px rgba(0, 0, 0, 0.035), 0px 6.6501px 5.32008px rgba(0, 0,0, 0.0282725), 0px 2.76726px 2.21381px rgba(0, 0, 0, 0.0196802)",
              }}
            >
              {loading ? "Enviando..." : "Enviar email"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}