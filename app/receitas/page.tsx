// app/receitas/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabaseClient'; 
import { 
    Container, Typography, Box, Button, 
    List, ListItem, ListItemText, CircularProgress, Alert, IconButton,
    TextField, InputAdornment, Chip, Accordion, AccordionSummary, AccordionDetails
} from '@mui/material';
import Link from 'next/link';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ClassIcon from '@mui/icons-material/Class';

import { useClient } from '@/lib/ClientContext'; 

interface ReceitaLista {
  id: string;
  nome: string;
  tipos_receita?: { nome: string } | null; // Relação com a categoria
}

export default function ListarReceitasPage() {
  const [receitas, setReceitas] = useState<ReceitaLista[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState(''); // Estado da busca

  const { activeClientId } = useClient();

  async function fetchReceitas(clienteId: string) {
    setLoading(true);
    setError(null);
    setReceitas([]);

    const { data, error } = await supabase
      .from('receitas')
      .select('id, nome, tipos_receita(nome)')
      .eq('cliente_id', clienteId)
      .order('nome', { ascending: true });

    if (error) {
      console.error('Erro ao buscar receitas:', error);
      setError('Falha ao buscar as receitas.');
    } else {
      setReceitas(data as any[]);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (activeClientId) {
      fetchReceitas(activeClientId);
    } else {
      setReceitas([]);
      setError(null);
      setLoading(false);
    }
  }, [activeClientId]);

  async function handleDelete(id: string, nome: string) {
    if (window.confirm(`Tem certeza que deseja excluir a receita "${nome}"?`)) {
      const { error: compError } = await supabase.from('composicao_receitas').delete().eq('receita_id', id);
      if (compError) { alert('Falha ao limpar os ingredientes.'); return; }

      const { error: recError } = await supabase.from('receitas').delete().eq('id', id);
      if (recError) { alert('Falha ao excluir a receita.'); }
      else {
        if (activeClientId) fetchReceitas(activeClientId);
      }
    }
  }

  // Lógica de Agrupamento e Filtragem
  const receitasAgrupadas = useMemo(() => {
    const filtradas = receitas.filter(r => 
      r.nome.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const grupos: Record<string, ReceitaLista[]> = {};

    filtradas.forEach(receita => {
      const categoria = receita.tipos_receita?.nome || 'Sem Categoria';
      if (!grupos[categoria]) {
        grupos[categoria] = [];
      }
      grupos[categoria].push(receita);
    });

    return Object.keys(grupos).sort().reduce((obj, key) => {
      obj[key] = grupos[key];
      return obj;
    }, {} as Record<string, ReceitaLista[]>);

  }, [receitas, searchTerm]);

  const renderContent = () => {
    if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 5 }}><CircularProgress /></Box>;
    if (error) return <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>;

    if (!activeClientId) {
      return <Alert severity="info" sx={{ mt: 2 }}>Por favor, selecione um cliente no menu "Cliente Ativo".</Alert>;
    }

    if (receitas.length === 0) {
      return <Alert severity="info" sx={{ mt: 2 }}>Nenhuma receita cadastrada. Clique em 'Criar Nova Receita' para começar!</Alert>;
    }

    if (Object.keys(receitasAgrupadas).length === 0) {
       return <Alert severity="info" sx={{ mt: 2 }}>Nenhuma receita encontrada para "{searchTerm}".</Alert>;
    }

    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {Object.entries(receitasAgrupadas).map(([categoria, itens]) => (
          <Accordion key={categoria} defaultExpanded>
            <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ bgcolor: '#f9f9f9' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
                <ClassIcon fontSize="small" color="action" />
                <Typography variant="subtitle1" fontWeight="bold" color="text.secondary">
                  {categoria}
                </Typography>
                <Chip label={itens.length} size="small" sx={{ height: 20, fontSize: '0.7rem', ml: 'auto', mr: 1 }} />
              </Box>
            </AccordionSummary>
            <AccordionDetails sx={{ p: 0 }}>
              <List disablePadding>
                {itens.map((receita, index) => (
                  <ListItem 
                    key={receita.id} 
                    divider={index < itens.length - 1}
                    secondaryAction={
                      <>
                        <IconButton component={Link} href={`/receitas/criar?id=${receita.id}`} edge="end" aria-label="edit" size="small">
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton edge="end" aria-label="delete" onClick={() => handleDelete(receita.id, receita.nome)} sx={{ ml: 1 }} size="small">
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </>
                    }
                    sx={{ pl: 4 }} // Recuo para hierarquia visual
                  >
                    <ListItemText 
                      primary={
                        <Typography 
                          component={Link} 
                          href={`/receitas/${receita.id}`} 
                          sx={{ 
                            textDecoration: 'none', 
                            color: 'text.primary', 
                            fontWeight: 500,
                            '&:hover': { color: 'primary.main' } 
                          }}
                        >
                          {receita.nome}
                        </Typography>
                      } 
                    />
                  </ListItem>
                ))}
              </List>
            </AccordionDetails>
          </Accordion>
        ))}
      </Box>
    );
  }

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" fontWeight="bold">
          Minhas Receitas
        </Typography>
        <Button 
          component={Link} 
          href="/receitas/criar" 
          variant="contained"
          disabled={!activeClientId} 
        >
          + Criar Nova Receita
        </Button>
      </Box>

      <TextField
        fullWidth
        placeholder="Buscar receita..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        InputProps={{
          startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>
        }}
        sx={{ mb: 3, bgcolor: 'white' }}
      />

      {renderContent()}
    </Container>
  );
}