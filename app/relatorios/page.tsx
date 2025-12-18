// app/relatorios/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useClient } from '@/lib/ClientContext';
import { 
  Container, Typography, Box, Button, Checkbox, List, ListItem, 
  ListItemText, ListItemIcon, Paper, Divider, LinearProgress, 
  Grid, Chip, Stack, Table, TableBody, TableCell, TableHead, TableRow, 
  ListItemButton, Alert, CircularProgress, TextField, InputAdornment,
  Accordion, AccordionSummary, AccordionDetails
} from '@mui/material';
import PrintIcon from '@mui/icons-material/Print';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import AssignmentIcon from '@mui/icons-material/Assignment';
import BrushIcon from '@mui/icons-material/Brush';
import SearchIcon from '@mui/icons-material/Search';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ClassIcon from '@mui/icons-material/Class';

import { TabelaVertical, LupaFrontalANVISA, RenderBlocoDeclaracoes } from '@/components/NutritionalLabel';
import { ResultadoCalculo } from '@/lib/types';

// --- TIPOS ---
interface ItemComposicaoCompleto {
  nome: string;
  peso_liquido_g: number;
  unidade: string;
  fonte?: string | null;
  peso_unitario_g?: number | null;
}

interface ReceitaRelatorio {
  id: string;
  nome: string;
  rendimento_total_g: number;
  modo_preparo: string;
  foto_url?: string | null;
  tipos_receita?: { nome: string } | null; // CATEGORIA
  tabelaCalculada?: ResultadoCalculo;
  ingredientesDetalhados?: ItemComposicaoCompleto[];
}

export default function RelatoriosPage() {
  const { activeClientId, activeClient } = useClient();
  const [receitas, setReceitas] = useState<ReceitaRelatorio[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [modoImpressao, setModoImpressao] = useState<'FICHA' | 'NUTRICIONAL' | null>(null);
  
  const [searchTerm, setSearchTerm] = useState('');

  // Carrega lista inicial
  useEffect(() => {
    if (activeClientId) {
      setLoading(true);
      supabase.from('receitas')
        .select('id, nome, rendimento_total_g, modo_preparo, foto_url, tipos_receita(nome)')
        .eq('cliente_id', activeClientId)
        .order('nome')
        .then(({ data }) => { 
            if (data) setReceitas(data as any[]); 
            setLoading(false); 
        });
    }
  }, [activeClientId]);

  const handleToggleSelect = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === receitas.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(receitas.map(r => r.id)));
  };
  
  // Selecionar todas de uma categoria
  const handleSelectCategory = (itensCategoria: ReceitaRelatorio[]) => {
    const idsCategoria = itensCategoria.map(r => r.id);
    const todosSelecionados = idsCategoria.every(id => selectedIds.has(id));
    
    const newSet = new Set(selectedIds);
    if (todosSelecionados) {
        idsCategoria.forEach(id => newSet.delete(id));
    } else {
        idsCategoria.forEach(id => newSet.add(id));
    }
    setSelectedIds(newSet);
  };

  // Agrupamento
  const receitasAgrupadas = useMemo(() => {
    const filtradas = receitas.filter(r => 
      r.nome.toLowerCase().includes(searchTerm.toLowerCase())
    );
    const grupos: Record<string, ReceitaRelatorio[]> = {};
    filtradas.forEach(r => {
        const cat = r.tipos_receita?.nome || 'Sem Categoria';
        if (!grupos[cat]) grupos[cat] = [];
        grupos[cat].push(r);
    });
    return Object.keys(grupos).sort().reduce((obj, key) => {
        obj[key] = grupos[key];
        return obj;
    }, {} as Record<string, ReceitaRelatorio[]>);
  }, [receitas, searchTerm]);

  // --- PREPARAÇÃO DE DADOS ---
  const prepararImpressao = async (modo: 'FICHA' | 'NUTRICIONAL') => {
    if (selectedIds.size === 0) return alert('Selecione pelo menos uma receita.');
    
    setGenerating(true);
    setModoImpressao(modo);
    const ids = Array.from(selectedIds);
    let completed = 0;
    const receitasAtualizadas = [...receitas];

    for (const id of ids) {
      const index = receitasAtualizadas.findIndex(r => r.id === id);
      if (index === -1) continue;

      if (modo === 'FICHA' && !receitasAtualizadas[index].ingredientesDetalhados) {
        const { data: comps } = await supabase
          .from('composicao_receitas')
          .select('item_id, item_type, peso_liquido_g')
          .eq('receita_id', id);
        
        if (comps && comps.length > 0) {
          const idsIng = comps.filter(c => c.item_type === 'ingrediente').map(c => c.item_id);
          const idsRec = comps.filter(c => c.item_type === 'receita').map(c => c.item_id);
          
          const [resIng, resRec] = await Promise.all([
            idsIng.length > 0 ? supabase.from('ingredientes').select('id, nome, fonte, peso_unitario_g').in('id', idsIng) : { data: [] },
            idsRec.length > 0 ? supabase.from('receitas').select('id, nome').in('id', idsRec) : { data: [] }
          ]);

          const nomeMap = new Map();
          const fonteMap = new Map();
          const pesoUnitarioMap = new Map();

          resIng.data?.forEach((i: any) => {
            nomeMap.set(i.id, i.nome);
            fonteMap.set(i.id, i.fonte);
            pesoUnitarioMap.set(i.id, i.peso_unitario_g);
          });
          
          resRec.data?.forEach((r: any) => {
            nomeMap.set(r.id, r.nome);
            fonteMap.set(r.id, "Sub-receita");
          });

          receitasAtualizadas[index].ingredientesDetalhados = comps.map(c => ({
            nome: nomeMap.get(c.item_id) || 'Item desconhecido',
            peso_liquido_g: c.peso_liquido_g,
            unidade: 'g',
            fonte: fonteMap.get(c.item_id),
            peso_unitario_g: pesoUnitarioMap.get(c.item_id)
          }));
        }
      }

      if (modo === 'NUTRICIONAL' && !receitasAtualizadas[index].tabelaCalculada) {
        try {
          const { data } = await supabase.functions.invoke('calcular-nutrientes', { body: { receita_id: id } });
          if (data && !data.error) {
            receitasAtualizadas[index].tabelaCalculada = data as ResultadoCalculo;
          }
        } catch (e) {
          console.error(`Erro ao calcular receita ${id}`, e);
        }
      }

      completed++;
      setProgress((completed / ids.length) * 100);
    }

    setReceitas(receitasAtualizadas);
    setGenerating(false);
  };

  if (modoImpressao) {
    const itensParaImprimir = receitas.filter(r => selectedIds.has(r.id));
    
    return (
      <Box className="print-root" sx={{ bgcolor: '#525659', minHeight: '100vh', py: 4, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        
        <style jsx global>{`
          @media print {
            @page { margin: 15mm; size: A4 portrait; }
            html, body { margin: 0 !important; padding: 0 !important; background-color: white !important; -webkit-print-color-adjust: exact; }
            header, nav, .MuiAppBar-root, .no-print { display: none !important; }
            .print-root { background-color: white !important; padding: 0 !important; margin: 0 !important; display: block !important; width: 100% !important; height: auto !important; min-height: 0 !important; overflow: visible !important; }
            .recipe-container { width: 100% !important; min-height: 290mm; padding: 0 !important; margin-bottom: 0 !important; page-break-after: always !important; break-after: page !important; position: relative; display: block !important; }
            .recipe-container:first-of-type { page-break-before: auto !important; break-before: auto !important; padding-top: 0; }
            .no-break-inside { page-break-inside: avoid !important; break-inside: avoid !important; }
            img { display: block !important; max-width: 100% !important; print-color-adjust: exact; }
            * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; text-rendering: geometricPrecision !important; }
          }
          .recipe-container { width: 210mm; min-height: 297mm; background: white; margin-bottom: 24px; box-shadow: 0 4px 15px rgba(0,0,0,0.3); padding: 20mm; box-sizing: border-box; display: flex; flex-direction: column; }
        `}</style>

        <Paper className="no-print" elevation={8} sx={{ position: 'fixed', bottom: 30, left: '50%', transform: 'translateX(-50%)', px: 2, py: 1.5, borderRadius: 8, display: 'flex', gap: 2, zIndex: 9999, bgcolor: '#222', color: 'white', alignItems: 'center' }}>
          <Typography variant="body2" sx={{ mx: 2, fontWeight: 'bold' }}>
            {itensParaImprimir.length} documentos
          </Typography>
          <Button variant="contained" color="primary" onClick={() => window.print()} startIcon={<PrintIcon />}>
            Imprimir PDF
          </Button>
          {modoImpressao === 'NUTRICIONAL' && (
            <Button variant="contained" color="secondary" onClick={() => window.print()} startIcon={<BrushIcon />} title="PDF Vetorial">
              Vetor (EPS/AI)
            </Button>
          )}
          <Divider orientation="vertical" flexItem sx={{ bgcolor: '#555' }} />
          <Button variant="text" color="inherit" onClick={() => setModoImpressao(null)}>Fechar</Button>
        </Paper>

        <div className="print-root">
          {itensParaImprimir.map((receita, index) => (
            <div key={receita.id} className="recipe-container">
              
              <Box className="no-break-inside" sx={{ borderBottom: '3px solid #000', pb: 2, mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <Box>
                  <Typography variant="overline" sx={{ fontSize: '10px', letterSpacing: 3, color: '#555', fontWeight: 'bold', lineHeight: 1 }}>
                    {activeClient?.nome_cliente?.toUpperCase()} • {modoImpressao === 'FICHA' ? 'PRODUÇÃO' : 'ROTULAGEM'}
                  </Typography>
                  <Typography variant="h4" fontWeight="800" sx={{ lineHeight: 1.1, color: '#000', mt: 0.5, fontSize: '1.8rem' }}>
                    {receita.nome}
                  </Typography>
                  {receita.tipos_receita && <Chip label={receita.tipos_receita.nome} size="small" variant="outlined" sx={{ mt: 1, fontSize: '0.6rem', height: 20 }} />}
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Chip label={`Rendimento: ${receita.rendimento_total_g}g`} size="small" variant="outlined" sx={{ fontWeight: 'bold', borderColor: '#000', color: '#000', mb: 0.5 }} />
                  <Typography variant="caption" display="block" sx={{ color: '#999', fontSize: '0.7rem' }}>REF: {receita.id.slice(0, 6).toUpperCase()}</Typography>
                </Box>
              </Box>

              {receita.foto_url && (
                <Box className="no-break-inside" sx={{ mb: 4, display: 'flex', justifyContent: 'center' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img 
                    src={receita.foto_url} 
                    alt={receita.nome} 
                    style={{ maxWidth: '100%', maxHeight: '200px', objectFit: 'contain', border: '1px solid #eee' }} 
                    crossOrigin="anonymous"
                  />
                </Box>
              )}

              <Box sx={{ flexGrow: 1 }}>
                {modoImpressao === 'FICHA' ? (
                  <Stack spacing={4}>
                     <Box>
                        <Box sx={{ bgcolor: '#333', color: 'white', p: 1, mb: 0 }}>
                          <Typography variant="caption" fontWeight="bold" align="center" display="block">INGREDIENTES</Typography>
                        </Box>
                        <Table size="small" padding="normal">
                          <TableHead>
                            <TableRow>
                              <TableCell sx={{ fontWeight: 'bold' }}>Item</TableCell>
                              <TableCell align="right" sx={{ fontWeight: 'bold' }}>Qtd (g)</TableCell>
                              <TableCell align="right" sx={{ fontWeight: 'bold' }}>Unid.</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {receita.ingredientesDetalhados?.map((ing, idx) => {
                              let unidadesText = '-';
                              if (ing.peso_unitario_g && ing.peso_unitario_g > 0) {
                                const qtd = ing.peso_liquido_g / ing.peso_unitario_g;
                                const valorFormatado = parseFloat(qtd.toFixed(1));
                                const isExato = Math.abs(qtd - valorFormatado) < 0.01;
                                unidadesText = isExato ? `${valorFormatado}` : `~ ${valorFormatado}`;
                              }
                              return (
                                <TableRow key={idx}>
                                  <TableCell>
                                    {ing.nome}
                                    {ing.fonte && <Typography component="span" sx={{ display: 'block', fontSize: '0.6rem', color: '#888', fontStyle: 'italic' }}>[{ing.fonte}]</Typography>}
                                  </TableCell>
                                  <TableCell align="right" sx={{ fontWeight: 700 }}>{ing.peso_liquido_g}</TableCell>
                                  <TableCell align="right" sx={{ color: '#666', fontSize: '0.8rem' }}>{unidadesText}</TableCell>
                                </TableRow>
                              );
                            })}
                            <TableRow sx={{ bgcolor: '#f5f5f5' }}>
                              <TableCell sx={{ fontWeight: 'bold' }}>TOTAL</TableCell>
                              <TableCell align="right" sx={{ fontWeight: 'bold' }}>{receita.rendimento_total_g}</TableCell>
                              <TableCell></TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                     </Box>

                     <Box className="no-break-inside">
                        <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ borderBottom: '2px solid #ccc', pb: 1 }}>
                          MODO DE PREPARO
                        </Typography>
                        <Typography sx={{ whiteSpace: 'pre-wrap', fontSize: '1rem', lineHeight: 1.6, textAlign: 'justify', color: '#333' }}>
                          {receita.modo_preparo || 'Nenhuma instrução cadastrada.'}
                        </Typography>
                     </Box>
                  </Stack>

                ) : (
                  <Stack spacing={5} alignItems="center" sx={{ width: '100%', maxWidth: '14cm', mx: 'auto' }}>
                    {receita.tabelaCalculada ? (
                      <>
                        <Box className="no-break-inside" sx={{ width: '100%', p: 2, border: '1px solid #ddd', position: 'relative', display: 'flex', justifyContent: 'center', bgcolor: '#fafafa' }}>
                          <Typography variant="caption" sx={{ position: 'absolute', top: 0, left: 0, bgcolor: '#666', color: 'white', px: 1, py: 0.2, fontWeight: 'bold', fontSize: '0.6rem' }}>
                            PAINEL FRONTAL (RDC 429)
                          </Typography>
                          <Box sx={{ mt: 2 }}>
                             <LupaFrontalANVISA lupas={receita.tabelaCalculada.lupas} areaPainelCm2={null} layout="HORIZONTAL" />
                          </Box>
                        </Box>
                        <Box className="no-break-inside" sx={{ display: 'flex', justifyContent: 'center' }}>
                          <TabelaVertical tabela={receita.tabelaCalculada} />
                        </Box>
                        <Box className="no-break-inside" sx={{ width: '100%' }}>
                          <Typography variant="caption" fontWeight="bold" display="block" sx={{ mb: 0.5, color: '#000', borderBottom: '1px solid #000' }}>
                            DIZERES DE ROTULAGEM (RDC 727 / Lei 10.674)
                          </Typography>
                          <Paper variant="outlined" sx={{ p: 2, borderRadius: 0, borderColor: '#000', bgcolor: 'white' }}>
                            <RenderBlocoDeclaracoes declaracoes={receita.tabelaCalculada.declaracoes} />
                          </Paper>
                        </Box>
                        {receita.tabelaCalculada.alegacoes.length > 0 && (
                          <Box className="no-break-inside" sx={{ width: '100%' }}>
                            <Typography variant="caption" display="block" sx={{ mb: 0.5, fontWeight: 'bold', color: 'success.main', borderBottom: '1px solid green' }}>
                              ALEGAÇÕES PERMITIDAS (INC)
                            </Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                              {receita.tabelaCalculada.alegacoes.map(a => (
                                <Chip key={a} label={a} size="small" variant="outlined" color="success" sx={{ fontWeight: 'bold', bgcolor: '#f1f8e9', fontSize: '0.7rem' }} />
                              ))}
                            </Box>
                          </Box>
                        )}
                      </>
                    ) : (
                      <Typography color="error" align="center">Dados não calculados.</Typography>
                    )}
                  </Stack>
                )}
              </Box>

              <Box className="no-break-inside" sx={{ mt: 6, pt: 1, borderTop: '1px solid #eee', display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="caption" color="text.secondary">Gestor Nutricional • Documento Oficial</Typography>
                <Typography variant="caption" color="text.secondary">Emissão: {new Date().toLocaleDateString()}</Typography>
              </Box>

            </div>
          ))}
        </div>
      </Box>
    );
  }

  return (
    <Container maxWidth="md" sx={{ mt: 6, mb: 6 }}>
      <Typography variant="h4" gutterBottom fontWeight="800" sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <PrintIcon fontSize="large" color="primary" /> Central de Relatórios
      </Typography>
      {!activeClientId ? <Alert severity="warning">Selecione um Cliente Ativo.</Alert> : (
        <>
          <Paper sx={{ p: 4, mb: 4, bgcolor: 'white', border: '1px solid #e0e0e0', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Button variant="contained" size="large" startIcon={<MenuBookIcon />} onClick={() => prepararImpressao('FICHA')} disabled={generating || selectedIds.size === 0} fullWidth sx={{ height: '80px', fontSize: '1.1rem', display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                  <span style={{ fontWeight: 'bold' }}>LIVRO DE RECEITAS</span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 'normal', opacity: 0.9 }}>Fichas Técnicas para Produção</span>
                </Button>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <Button variant="contained" color="secondary" size="large" startIcon={<AssignmentIcon />} onClick={() => prepararImpressao('NUTRICIONAL')} disabled={generating || selectedIds.size === 0} fullWidth sx={{ height: '80px', fontSize: '1.1rem', display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                  <span style={{ fontWeight: 'bold' }}>CATÁLOGO NUTRICIONAL</span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 'normal', opacity: 0.9 }}>Tabelas e Rótulos (Vetor)</span>
                </Button>
              </Grid>
            </Grid>
            {generating && <Box sx={{ mt: 4 }}><Typography variant="caption" fontWeight="bold">PROCESSANDO DADOS... {Math.round(progress)}%</Typography><LinearProgress variant="determinate" value={progress} sx={{ height: 8, borderRadius: 4 }} /></Box>}
          </Paper>

          <TextField
            fullWidth
            placeholder="Buscar receita para imprimir..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }}
            sx={{ mb: 3, bgcolor: 'white' }}
          />

          <Paper variant="outlined" sx={{ bgcolor: 'white' }}>
             {/* Header Global */}
             <List dense sx={{ py: 0 }}>
                <ListItem disablePadding sx={{ bgcolor: '#f5f5f5', borderBottom: '1px solid #e0e0e0', py: 1.5 }}>
                   <ListItemButton onClick={handleSelectAll}>
                     <ListItemIcon><Checkbox edge="start" checked={receitas.length > 0 && selectedIds.size === receitas.length} indeterminate={selectedIds.size > 0 && selectedIds.size < receitas.length} tabIndex={-1} /></ListItemIcon>
                     <ListItemText primary={<Typography fontWeight="bold" color="primary">SELECIONAR TODAS ({receitas.length})</Typography>} />
                   </ListItemButton>
                </ListItem>
             </List>

            {loading ? <Box sx={{ p: 6, display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box> : (
                <Box>
                    {Object.entries(receitasAgrupadas).map(([categoria, itens]) => {
                        // Verifica se todos desta categoria estão selecionados
                        const todosCatSelecionados = itens.every(r => selectedIds.has(r.id));
                        const algumCatSelecionado = itens.some(r => selectedIds.has(r.id));
                        
                        return (
                            <Accordion key={categoria} defaultExpanded>
                                <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ bgcolor: '#fafafa', borderBottom: '1px solid #f0f0f0' }}>
                                    {/* Checkbox para selecionar a categoria inteira */}
                                    {/* stopPropagation impede que o clique no checkbox feche o acordeão */}
                                    <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }} onClick={(e) => e.stopPropagation()}>
                                        <Checkbox 
                                            edge="start" 
                                            checked={todosCatSelecionados} 
                                            indeterminate={!todosCatSelecionados && algumCatSelecionado}
                                            onChange={() => handleSelectCategory(itens)}
                                            sx={{ mr: 2 }}
                                        />
                                        <Stack direction="row" alignItems="center" spacing={1}>
                                            <ClassIcon fontSize="small" color="action" />
                                            <Typography fontWeight="bold" color="text.secondary">{categoria}</Typography>
                                            <Chip label={itens.length} size="small" sx={{ height: 20, fontSize: '0.7rem' }} />
                                        </Stack>
                                    </Box>
                                </AccordionSummary>
                                <AccordionDetails sx={{ p: 0 }}>
                                    <List dense disablePadding>
                                        {itens.map(r => (
                                            <ListItem key={r.id} disablePadding divider sx={{ pl: 9 }}> {/* Recuo para alinhar com o texto acima */}
                                                <ListItemButton onClick={() => handleToggleSelect(r.id)} selected={selectedIds.has(r.id)}>
                                                    <ListItemIcon><Checkbox edge="start" checked={selectedIds.has(r.id)} tabIndex={-1} /></ListItemIcon>
                                                    <ListItemText primary={<Typography fontWeight="500">{r.nome}</Typography>} secondary={`Rendimento: ${r.rendimento_total_g}g`} />
                                                </ListItemButton>
                                            </ListItem>
                                        ))}
                                    </List>
                                </AccordionDetails>
                            </Accordion>
                        )
                    })}
                </Box>
            )}
          </Paper>
        </>
      )}
    </Container>
  );
}