"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { authService } from "../lib/api"

export default function LoginPanel() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    setError(null)

    const formData = new FormData(event.currentTarget)
    const email = formData.get("email") as string
    const password = formData.get("password") as string

    if (!email || !password) {
      toast.error("Por favor, preencha o e-mail e a senha.")
      setLoading(false)
      return
    }

    try {
      const response = await authService.login(email, password)

      // BetterAuth sets session cookie automatically via withCredentials
      // Store user info for UI display (not for auth — cookie handles that)
      if (response.data?.user) {
        localStorage.setItem("user", JSON.stringify(response.data.user))
      }
      toast.success("Login realizado com sucesso!")
      router.push("/dashboard")
    } catch (error: unknown) {
      console.error("Login error:", error)
      const errorResponse = error && typeof error === 'object' && 'response' in error
        ? (error.response as unknown as {status?: number})?.status
        : null
      if (errorResponse === 401) {
        setError("E-mail ou senha inválidos")
        toast.error("E-mail ou senha inválidos")
      } else {
        setError("Falha no login. Verifique sua conexão.")
        toast.error("Falha no login. Verifique sua conexão.")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: "#1B2228" }}>
      {/* Main container - 436px width, 635px height, centered */}
      <form onSubmit={handleLogin} className="flex flex-col items-center gap-16 w-[436px] h-[635px]">
        {/* Logo - 209px width, 201px height, red background */}
        <div className="flex-none w-[209px] h-[201px] flex items-center justify-center">
          <Image src="/alfa-logo.svg" alt="Alfa Logo" width={209} height={201} priority className="w-auto h-auto object-contain p-4" />
        </div>

        {/* Login Fields Container - 436px width, 370px height */}
        <div className="flex flex-col items-start gap-6 w-[436px] h-[370px]">
          {/* Input Fields Container - 436px width, 176px height */}
          <div className="flex flex-col items-start gap-3 w-[436px] h-[176px]">
            {/* Email Field - 436px width, 82px height */}
            <div className="flex flex-col items-start gap-2 w-[436px] h-[82px]">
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
                autoComplete="email"
                className="w-[436px] h-[56px] bg-[rgba(255,255,255,0.15)] border-2 border-[#FEFEFE] text-[#FEFEFE] placeholder:text-[#FEFEFE] px-4 text-base leading-6"
                style={{ fontFamily: "Poppins", boxSizing: "border-box" }}
                disabled={loading}
              />
            </div>

            {/* Password Field - 436px width, 82px height */}
            <div className="flex flex-col items-start gap-2 w-[436px] h-[82px]">
              <Label
                htmlFor="password"
                className="w-[436px] h-[18px] text-[#FEFEFE] font-medium text-xs leading-[18px]"
                style={{ fontFamily: "Poppins" }}
              >
                Senha
              </Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="Digite sua senha"
                autoComplete="current-password"
                className="w-[436px] h-[56px] bg-[rgba(255,255,255,0.15)] border-2 border-[#FEFEFE] text-[#FEFEFE] placeholder:text-[#FEFEFE] px-4 text-base leading-6"
                style={{ fontFamily: "Poppins", boxSizing: "border-box" }}
                disabled={loading}
              />
            </div>
          </div>

          {/* Error message */}
          {error && (
            <div className="text-red-400 text-sm w-full text-center mb-2">
              {error}
            </div>
          )}

          {/* Buttons Container - 436px width, 56px height */}
          <div className="flex items-center justify-center w-[436px] h-[56px]">
            {/* Enter Button - 218px width, 56px height */}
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
              {loading ? "Entrando..." : "Entrar"}
            </Button>
          </div>

          {/* Divider Line - 436px width */}
          <div className="w-[436px] h-0 border-2 border-[rgba(254,254,254,0.15)]"></div>

          {/* Create Account Link - 436px width, 69px height */}
          <Link
            href="/register"
            className="flex justify-center items-center px-3 gap-2.5 w-[436px] h-[69px] text-[#FEFEFE] text-sm leading-[21px] hover:text-[#FEFEFE]/80 rounded-lg"
            style={{
              fontFamily: "Poppins",
              filter:
                "drop-shadow(0px 100px 80px rgba(0, 0, 0, 0.04)) drop-shadow(0px 41.7776px 33.4221px rgba(0, 0, 0, 0.02)) drop-shadow(0px 22.3363px 17.869px rgba(0, 0, 0, 0.0417275)) drop-shadow(0px 12.5216px 10.0172px rgba(0, 0, 0, 0.035)) drop-shadow(0px 6.6501px 5.32008px rgba(0, 0, 0, 0.0282725)) drop-shadow(0px 2.76726px 2.21381px rgba(0, 0, 0, 0.0196802))",
            }}
          >
            Não possuo uma conta
          </Link>
        </div>
      </form>
    </div>
  )
}
