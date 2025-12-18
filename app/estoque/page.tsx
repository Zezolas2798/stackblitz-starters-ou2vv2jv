'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Box, Typography, Button, Paper, Chip, 
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  IconButton, Tooltip, CircularProgress, MenuItem, TextField,
  InputAdornment
} from '@mui/material';

// Importação Padrão (na v6, este Grid já é o novo Grid2)
import Grid from '@mui/material/Grid'; 

import { 
  Plus, Package, History, ArrowRightLeft, MapPin, Search, Filter, Tag 
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { useClient } from '@/lib/ClientContext';
import { format, parseISO, differenceInCalendarDays } from 'date-fns';

const STATUS_VALIDADE_OPTIONS = [
  { value: 'VENCIDO', label: '🔴 Vencidos (< 0 dias)' },
  { value: 'CRITICO', label: '🟠 Quase Vencendo (0 a 30 dias)' },
  { value: 'ALERTA',  label: '🟡 Perto do Vencimento (31 a 89 dias)' },
  { value: 'OK',      label: '🟢 Longe do Vencimento (90+ dias)' },
];

export default function EstoquePage() {
  const { activeClientId } = useClient();
  const [lotes, setLotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // --- FILTROS ---
  const [filtroBusca, setFiltroBusca] = useState('');
  const [filtroLocal, setFiltroLocal] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [filtroValidade, setFiltroValidade] = useState('');

  // --- DROPDOWNS ---
  const [locaisDisponiveis, setLocaisDisponiveis] = useState<string[]>([]);
  const [categoriasDisponiveis, setCategoriasDisponiveis] = useState<string[]>([]);

  useEffect(() => {
    if (activeClientId) {
      loadEstoque();
    }
  }, [activeClientId]);

  async function loadEstoque() {
    setLoading(true);
    
    const { data: lotesData, error } = await supabase
      .from('estoque_lotes')
      .select('*, ingredientes(nome)')
      .eq('cliente_id', activeClientId)
      .neq('status_lote', 'ESGOTADO') 
      .order('data_validade_atual', { ascending: true }); 

    if (lotesData) {
      setLotes(lotesData);
      
      const locaisUnicos = Array.from(new Set(lotesData.map(l => l.local_armazenamento).filter(Boolean)));
      const categoriasUnicas = Array.from(new Set(lotesData.map(l => l.categoria_produto).filter(Boolean)));
      
      setLocaisDisponiveis(locaisUnicos as string[]);
      setCategoriasDisponiveis(categoriasUnicas as string[]);
    }
    setLoading(false);
  }

  const calcularStatusValidade = (dataValidade: string) => {
    if (!dataValidade) return 'OK';
    const diasRestantes = differenceInCalendarDays(parseISO(dataValidade), new Date());
    if (diasRestantes < 0) return 'VENCIDO';
    if (diasRestantes <= 30) return 'CRITICO';
    if (diasRestantes <= 89) return 'ALERTA';
    return 'OK';
  };

  const lotesFiltrados = lotes.filter(lote => {
    const termo = filtroBusca.toLowerCase();
    const matchBusca = 
      (lote.ingredientes?.nome || '').toLowerCase().includes(termo) ||
      (lote.marca || '').toLowerCase().includes(termo) ||
      (lote.codigo_lote_fornecedor || '').toLowerCase().includes(termo);

    const matchLocal = filtroLocal ? lote.local_armazenamento === filtroLocal : true;
    const matchCategoria = filtroCategoria ? lote.categoria_produto === filtroCategoria : true;

    let matchValidade = true;
    if (filtroValidade) {
      const statusCalculado = calcularStatusValidade(lote.data_validade_atual);
      matchValidade = statusCalculado === filtroValidade;
    }

    return matchBusca && matchLocal && matchCategoria && matchValidade;
  });

  const renderChipValidade = (dataValidade: string) => {
    const status = calcularStatusValidade(dataValidade);
    const dias = differenceInCalendarDays(parseISO(dataValidade), new Date());
    
    let color: 'default' | 'error' | 'warning' | 'success' = 'success';
    let label = `${dias} dias`;

    switch (status) {
      case 'VENCIDO': color = 'error'; label = `Vencido há ${Math.abs(dias)} dias`; break;
      case 'CRITICO': color = 'error'; label = `Vence em ${dias} dias`; break;
      case 'ALERTA':  color = 'warning'; label = `Vence em ${dias} dias`; break;
      case 'OK':      color = 'success'; label = `Vence em ${dias} dias`; break;
    }

    return <Chip label={label} color={color} size="small" variant={status === 'OK' ? 'outlined' : 'filled'} sx={{ fontWeight: 'bold' }} />;
  };

  return (
    <Box sx={{ pb: 10 }}>
      {/* Cabeçalho */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'text.primary' }}>
            Estoque Atual
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Gerenciamento de lotes e validade (FEFO).
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button variant="outlined" startIcon={<History size={20} />}>
            Histórico
          </Button>
          <Link href="/estoque/entrada" passHref>
            <Button variant="contained" startIcon={<Plus size={20} />} sx={{ fontWeight: 'bold' }}>
              Nova Entrada
            </Button>
          </Link>
        </Box>
      </Box>

      {/* BARRA DE FILTROS AVANÇADA */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, color: 'primary.main' }}>
            <Filter size={18} />
            <Typography variant="subtitle2" fontWeight="bold">Filtros Avançados</Typography>
        </Box>
        
        {/* CORREÇÃO DO GRID (Sintaxe V6) */}
        {/* Removemos 'item' e usamos 'size={{ xs: 12, md: 4 }}' */}
        <Grid container spacing={2}>
            {/* 1. Busca Texto */}
            <Grid size={{ xs: 12, md: 4 }}>
                <TextField 
                    fullWidth size="small" 
                    placeholder="Buscar Produto, Marca ou Lote..." 
                    value={filtroBusca} onChange={e => setFiltroBusca(e.target.value)}
                    InputProps={{ startAdornment: <InputAdornment position="start"><Search size={16} /></InputAdornment> }}
                />
            </Grid>

            {/* 2. Filtro Local */}
            <Grid size={{ xs: 12, md: 2 }}>
                <TextField select fullWidth size="small" label="Local" value={filtroLocal} onChange={e => setFiltroLocal(e.target.value)} SelectProps={{ displayEmpty: true }}>
                    <MenuItem value="">Todos os Locais</MenuItem>
                    {locaisDisponiveis.map(loc => <MenuItem key={loc} value={loc}>{loc}</MenuItem>)}
                </TextField>
            </Grid>

            {/* 3. Filtro Categoria */}
            <Grid size={{ xs: 12, md: 3 }}>
                <TextField select fullWidth size="small" label="Categoria" value={filtroCategoria} onChange={e => setFiltroCategoria(e.target.value)} SelectProps={{ displayEmpty: true }}>
                    <MenuItem value="">Todas as Categorias</MenuItem>
                    {categoriasDisponiveis.map(cat => <MenuItem key={cat} value={cat}>{cat}</MenuItem>)}
                </TextField>
            </Grid>

            {/* 4. Filtro Validade */}
            <Grid size={{ xs: 12, md: 3 }}>
                <TextField select fullWidth size="small" label="Situação Validade" value={filtroValidade} onChange={e => setFiltroValidade(e.target.value)} SelectProps={{ displayEmpty: true }}>
                    <MenuItem value="">Todas as Situações</MenuItem>
                    {STATUS_VALIDADE_OPTIONS.map(opt => (
                        <MenuItem key={opt.value} value={opt.value}>
                            {opt.label}
                        </MenuItem>
                    ))}
                </TextField>
            </Grid>
        </Grid>
      </Paper>

      {/* Tabela de Resultados */}
      <Paper sx={{ width: '100%', overflow: 'hidden', borderRadius: 2, boxShadow: 1 }}>
        {loading ? (
          <Box sx={{ p: 4, textAlign: 'center' }}><CircularProgress /></Box>
        ) : lotesFiltrados.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Package size={48} className="mx-auto text-gray-300 mb-2" />
            <Typography color="text.secondary">Nenhum item encontrado com estes filtros.</Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table sx={{ minWidth: 650 }}>
              <TableHead sx={{ bgcolor: 'grey.50' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold' }}>Produto / Detalhes</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Armazenamento</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Lote & Validade</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Quantidade</TableCell>
                  <TableCell align="right">Ações</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {lotesFiltrados.map((lote) => {
                  return (
                    <TableRow key={lote.id} hover>
                      <TableCell>
                        <Box>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, fontSize: '1rem' }}>
                            {lote.ingredientes?.nome || 'Ingrediente Desconhecido'}
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 1, mt: 0.5 }}>
                                {lote.marca && <Chip label={lote.marca} size="small" sx={{ fontSize: '0.7rem', height: 20 }} />}
                                {lote.categoria_produto && <Chip icon={<Tag size={10}/>} label={lote.categoria_produto} size="small" variant="outlined" sx={{ fontSize: '0.7rem', height: 20 }} />}
                            </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
                             <MapPin size={16} /> 
                             <Typography variant="body2">{lote.local_armazenamento || 'Sem local'}</Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                          <Typography variant="caption" sx={{ fontFamily: 'monospace', bgcolor: 'grey.100', px: 0.5, borderRadius: 0.5, width: 'fit-content' }}>
                            Lote: {lote.codigo_lote_fornecedor}
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                              {lote.data_validade_atual ? format(parseISO(lote.data_validade_atual), 'dd/MM/yyyy') : '-'}
                            </Typography>
                            {renderChipValidade(lote.data_validade_atual)}
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="h6" color="primary.main" sx={{ fontWeight: 'bold' }}>
                          {lote.quantidade_atual} <span style={{ fontSize: '0.8rem', color: '#666' }}>{lote.unidade_medida}</span>
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Tooltip title="Movimentar / Ajustar">
                          <IconButton size="small">
                            <ArrowRightLeft size={18} />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Box>
  );
}