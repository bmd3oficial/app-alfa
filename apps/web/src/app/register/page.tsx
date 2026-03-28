import "../globals.css";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function Register() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-[#1B2228] p-4 text-center text-white">
      <div className="flex flex-col items-center justify-center gap-8 max-w-md w-full">
        <Image
          src="/alfa-logo.svg"
          alt="Alfa Logo"
          width={150}
          height={150}
          priority
          className="w-auto h-auto"
        />
        <div className="space-y-4">
          <h1 className="text-3xl font-bold">Como solicitar uma conta?</h1>
          <p className="text-gray-400">
            Para garantir a segurança da plataforma, a criação de contas é realizada apenas pela equipe de administração. Entre em contato para solicitar seu acesso.
          </p>
        </div>
        <Button asChild className="w-full">
          <Link href="/">Voltar à página de Login</Link>
        </Button>
      </div>
    </div>
  );
}
