// app/receitas/[id]/page.tsx
'use client';

import React, { useState, useEffect, useRef } from 'react';
import html2canvas from 'html2canvas'; 
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient'; 
import { useClient } from '@/lib/ClientContext';
import { 
  Container, Typography, Box, Button, CircularProgress, Alert, 
  Paper, Grid, List, ListItem, ListItemText, Chip, 
  FormControl, InputLabel, Select, MenuItem, Stack, Tooltip
} from '@mui/material';
import CalculateIcon from '@mui/icons-material/Calculate';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DownloadIcon from '@mui/icons-material/Download';
import LoadingButton from '@mui/lab/LoadingButton';
import LocalDiningIcon from '@mui/icons-material/LocalDining';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import VerifiedIcon from '@mui/icons-material/Verified';
import ClassIcon from '@mui/icons-material/Class';
import ScienceIcon from '@mui/icons-material/Science'; // Ícone para Aditivos

import { Receita, ComposicaoReceita, ResultadoCalculo } from '@/lib/types';
import { 
  TabelaVertical, TabelaVerticalQuebrada, 
  TabelaHorizontal, TabelaHorizontalQuebrada, 
  TabelaLinear, LupaFrontalANVISA, RenderBlocoDeclaracoes 
} from '@/components/NutritionalLabel';

type TabelaLayout = 'VERTICAL' | 'VERTICAL_QUEBRADA' | 'HORIZONTAL' | 'HORIZONTAL_QUEBRADA' | 'LINEAR';
type LupaLayout = 'VERTICAL' | 'HORIZONTAL' | 'COMPACTO';

type ReceitaCompleta = Receita & { composicao_receitas: (ComposicaoReceita)[]; };

// Interface estendida para exibição
type ComposicaoDisplayItem = { 
  id: string; 
  nome: string; 
  peso_liquido_g: number; 
  tipo: 'ingrediente' | 'receita'; 
  peso_unitario_g?: number | null;
  // NOVOS CAMPOS PARA ADITIVOS
  tipo_ingrediente?: string; 
  funcao_aditivo?: string | null;
  ins_code?: string | null;
};

export default function DetalhesReceitaPage() {
  const router = useRouter();
  const params = useParams();
  const recipeId = params.id as string;
  const { activeClientId } = useClient();
  const tabelaRef = useRef<HTMLDivElement>(null);

  const [receita, setReceita] = useState<ReceitaCompleta | null>(null);
  const [tabela, setTabela] = useState<ResultadoCalculo | null>(null);
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [composicaoDisplay, setComposicaoDisplay] = useState<ComposicaoDisplayItem[]>([]);
  
  const [layoutTabela, setLayoutTabela] = useState<TabelaLayout>('VERTICAL');
  const [lupaLayout, setLupaLayout] = useState<LupaLayout>('VERTICAL');
 
  useEffect(() => {
    if (recipeId && activeClientId) {
      const fetchReceita = async () => {
        setLoading(true);
        const { data, error } = await supabase
          .from('receitas')
          .select('*, anvisa_categorias(*), composicao_receitas(*), tipos_receita(*)')
          .eq('id', recipeId)
          .eq('cliente_id', activeClientId)
          .single();

        if (error) { setError('Erro ao buscar a receita.'); setLoading(false); return; }
        setReceita(data as any); 
        if (data.area_painel_principal_cm2 && data.area_painel_principal_cm2 <= 100) setLayoutTabela('LINEAR');
        else setLayoutTabela('VERTICAL');

        if (data.composicao_receitas && data.composicao_receitas.length > 0) {
          const ingredienteIds = data.composicao_receitas.filter((c: any) => c.item_type === 'ingrediente').map((c: any) => c.item_id);
          const receitaIds = data.composicao_receitas.filter((c: any) => c.item_type === 'receita').map((c: any) => c.item_id);
          
          // BUSCA ENRIQUECIDA: Traz tipo, função e INS
          const [ingData, recData] = await Promise.all([
            ingredienteIds.length > 0 ? supabase.from('ingredientes').select('id, nome, peso_unitario_g, tipo_ingrediente, funcao_aditivo, ins_code').in('id', ingredienteIds) : Promise.resolve({ data: [] }),
            receitaIds.length > 0 ? supabase.from('receitas').select('id, nome').in('id', receitaIds) : Promise.resolve({ data: [] })
          ]);
          
          const infoMap = new Map();

          if (ingData.data) ingData.data.forEach((item: any) => {
            infoMap.set(item.id, item); // Guarda o objeto todo do ingrediente
          });
          
          if (recData.data) recData.data.forEach((item: any) => {
             infoMap.set(item.id, { nome: item.nome, tipo_ingrediente: 'RECEITA' }); 
          });
          
          // Ordena: Ingredientes primeiro (por peso), Aditivos no final
          const listaMapeada = data.composicao_receitas.map((item: any) => {
            const info = infoMap.get(item.item_id) || {};
            return { 
              id: item.id, 
              nome: info.nome || 'Item não encontrado', 
              peso_liquido_g: item.peso_liquido_g, 
              tipo: item.item_type,
              peso_unitario_g: info.peso_unitario_g,
              tipo_ingrediente: info.tipo_ingrediente,
              funcao_aditivo: info.funcao_aditivo,
              ins_code: info.ins_code
            };
          });

          // Ordenação Visual: Normais (desc peso) -> Aditivos (alfabético)
          const normais = listaMapeada.filter((i: any) => i.tipo_ingrediente !== 'ADITIVO').sort((a: any, b: any) => b.peso_liquido_g - a.peso_liquido_g);
          const aditivos = listaMapeada.filter((i: any) => i.tipo_ingrediente === 'ADITIVO').sort((a: any, b: any) => a.nome.localeCompare(b.nome));

          setComposicaoDisplay([...normais, ...aditivos]);
        }
        setLoading(false);
      };
      fetchReceita();
    }
  }, [recipeId, activeClientId]); 

  const handleCalculate = async () => {
    setCalculating(true); setError(null); setTabela(null);
    try {
      const { data, error } = await supabase.functions.invoke('calcular-nutrientes', { body: { receita_id: recipeId } });
      if (error) throw error; if (data.error) throw new Error(data.error);
      setTabela(data as ResultadoCalculo);
    } catch (err: any) { setError(err.message); } finally { setCalculating(false); }
  };

  const handleDownloadJPEG = () => {
    if (!tabelaRef.current) return;
    html2canvas(tabelaRef.current, { scale: 3, backgroundColor: '#FFFFFF', useCORS: true }).then(canvas => {
      const link = document.createElement('a'); link.href = canvas.toDataURL('image/jpeg', 0.9); link.download = `${receita?.nome || 'rotulo'}-anvisa.jpg`; link.click();
    });
  };

  const renderQtdUnidades = (item: ComposicaoDisplayItem) => {
    if (item.peso_unitario_g && item.peso_unitario_g > 0) {
      const unidades = item.peso_liquido_g / item.peso_unitario_g;
      const valorFormatado = parseFloat(unidades.toFixed(1));
      const isExato = Math.abs(unidades - valorFormatado) < 0.01;
      const prefixo = isExato ? "" : "~ ";
      return <Typography component="span" variant="body2" sx={{ color: 'text.secondary', ml: 1, fontStyle: 'italic' }}>({prefixo}{valorFormatado} un)</Typography>;
    }
    return null;
  };

  if (loading) return <Container><CircularProgress sx={{ mt: 5, mx: 'auto', display: 'block' }} /></Container>;
  if (!receita) return <Container><Alert severity="error">Receita não encontrada.</Alert></Container>;

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Button startIcon={<ArrowBackIcon />} onClick={() => router.push('/receitas')} variant="outlined" size="small">Voltar</Button>
          <div>
            <Typography variant="h4" fontWeight="bold">{receita.nome}</Typography>
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="caption" color="text.secondary">Rendimento: {receita.rendimento_total_g}g</Typography>
              {receita.tipos_receita && <Chip icon={<ClassIcon style={{ fontSize: 14 }} />} label={receita.tipos_receita.nome} size="small" color="primary" variant="outlined" />}
            </Stack>
          </div>
        </Box>
        <Button variant="contained" onClick={() => router.push(`/receitas/criar?id=${receita.id}`)}>Editar Receita</Button>
      </Box>
      
      <Grid container spacing={4}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Stack spacing={3}>
             {receita.foto_url && (
                <Box sx={{ width: '100%', height: '250px', bgcolor: '#f5f5f5', border: '1px solid #e0e0e0', borderRadius: 2, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={receita.foto_url} alt={receita.nome} style={{ width: '100%', height: '100%', objectFit: 'contain' }} crossOrigin="anonymous" />
                </Box>
             )}
            <Paper elevation={0} sx={{ p: 3, border: '1px solid #e0e0e0', borderRadius: 2 }}>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><LocalDiningIcon color="primary" /> Modo de Preparo</Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', color: 'text.secondary', textAlign: 'justify' }}>{receita.modo_preparo || "Nenhum modo de preparo cadastrado."}</Typography>
            </Paper>
            
            {/* COMPOSIÇÃO ATUALIZADA */}
            <Paper elevation={0} sx={{ p: 3, border: '1px solid #e0e0e0', borderRadius: 2 }}>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><ReceiptLongIcon color="primary" /> Composição</Typography>
              <List dense sx={{ bgcolor: '#f9f9f9', borderRadius: 1 }}>
                {composicaoDisplay.map(item => (
                  <ListItem key={item.id} divider>
                    <ListItemText 
                      primary={
                        <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body2" fontWeight={500}>{item.nome}</Typography>
                          {/* Chip Diferenciado para Aditivos */}
                          {item.tipo_ingrediente === 'ADITIVO' && (
                             <Tooltip title={`Função: ${item.funcao_aditivo || 'Não definida'}`}>
                               <Chip 
                                 icon={<ScienceIcon style={{ fontSize: 12 }} />} 
                                 label={item.funcao_aditivo || 'Aditivo'} 
                                 size="small" 
                                 color="warning" 
                                 variant="outlined" 
                                 sx={{ height: 20, fontSize: '0.65rem' }}
                               />
                             </Tooltip>
                          )}
                          {item.tipo === 'receita' && <Chip label="Sub" size="small" color="default" sx={{ height: 20, fontSize: '0.65rem' }} />}
                        </Box>
                      } 
                      secondary={
                        <span>
                          {item.peso_liquido_g}g
                          {renderQtdUnidades(item)}
                        </span>
                      } 
                    />
                  </ListItem>
                ))}
              </List>
            </Paper>
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 7 }}>
          <Paper elevation={2} sx={{ p: 3, bgcolor: '#fcfcfc', border: '1px solid #ddd', minHeight: '80vh' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" fontWeight="bold" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><VerifiedIcon color="success" /> Conformidade RDC 429/IN 75</Typography>
              {tabela && <Chip label="Cálculo Realizado" color="success" size="small" />}
            </Box>
            {!tabela && <Box sx={{ textAlign: 'center', py: 8, bgcolor: '#fff', border: '2px dashed #eee', borderRadius: 2 }}><LoadingButton onClick={handleCalculate} loading={calculating} startIcon={<CalculateIcon />} variant="contained" size="large">Gerar Rótulo</LoadingButton></Box>}
            {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
            {tabela && (
              <Box sx={{ mt: 3 }}>
                <Paper variant="outlined" sx={{ p: 2, mb: 3, bgcolor: '#f5f5f5' }}>
                  <Grid container spacing={2} alignItems="center">
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <FormControl size="small" fullWidth>
                        <InputLabel>Modelo Tabela</InputLabel>
                        <Select value={layoutTabela} label="Modelo Tabela" onChange={(e) => setLayoutTabela(e.target.value as TabelaLayout)}>
                          <MenuItem value="VERTICAL">Vertical (Padrão)</MenuItem>
                          <MenuItem value="VERTICAL_QUEBRADA">Vertical Quebrada</MenuItem>
                          <MenuItem value="HORIZONTAL">Horizontal (Lateral)</MenuItem>
                          <MenuItem value="HORIZONTAL_QUEBRADA">Horizontal Quebrada</MenuItem>
                          <MenuItem value="LINEAR">Linear</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <FormControl size="small" fullWidth>
                        <InputLabel>Modelo Lupa</InputLabel>
                        <Select value={lupaLayout} label="Modelo Lupa" onChange={(e) => setLupaLayout(e.target.value as LupaLayout)}>
                          <MenuItem value="VERTICAL">Vertical (Padrão)</MenuItem>
                          <MenuItem value="HORIZONTAL">Horizontal</MenuItem>
                          <MenuItem value="COMPACTO">Compacto</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}><Button fullWidth variant="outlined" startIcon={<DownloadIcon />} onClick={handleDownloadJPEG}>Baixar Imagem</Button></Grid>
                  </Grid>
                </Paper>
                {tabela.alegacoes.length > 0 && (
                   <Box sx={{ mb: 3 }}>
                     <Typography variant="subtitle2" color="success.main" fontWeight="bold" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><VerifiedIcon fontSize="small" /> ALEGAÇÕES PERMITIDAS:</Typography>
                     <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>{tabela.alegacoes.map((a) => <Chip key={a} label={a} color="success" variant="outlined" size="small" sx={{ fontWeight: 'bold', bgcolor: '#f1f8e9', fontSize: '0.75rem' }} />)}</Box>
                   </Box>
                )}
                <Box sx={{ bgcolor: 'white', p: 4, border: '1px solid #ccc', borderRadius: 1, boxShadow: '0 4px 20px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', alignItems: 'center' }} ref={tabelaRef}>
                  <Box sx={{ mb: 4, width: '100%', display: 'flex', justifyContent: 'center' }}><LupaFrontalANVISA lupas={tabela.lupas} areaPainelCm2={receita.area_painel_principal_cm2} layout={lupaLayout} /></Box>
                  <Box sx={{ mb: 4, width: '100%', display: 'flex', justifyContent: 'center' }}>
                    {layoutTabela === 'VERTICAL' && <TabelaVertical tabela={tabela} />}
                    {layoutTabela === 'VERTICAL_QUEBRADA' && <TabelaVerticalQuebrada tabela={tabela} />}
                    {layoutTabela === 'HORIZONTAL' && <TabelaHorizontal tabela={tabela} />}
                    {layoutTabela === 'HORIZONTAL_QUEBRADA' && <TabelaHorizontalQuebrada tabela={tabela} />}
                    {layoutTabela === 'LINEAR' && <TabelaLinear tabela={tabela} />}
                  </Box>
                  <Box sx={{ width: '100%', maxWidth: '400px' }}><RenderBlocoDeclaracoes declaracoes={tabela.declaracoes} /></Box>
                </Box>
                <Typography variant="caption" display="block" align="center" sx={{ mt: 2, color: 'text.secondary' }}>* Layout gerado conforme dimensões da IN 75/2020.</Typography>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
}