'use client';

import React, { createContext, useContext, useState, ReactNode, useMemo } from 'react';

// Interface para os dados de um cliente (simplificada)
export interface Client {
  id: string;
  nome_cliente: string;
}

// Interface para o que o nosso Context vai fornecer
interface ClientContextType {
  activeClientId: string | null;
  setActiveClientId: (id: string | null) => void;
  activeClient: Client | null; // Opcional: armazenar o objeto inteiro
  setActiveClient: (client: Client | null) => void;
}

// Criando o Context com um valor padrão
const ClientContext = createContext<ClientContextType | undefined>(undefined);

// Criando o Provedor (Provider)
export function ClientProvider({ children }: { children: ReactNode }) {
  const [activeClientId, setActiveClientId] = useState<string | null>(null);
  const [activeClient, setActiveClient] = useState<Client | null>(null);

  // Otimização: useMemo para evitar re-renderizações desnecessárias
  const value = useMemo(() => ({
    activeClientId,
    setActiveClientId,
    activeClient,
    setActiveClient: (client: Client | null) => {
      setActiveClient(client);
      setActiveClientId(client ? client.id : null);
    }
  }), [activeClientId, activeClient]);

  return (
    <ClientContext.Provider value={value}>
      {children}
    </ClientContext.Provider>
  );
}

// Criando um Hook customizado para facilitar o uso
export function useClient() {
  const context = useContext(ClientContext);
  if (context === undefined) {
    throw new Error('useClient deve ser usado dentro de um ClientProvider');
  }
  return context;
}