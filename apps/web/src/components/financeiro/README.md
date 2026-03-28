# Componentes Financeiros

Esta pasta contém todos os componentes relacionados ao módulo financeiro, organizados de forma modular e reutilizável.

## Estrutura de Arquivos

### Componentes de Cards
- `card-entradas.tsx` - Gráfico de pizza mostrando as entradas financeiras
- `card-saidas.tsx` - Gráfico de pizza mostrando as saídas financeiras  
- `card-receita.tsx` - Card mostrando a receita atual
- `card-transacoes.tsx` - Tabela de transações registradas
- `card-resumo-geral.tsx` - Gráfico de linha com resumo geral

### Componentes de Interface
- `tabela-contas.tsx` - Tabela de contas a pagar/receber
- `menu-superior.tsx` - Menu de navegação superior
- `novaconta.tsx` - Formulário para criar nova conta

### Arquivos de Suporte
- `index.ts` - Exportações centralizadas de todos os componentes

## Páginas

### Páginas Principais
- `financeiro.tsx` - Página principal que gerencia a navegação entre transações e contas
- `transacoes-financeiro.tsx` - Página específica para visualização de transações
- `contas-financeiro.tsx` - Página específica para gerenciamento de contas

## Como Usar

### Importação Individual
```tsx
import CardEntradas from "@/components/financeiro/card-entradas";
import CardSaidas from "@/components/financeiro/card-saidas";
```

### Importação via Index
```tsx
import { CardEntradas, CardSaidas, CardReceita } from "@/components/financeiro";
```

## Benefícios da Refatoração

1. **Modularidade**: Cada componente tem uma responsabilidade específica
2. **Reutilização**: Componentes podem ser reutilizados em outras partes da aplicação
3. **Manutenibilidade**: Código mais fácil de manter e debugar
4. **Testabilidade**: Componentes isolados são mais fáceis de testar
5. **Organização**: Estrutura clara e bem definida

## Dependências

- `@nivo/pie` - Para gráficos de pizza
- `@nivo/line` - Para gráficos de linha
- `lucide-react` - Para ícones
- Componentes UI personalizados (`@/components/ui/*`) 