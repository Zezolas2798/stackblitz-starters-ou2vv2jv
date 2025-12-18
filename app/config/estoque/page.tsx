'use client';

import { useState, useEffect } from 'react';
import { 
  Box, Typography, Button, Paper, TextField, 
  List, ListItem, ListItemText, ListItemSecondaryAction, IconButton, 
  Alert, CircularProgress, Snackbar
} from '@mui/material';
import Grid from '@mui/material/Grid'; 
import { Plus, Trash2, MapPin, Tag, ArrowLeft, Save } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { useClient } from '@/lib/ClientContext';
import { useRouter } from 'next/navigation';

export default function ConfiguracaoEstoquePage() {
  const router = useRouter();
  const { activeClientId } = useClient();
  
  const [loading, setLoading] = useState(false);
  const [locais, setLocais] = useState<any[]>([]);
  const [categorias, setCategorias] = useState<any[]>([]);
  
  // Inputs
  const [novoLocal, setNovoLocal] = useState('');
  const [novaCategoria, setNovaCategoria] = useState('');
  
  // Feedback visual
  const [msg, setMsg] = useState({ open: false, text: '', type: 'success' as 'success' | 'error' });

  useEffect(() => {
    if (activeClientId) {
      loadDados();
    }
  }, [activeClientId]);

  const loadDados = async () => {
    setLoading(true);
    try {
      const [locaisRes, catRes] = await Promise.all([
        supabase.from('cliente_locais_estoque').select('*').eq('cliente_id', activeClientId).order('nome'),
        supabase.from('cliente_categorias_produto').select('*').eq('cliente_id', activeClientId).order('nome')
      ]);

      if (locaisRes.data) setLocais(locaisRes.data);
      if (catRes.data) setCategorias(catRes.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // --- FUNÇÕES DE LOCAIS ---
  const handleAddLocal = async () => {
    if (!novoLocal) return;
    if (!activeClientId) {
        setMsg({ open: true, text: 'Erro: Nenhum cliente selecionado.', type: 'error' });
        return;
    }

    try {
        const { error } = await supabase
            .from('cliente_locais_estoque')
            .insert({ cliente_id: activeClientId, nome: novoLocal });

        if (error) throw error;

        setMsg({ open: true, text: 'Local adicionado com sucesso!', type: 'success' });
        setNovoLocal('');
        loadDados();
    } catch (err: any) {
        setMsg({ open: true, text: 'Erro ao salvar: ' + err.message, type: 'error' });
    }
  };

  const handleRemoveLocal = async (id: string) => {
    try {
        const { error } = await supabase.from('cliente_locais_estoque').delete().eq('id', id);
        if (error) throw error;
        loadDados();
    } catch (err: any) {
        setMsg({ open: true, text: 'Erro ao excluir: ' + err.message, type: 'error' });
    }
  };

  // --- FUNÇÕES DE CATEGORIAS ---
  const handleAddCategoria = async () => {
    if (!novaCategoria) return;
    if (!activeClientId) {
        setMsg({ open: true, text: 'Erro: Nenhum cliente selecionado.', type: 'error' });
        return;
    }

    try {
        const { error } = await supabase
            .from('cliente_categorias_produto')
            .insert({ cliente_id: activeClientId, nome: novaCategoria });

        if (error) throw error;

        setMsg({ open: true, text: 'Categoria adicionada com sucesso!', type: 'success' });
        setNovaCategoria('');
        loadDados();
    } catch (err: any) {
        setMsg({ open: true, text: 'Erro ao salvar: ' + err.message, type: 'error' });
    }
  };

  const handleRemoveCategoria = async (id: string) => {
    try {
        const { error } = await supabase.from('cliente_categorias_produto').delete().eq('id', id);
        if (error) throw error;
        loadDados();
    } catch (err: any) {
        setMsg({ open: true, text: 'Erro ao excluir: ' + err.message, type: 'error' });
    }
  };

  return (
    <Box>
      <Box sx={{ mb: 4, display: 'flex', alignItems: 'center' }}>
        <Button startIcon={<ArrowLeft />} onClick={() => router.back()} sx={{ mr: 2 }}>
          Voltar
        </Button>
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>Configurações de Estoque</Typography>
      </Box>

      {!activeClientId && <Alert severity="warning" sx={{ mb: 3 }}>Selecione um cliente no topo da página para configurar.</Alert>}

      <Grid container spacing={4}>
        {/* COLUNA 1: LOCAIS DE ESTOQUE */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3, height: '100%', borderRadius: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <MapPin className="text-blue-600" />
              <Typography variant="h6">Locais de Armazenamento</Typography>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Onde seus produtos ficam guardados?
            </Typography>

            <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
              <TextField 
                size="small" 
                fullWidth 
                placeholder="Ex: Câmara Fria, Despensa..." 
                value={novoLocal}
                onChange={e => setNovoLocal(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddLocal()}
              />
              <Button variant="contained" onClick={handleAddLocal} disabled={!novoLocal}>
                <Plus />
              </Button>
            </Box>

            <List dense sx={{ bgcolor: 'grey.50', borderRadius: 1, maxHeight: 400, overflow: 'auto' }}>
              {locais.map((local) => (
                <ListItem key={local.id} divider>
                  <ListItemText primary={local.nome} />
                  <ListItemSecondaryAction>
                    <IconButton edge="end" onClick={() => handleRemoveLocal(local.id)} color="error">
                      <Trash2 size={16} />
                    </IconButton>
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
              {locais.length === 0 && !loading && (
                <ListItem><ListItemText secondary="Nenhum local cadastrado." /></ListItem>
              )}
            </List>
          </Paper>
        </Grid>

        {/* COLUNA 2: CATEGORIAS */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3, height: '100%', borderRadius: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <Tag className="text-green-600" />
              <Typography variant="h6">Categorias de Produto</Typography>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Grupos para organizar suas entradas e relatórios.
            </Typography>

            <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
              <TextField 
                size="small" 
                fullWidth 
                placeholder="Ex: Laticínios, Carnes..." 
                value={novaCategoria}
                onChange={e => setNovaCategoria(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddCategoria()}
              />
              <Button variant="contained" color="success" onClick={handleAddCategoria} disabled={!novaCategoria}>
                <Plus />
              </Button>
            </Box>

            <List dense sx={{ bgcolor: 'grey.50', borderRadius: 1, maxHeight: 400, overflow: 'auto' }}>
              {categorias.map((cat) => (
                <ListItem key={cat.id} divider>
                  <ListItemText primary={cat.nome} />
                  <ListItemSecondaryAction>
                    <IconButton edge="end" onClick={() => handleRemoveCategoria(cat.id)} color="error">
                      <Trash2 size={16} />
                    </IconButton>
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
              {categorias.length === 0 && !loading && (
                <ListItem><ListItemText secondary="Nenhuma categoria cadastrada." /></ListItem>
              )}
            </List>
          </Paper>
        </Grid>
      </Grid>

      {/* Notificações */}
      <Snackbar 
        open={msg.open} 
        autoHideDuration={4000} 
        onClose={() => setMsg({ ...msg, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={msg.type} variant="filled">{msg.text}</Alert>
      </Snackbar>
    </Box>
  );
}