'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Box, 
  Typography, 
  Button, 
  Paper, 
  Chip, 
  IconButton,
  CircularProgress
} from '@mui/material';
import Grid from '@mui/material/Grid';
import { 
  Plus, 
  FileText, 
  MoreVertical, 
  Calendar, 
  CheckCircle2
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { ChecklistModelo } from '@/lib/types';

export default function ModelosPage() {
  // Estado definido como 'modelos'
  const [modelos, setModelos] = useState<ChecklistModelo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadModelos();
  }, []);

  async function loadModelos() {
    setLoading(true);
    const { data, error } = await supabase
      .from('checklist_modelos')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) setModelos(data);
    setLoading(false);
  }

  return (
    <Box>
      {/* Cabeçalho */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'text.primary' }}>
            Meus Checklists
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Gerencie os modelos de avaliação para suas unidades.
          </Typography>
        </Box>
        <Link href="/consultoria/modelos/criar" passHref>
          <Button 
            variant="contained" 
            size="large"
            startIcon={<Plus size={20} />}
            sx={{ fontWeight: 'bold' }}
          >
            Novo Modelo
          </Button>
        </Link>
      </Box>

      {/* Loading State */}
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {/* Empty State CORRIGIDO: usa 'modelos' em vez de 'models' */}
      {!loading && modelos.length === 0 && (
        <Paper sx={{ p: 6, textAlign: 'center', borderStyle: 'dashed' }}>
          <FileText size={48} className="mx-auto text-gray-300 mb-2" />
          <Typography variant="h6" color="text.secondary">Nenhum modelo criado</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Crie seu primeiro checklist para começar as auditorias.
          </Typography>
          <Link href="/consultoria/modelos/criar" passHref>
            <Button variant="outlined">Criar Agora</Button>
          </Link>
        </Paper>
      )}

      {/* Grid de Modelos */}
      <Grid container spacing={3}>
        {modelos.map((modelo) => (
          <Grid size={{ xs: 12, md: 4 }} key={modelo.id}>
            <Paper sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', position: 'relative' }}>
              <IconButton size="small" sx={{ position: 'absolute', top: 10, right: 10 }}>
                <MoreVertical size={18} />
              </IconButton>
              
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <FileText size={24} className="text-blue-600" />
                <Chip 
                  label={modelo.ativo ? 'Ativo' : 'Inativo'} 
                  size="small" 
                  color={modelo.ativo ? 'success' : 'default'} 
                  variant="outlined" 
                />
              </Box>

              <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                {modelo.nome}
              </Typography>
              
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2, flexGrow: 1 }}>
                {modelo.descricao || 'Sem descrição definida.'}
              </Typography>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, pt: 2, borderTop: '1px solid #f0f0f0' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Calendar size={14} className="text-gray-400" />
                  <Typography variant="caption" color="text.secondary">
                    {modelo.frequencia_sugerida || 'Livre'}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <CheckCircle2 size={14} className="text-gray-400" />
                  <Typography variant="caption" color="text.secondary">
                    v{modelo.versao}
                  </Typography>
                </Box>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}