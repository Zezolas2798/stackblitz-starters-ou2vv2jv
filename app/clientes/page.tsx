'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import {
  Container,
  Typography,
  Box,
  TextField,
  Button,
  List,
  ListItem,
  ListItemText,
  Paper,
  IconButton,
  CircularProgress,
  Alert,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';

// Importando o tipo Cliente do nosso arquivo central
import { Cliente } from '@/lib/types';

// O formulário usa um tipo parcial, já que o ID é gerado pelo Supabase
type FormCliente = Omit<Cliente, 'id'>;

const clienteInicial: FormCliente = {
  nome_cliente: '',
};

export default function ClientesPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormCliente>(clienteInicial);
  const [editingId, setEditingId] = useState<string | null>(null);

  async function fetchClientes() {
    setLoading(true);
    const { data, error } = await supabase
      .from('clientes')
      .select('*')
      .order('nome_cliente', { ascending: true });

    if (error) {
      console.error('Erro ao buscar clientes:', error);
      setError('Falha ao buscar clientes.');
    } else {
      setClientes(data as Cliente[]);
    }
    setLoading(false);
  }

  // Busca os clientes ao carregar a página
  useEffect(() => {
    fetchClientes();
  }, []);

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formData.nome_cliente) {
      alert('O nome do cliente é obrigatório.');
      return;
    }

    // A CORREÇÃO ESTÁ AQUI (underscore removido)
    const { error } = editingId
      ? await supabase.from('clientes').update(formData).eq('id', editingId)
      : await supabase.from('clientes').insert(formData);

    if (error) {
      alert('Erro ao salvar o cliente: ' + error.message);
    } else {
      resetForm();
      fetchClientes(); // Recarrega a lista
    }
  }

  async function handleDelete(id: string) {
    // Alerta de segurança: Excluir um cliente excluirá todas as suas receitas!
    if (window.confirm('ATENÇÃO: Excluir este cliente também excluirá TODAS as receitas e ingredientes associados a ele. Deseja continuar?')) {
      
      // A CORREÇÃO ESTÁ AQUI (underscore removido)
      const { error } = await supabase
        .from('clientes')
        .delete()
        .eq('id', id);
        
      if (error) alert('Erro ao excluir cliente.');
      else fetchClientes();
    }
  }

  function startEditing(cliente: Cliente) {
    setEditingId(cliente.id);
    setFormData({ nome_cliente: cliente.nome_cliente });
  }

  function resetForm() {
    setEditingId(null);
    setFormData(clienteInicial);
  }

  if (loading)
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', mt: 5 }}>
        <CircularProgress />
      </Container>
    );

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Gerenciamento de Clientes
      </Typography>

      <Paper component="form" onSubmit={handleSubmit} sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6">
          {editingId ? '✍️ Editando Cliente' : '➕ Adicionar Novo Cliente'}
        </Typography>
        <TextField
          name="nome_cliente"
          label="Nome do Cliente"
          value={formData.nome_cliente}
          onChange={handleFormChange}
          required
          fullWidth
          sx={{ mt: 2 }}
        />
        <Box sx={{ mt: 2 }}>
          <Button type="submit" variant="contained">
            {editingId ? 'Atualizar' : 'Salvar Cliente'}
          </Button>
          {editingId && (
            <Button onClick={resetForm} sx={{ ml: 1 }} variant="text">
              Cancelar
            </Button>
          )}
        </Box>
      </Paper>

      {error && <Alert severity="error">{error}</Alert>}

      <Typography variant="h5">Clientes Cadastrados</Typography>
      <Paper>
        <List>
          {clientes.map((cliente) => (
            <ListItem
              key={cliente.id}
              divider
              secondaryAction={
                <>
                  <IconButton edge="end" aria-label="edit" onClick={() => startEditing(cliente)}>
                    <EditIcon />
                  </IconButton>
                  <IconButton edge="end" aria-label="delete" onClick={() => handleDelete(cliente.id)} sx={{ ml: 1 }}>
                    <DeleteIcon />
                  </IconButton>
                </>
              }
            >
              <ListItemText primary={cliente.nome_cliente} />
            </ListItem>
          ))}
        </List>
      </Paper>
    </Container>
  );
}