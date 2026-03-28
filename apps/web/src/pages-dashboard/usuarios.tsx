'use client'

import React, { useState, useEffect } from 'react'
import CardTopoUsuarios from '@/components/usuarios/card-topo-usuarios'
import { motion } from 'framer-motion'
import { userService } from '@/lib/api'
import { toast } from 'sonner'

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  permissions: string;
  status: string;
  cpf: string;
  endereco: string;
  inscricao: string;
  numero: string;
  contato: string;
  observacoes?: string;
  extraContacts?: ExtraContact[];
}

interface ExtraContact {
  type: 'email' | 'phone' | 'whatsapp';
  value: string;
}

export default function UsuariosPage() {
  const [users, setUsers] = useState<User[]>([])
  const [filteredUsers, setFilteredUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedUser, setSelectedUser] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    async function fetchUsers() {
      setLoading(true);
      try {
        const data = await userService.getUsers();
        setUsers(data);
        setFilteredUsers(data);
        setError(null);
      } catch (err) {
        console.error("Error fetching users:", err);
        setError("Não foi possível carregar os usuários. Tente novamente mais tarde.");
        toast.error("Falha ao carregar usuários");
      } finally {
        setLoading(false);
      }
    }

    fetchUsers();
  }, []);
  
  const handleSearch = (term: string) => {
    setSearchTerm(term)
    applyFilters(term, users)
  }
  
  const handleFilter = (filters: { showActive: boolean; showInactive: boolean; roles: string[] }) => {
    applyFilters(searchTerm, users, filters)
  }
  
  const applyFilters = (search: string, userList: User[], filters?: { showActive: boolean; showInactive: boolean; roles: string[] }) => {
    let filtered = [...userList]
    
    // Apply search filter
    if (search.trim()) {
      filtered = filtered.filter(user => 
        user.name.toLowerCase().includes(search.toLowerCase()) ||
        user.email.toLowerCase().includes(search.toLowerCase()) ||
        user.cpf.includes(search) ||
        (user.role && user.role.toLowerCase().includes(search.toLowerCase()))
      )
    }
    
    // Apply status filters
    if (filters) {
      if (!filters.showActive || !filters.showInactive) {
        filtered = filtered.filter(user => {
          if (filters.showActive && !filters.showInactive) {
            return user.status === 'Ativo'
          } else if (!filters.showActive && filters.showInactive) {
            return user.status === 'Inativo'
          }
          return true
        })
      }
      
      // Apply role filters
      if (filters.roles.length > 0) {
        filtered = filtered.filter(user => 
          user.role && filters.roles.includes(user.role)
        )
      }
    }
    
    setFilteredUsers(filtered)
  }

  const handleSelectUser = (email: string) => {
    setSelectedUser((prev) => (prev === email ? null : email))
  }

  const selectedUserData = selectedUser ? users.find(user => user.email === selectedUser) as Record<string, unknown> | undefined : undefined

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.12 } },
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <div className="flex-1 p-4 sm:p-6 md:p-8 flex flex-col gap-4 font-poppins min-h-screen bg-[#1E252B]">
      {/* Header */}
      <div className="mb-6 flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold text-white">Acesso</h2>
          <p className="text-gray-300 text-sm mt-1">Crie Usuários e altere senhas</p>
        </div>
      </div>
      <motion.div
        className="flex flex-row items-start w-full h-full"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <div className="flex flex-col items-start gap-4 self-stretch grow">
          <CardTopoUsuarios 
            selected={selectedUser !== null} 
            selectedUserData={selectedUserData}
            onSearch={handleSearch}
            onFilter={handleFilter}
          />
          <motion.main
            className="flex h-full flex-col items-start p-2 gap-2 self-stretch bg-white rounded-2xl"
            variants={itemVariants}
          >
            <motion.div
              className="hidden md:flex flex-row items-center py-2 px-4 gap-8 self-stretch bg-[#E8ECEF] rounded-lg"
              variants={itemVariants}
            >
              <div className="font-poppins text-sm font-medium leading-[21px] text-[#485B6B] flex-1">
                Nome
              </div>
              <div className="font-poppins text-sm font-medium leading-[21px] text-[#485B6B] flex-1 text-center">
                Email
              </div>
              <div className="font-poppins text-sm font-medium leading-[21px] text-[#485B6B] flex-1 text-center">
                Cargo
              </div>
              <div className="font-poppins text-sm font-medium leading-[21px] text-[#485B6B] flex-1 text-center">
                Permissões
              </div>
              <div className="font-poppins text-sm font-medium leading-[21px] text-[#485B6B] flex-1 text-center">
                Status
              </div>
            </motion.div>

            {loading ? (
              <div className="flex items-center justify-center w-full py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500"></div>
              </div>
            ) : error ? (
              <div className="flex items-center justify-center w-full py-20 text-red-500">
                {error}
              </div>
            ) : (
              <motion.div className="flex flex-col items-start gap-0.5 self-stretch w-full" variants={containerVariants}>
                {filteredUsers.length > 0 ? filteredUsers.map((user) => (
                  <motion.div
                    key={user.email}
                    variants={itemVariants}
                    onClick={() => handleSelectUser(user.email)}
                    className={`grid grid-cols-5 items-center p-4 gap-8 self-stretch rounded-lg cursor-pointer transition-colors hover:bg-red-100 ${selectedUser === user.email ? 'bg-red-50 border-2 border-red-500' : ''}`}
                  >
                    <div className="font-poppins text-xs leading-[18px] text-[#485B6B] col-span-1">
                      {user.name}
                    </div>
                    <div className="font-poppins text-xs leading-[18px] text-[#485B6B] text-center col-span-1">
                      {user.email}
                    </div>
                    <div className="font-poppins text-xs leading-[18px] text-[#485B6B] text-center col-span-1">
                      {user.role || 'Não definido'}
                    </div>
                    <div className="font-poppins text-xs leading-[18px] text-[#485B6B] text-center col-span-1">
                      {user.permissions}
                    </div>
                    <div className="font-poppins text-xs leading-[18px] text-center col-span-1">
                      <div
                        className={`inline-flex flex-row justify-center items-center py-0.5 px-2 gap-2.5 w-[74px] h-[22px] rounded-md ${
                          user.status === 'Ativo' ? 'bg-[#FFAAF4]' : 'bg-[#E8ECEF]'
                        }`}
                      >
                        <span className={`font-poppins text-xs leading-[18px] text-[#333333] text-center ${
                          selectedUser === user.email ? 'font-bold' : 'font-medium'
                        }`}>
                          {user.status}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )) : (
                  <div className="flex items-center justify-center w-full py-20 text-gray-500">
                    Nenhum usuário encontrado
                  </div>
                )}
              </motion.div>
            )}
          </motion.main>
        </div>
      </motion.div>
    </div>
  )
}