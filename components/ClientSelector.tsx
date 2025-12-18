'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient'; // A CORREÇÃO ESTÁ AQUI
import { useClient, Client } from '@/lib/ClientContext'; // A CORREÇÃO ESTÁ AQUI
import { 
  FormControl, 
  InputLabel, 
  Select, 
  MenuItem, 
  Box, 
  SelectChangeEvent,
  CircularProgress,
  Typography
} from '@mui/material';

export default function ClientSelector() {
  const [clientes, setClientes] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const { activeClient, setActiveClient } = useClient();

  useEffect(() => {
    async function fetchClientes() {
      setLoading(true);
      const { data, error } = await supabase
        .from('clientes')
        .select('id, nome_cliente')
        .order('nome_cliente', { ascending: true });

      if (data) {
        setClientes(data as Client[]);
      }
      if (error) {
        console.error("Erro ao buscar clientes:", error);
      }
      setLoading(false);
    }
    fetchClientes();
  }, []);

  const handleChange = (event: SelectChangeEvent<string>) => {
    const selectedId = event.target.value;
    const client = clientes.find(c => c.id === selectedId) || null;
    setActiveClient(client); // Atualiza o estado global
  };

  if (loading) {
    return <CircularProgress size={24} sx={{ color: 'text.secondary' }} />;
  }

  return (
    <Box sx={{ minWidth: 220, mr: 2 }}>
      <FormControl fullWidth size="small">
        <InputLabel id="client-select-label">Cliente Ativo</InputLabel>
        <Select
          labelId="client-select-label"
          id="client-select"
          value={activeClient ? activeClient.id : ''}
          label="Cliente Ativo"
          onChange={handleChange}
          sx={{
            backgroundColor: 'secondary.main',
            color: 'primary.dark',
            fontWeight: 500,
            '.MuiOutlinedInput-notchedOutline': {
              borderColor: 'primary.light',
            },
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: 'primary.main',
            },
          }}
        >
          <MenuItem value="" disabled>
            <em>Selecione um cliente</em>
          </MenuItem>
          {clientes.map((client) => (
            <MenuItem key={client.id} value={client.id}>
              {client.nome_cliente}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Box>
  );
}