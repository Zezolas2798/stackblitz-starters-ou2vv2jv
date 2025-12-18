// app/ingredientes/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useClient } from '@/lib/ClientContext'; 

import {
  Container, Typography, Box, TextField, Button, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, Paper, IconButton, CircularProgress, Alert, 
  Accordion, AccordionSummary, AccordionDetails, FormControlLabel, Checkbox, 
  Autocomplete, Chip, Grid, FormControl, InputLabel, Select, MenuItem, 
  SelectChangeEvent, InputAdornment, Divider, Stack, Tooltip
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'; 
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import ScienceIcon from '@mui/icons-material/Science';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import ScaleIcon from '@mui/icons-material/Scale';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import SearchIcon from '@mui/icons-material/Search';

import { Ingrediente, AnvisaAlergenico, AnvisaFuncaoAditivo } from '@/lib/types';

interface AditivoMestre {
  id: number;
  ins: string;
  nome: string;
  funcao_principal: string | null;
}

const ingredienteInicial: Omit<Ingrediente, 'id' | 'cliente_id' | 'created_at'> = {
  nome: '',
  tipo_ingrediente: 'SIMPLES',
  declaracao_ingredientes_fornecedor: null,
  funcao_aditivo: null,
  ins_code: null,
  peso_unitario_g: null,
  fonte: '',
  contem_gluten: false,
  energia_kcal: null,
  carboidrato_g: null,
  acucar_total_g: null,
  acucar_adicionado_g: null,
  proteina_g: null,
  lipideos_g: null,
  gordura_saturada_g: null,
  gordura_trans_g: null,
  fibra_alimentar_g: null,
  sodio_mg: null,
  gordura_mono_g: null,
  gordura_poli_g: null,
  colesterol_mg: null,
  lactose_g: null,
  galactose_g: null,
  poliois_totais_g: null,
  eritritol_g: null,
  manitol_g: null,
  sorbitol_g: null,
  xilitol_g: null,
  maltitol_g: null,
  amido_g: null,
  vitamina_a_mcg: null,
  vitamina_d_mcg: null,
  vitamina_e_mg: null,
  vitamina_k_mcg: null,
  vitamina_c_mg: null,
  vitamina_b1_mg: null,
  vitamina_b2_mg: null,
  vitamina_b3_mg: null,
  vitamina_b5_mg: null,
  vitamina_b6_mg: null,
  vitamina_b7_mcg: null,
  vitamina_b9_mcg: null,
  vitamina_b12_mcg: null,
  calcio_mg: null,
  cloreto_mg: null,
  cobre_mcg: null,
  cromo_mcg: null,
  ferro_mg: null,
  fluor_mg: null,
  fosforo_mg: null,
  iodo_mcg: null,
  magnesio_mg: null,
  manganes_mg: null,
  molibdenio_mcg: null,
  potassio_mg: null,
  selenio_mcg: null,
  zinco_mg: null,
};

type AlergenicoTag = {
  alergenico_id: number;
  nome: string;
  contem: boolean;
  contem_derivado: boolean;
};

const NutrientInput = ({ name, label, value, unit, onChange }: { name: string, label: string, value: any, unit: string, onChange: any }) => (
  <TextField 
    name={name} 
    label={label} 
    type="number" 
    value={value ?? ''} 
    onChange={onChange} 
    size="small" 
    fullWidth
    placeholder="0"
    InputLabelProps={{ shrink: true }}
    InputProps={{
      endAdornment: <InputAdornment position="end"><Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>{unit}</Typography></InputAdornment>,
    }}
    sx={{ '& .MuiInputBase-root': { backgroundColor: '#fafafa' } }}
  />
);

export default function IngredientesPage() {
  const [ingredientes, setIngredientes] = useState<Ingrediente[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState(ingredienteInicial);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [listaMestraAlergenicos, setListaMestraAlergenicos] = useState<AnvisaAlergenico[]>([]);
  const [listaMestraFuncoes, setListaMestraFuncoes] = useState<AnvisaFuncaoAditivo[]>([]);
  const [listaAditivosMestre, setListaAditivosMestre] = useState<AditivoMestre[]>([]);
  const [alergenosSelecionados, setAlergenosSelecionados] = useState<AlergenicoTag[]>([]);
  
  // NOVO: Estado para controlar quais opções de função aparecem no dropdown
  const [opcoesFuncaoDinamicas, setOpcoesFuncaoDinamicas] = useState<string[]>([]);
  
  const { activeClientId } = useClient();

  async function fetchDadosIniciais(clienteId: string) {
    setLoading(true);
    setError(null);

    const [alergenicosRes, funcoesRes, ingredientesRes, aditivosRes] = await Promise.all([
        listaMestraAlergenicos.length === 0 ? supabase.from('anvisa_alergenicos').select('id, nome').order('nome') : Promise.resolve({ data: null, error: null }),
        listaMestraFuncoes.length === 0 ? supabase.from('anvisa_funcoes_aditivos').select('id, nome').order('nome') : Promise.resolve({ data: null, error: null }),
        supabase.from('ingredientes').select('*').or(`cliente_id.eq.${clienteId},cliente_id.is.null`).order('nome', { ascending: true }),
        supabase.from('anvisa_aditivos').select('*').order('ins')
    ]);

    if (alergenicosRes.data) setListaMestraAlergenicos(alergenicosRes.data as AnvisaAlergenico[]);
    if (funcoesRes.data) {
        const funcoes = funcoesRes.data as AnvisaFuncaoAditivo[];
        setListaMestraFuncoes(funcoes);
        // Inicialmente, as opções dinâmicas são todas as funções possíveis
        setOpcoesFuncaoDinamicas(funcoes.map(f => f.nome));
    }
    if (aditivosRes.data) setListaAditivosMestre(aditivosRes.data as AditivoMestre[]);
    
    if (ingredientesRes.error) {
      console.error('Erro ao buscar dados:', ingredientesRes.error);
      setError('Falha ao buscar ingredientes.');
    } else {
      setIngredientes(ingredientesRes.data as Ingrediente[]);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (activeClientId) {
      fetchDadosIniciais(activeClientId);
    } else {
      setIngredientes([]); 
      setError(null);
      setLoading(false);
    }
  }, [activeClientId]);

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement> | SelectChangeEvent<string>) => {
    const { name, value } = e.target;
    if ((e.target as HTMLInputElement).type === 'checkbox') {
      setFormData((prev) => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
      return;
    }
    if ((e.target as HTMLInputElement).type === 'number') {
       const valorProcessado = value === '' ? null : parseFloat(value);
       setFormData((prev) => ({ ...prev, [name]: valorProcessado }));
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // --- LÓGICA DE SELEÇÃO INTELIGENTE DE ADITIVO ---
  const handleSelectAditivoMestre = (aditivo: AditivoMestre | null) => {
    if (aditivo) {
      const funcoesRaw = aditivo.funcao_principal || '';
      // Separa as funções se houver barras (ex: "Acidulante / Antioxidante")
      const funcoesPossiveis = funcoesRaw.split('/').map(f => f.trim()).filter(f => f.length > 0);
      
      // Atualiza as opções do dropdown para mostrar APENAS as funções válidas para este aditivo
      // Se não houver função cadastrada, mostra todas como fallback
      if (funcoesPossiveis.length > 0) {
          setOpcoesFuncaoDinamicas(funcoesPossiveis);
          
          // Se tiver só uma, já seleciona automaticamente
          if (funcoesPossiveis.length === 1) {
              setFormData(prev => ({
                ...prev,
                nome: aditivo.nome,
                ins_code: aditivo.ins,
                funcao_aditivo: funcoesPossiveis[0], 
                fonte: 'Tabela INS ANVISA'
              }));
          } else {
              // Se tiver múltiplas, limpa o campo para forçar o usuário a escolher
              setFormData(prev => ({
                ...prev,
                nome: aditivo.nome,
                ins_code: aditivo.ins,
                funcao_aditivo: '', // Usuário deve escolher
                fonte: 'Tabela INS ANVISA'
              }));
          }
      } else {
          // Fallback: restaura lista completa se o aditivo não tiver função definida
          setOpcoesFuncaoDinamicas(listaMestraFuncoes.map(f => f.nome));
          setFormData(prev => ({ ...prev, nome: aditivo.nome, ins_code: aditivo.ins, fonte: 'Tabela INS ANVISA' }));
      }
    } else {
        // Reset se limpar a seleção
        setOpcoesFuncaoDinamicas(listaMestraFuncoes.map(f => f.nome));
    }
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formData.nome || !activeClientId) {
      alert('O nome do ingrediente é obrigatório e um cliente deve estar ativo.');
      return;
    }

    const dadosParaSalvar = { ...formData, cliente_id: activeClientId };
    let ingredienteId = editingId;

    if (editingId) {
      const { error } = await supabase.from('ingredientes').update(dadosParaSalvar).eq('id', editingId);
      if (error) { alert('Erro ao atualizar: ' + error.message); return; }
    } else {
      const { data, error } = await supabase.from('ingredientes').insert(dadosParaSalvar).select('id').single();
      if (error || !data) { alert('Erro ao salvar: ' + error.message); return; }
      ingredienteId = data.id;
    }

    if (ingredienteId) {
      await supabase.from('ingredientes_alergenicos_link').delete().eq('ingrediente_id', ingredienteId);
      if (alergenosSelecionados.length > 0) {
        const { error: insertError } = await supabase.from('ingredientes_alergenicos_link').insert(
          alergenosSelecionados.map(tag => ({
            ingrediente_id: ingredienteId,
            alergenico_id: tag.alergenico_id,
            contem: tag.contem,
            contem_derivado: tag.contem_derivado
          }))
        );
        if (insertError) { alert('Erro ao salvar alergênicos: ' + insertError.message); return; }
      }
    }
    resetForm();
    if (activeClientId) fetchDadosIniciais(activeClientId);
  }

  async function handleDelete(id: string) {
    if (window.confirm('Tem certeza? Esta ação não pode ser desfeita.')) {
      const { error } = await supabase.from('ingredientes').delete().eq('id', id);
      if (error) alert('Erro ao excluir: ' + error.message);
      else if (activeClientId) fetchDadosIniciais(activeClientId);
    }
  }

  async function startEditing(ing: Ingrediente) {
    const { id, cliente_id, created_at, ...formDataToEdit } = ing;
    setEditingId(id);
    setFormData(formDataToEdit);
    
    // Ao editar, se for aditivo, precisamos garantir que a função atual esteja nas opções
    if (formDataToEdit.tipo_ingrediente === 'ADITIVO' && formDataToEdit.funcao_aditivo) {
        // Adiciona a função atual às opções se não estiver lá (para não quebrar o select)
        setOpcoesFuncaoDinamicas(prev => {
            if (!prev.includes(formDataToEdit.funcao_aditivo!)) {
                return [...prev, formDataToEdit.funcao_aditivo!].sort();
            }
            return prev;
        });
    } else {
        // Reset para lista completa se não for aditivo
        setOpcoesFuncaoDinamicas(listaMestraFuncoes.map(f => f.nome));
    }
    
    const { data } = await supabase.from('ingredientes_alergenicos_link').select('*, anvisa_alergenicos(nome)').eq('ingrediente_id', id);
    if (data) {
      setAlergenosSelecionados(data.map(item => ({
        alergenico_id: item.alergenico_id,
        nome: item.anvisa_alergenicos?.nome || 'Desconhecido',
        contem: item.contem,
        contem_derivado: item.contem_derivado
      })));
    }
  }

  function resetForm() {
    setEditingId(null);
    setFormData(ingredienteInicial);
    setAlergenosSelecionados([]); 
    setOpcoesFuncaoDinamicas(listaMestraFuncoes.map(f => f.nome)); // Restaura lista completa
  }

  const handleAddAlergeno = (alergeno: AnvisaAlergenico | null) => {
    if (!alergeno || alergenosSelecionados.find(a => a.alergenico_id === alergeno.id)) return;
    setAlergenosSelecionados(prev => [...prev, { alergenico_id: alergeno.id, nome: alergeno.nome, contem: false, contem_derivado: false }]);
  };
  const handleRemoveAlergeno = (id: number) => {
    setAlergenosSelecionados(prev => prev.filter(a => a.alergenico_id !== id));
  };
  const handleAlergenoCheckboxChange = (id: number, tipo: 'contem' | 'contem_derivado') => {
    setAlergenosSelecionados(prev => 
      prev.map(tag => 
        tag.alergenico_id === id ? { ...tag, [tipo]: !tag[tipo] } : tag
      )
    );
  };

  const filteredIngredientes = ingredientes.filter((ing) => ing.nome.toLowerCase().includes(searchTerm.toLowerCase()));

  const renderNutrientesPrincipais = () => (
    <Paper variant="outlined" sx={{ p: 2, mt: 2, borderColor: 'divider' }}>
      <Typography variant="subtitle2" color="primary" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
        <ScienceIcon fontSize="small" /> NUTRIENTES OBRIGATÓRIOS (Tabela Nutricional)
      </Typography>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 3 }}>
          <NutrientInput name="energia_kcal" label="Valor Energético" value={formData.energia_kcal} unit="kcal" onChange={handleFormChange} />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <NutrientInput name="carboidrato_g" label="Carboidratos" value={formData.carboidrato_g} unit="g" onChange={handleFormChange} />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <NutrientInput name="acucar_total_g" label="Açúcares Totais" value={formData.acucar_total_g} unit="g" onChange={handleFormChange} />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <NutrientInput name="acucar_adicionado_g" label="Aç. Adicionados" value={formData.acucar_adicionado_g} unit="g" onChange={handleFormChange} />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <NutrientInput name="proteina_g" label="Proteínas" value={formData.proteina_g} unit="g" onChange={handleFormChange} />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <NutrientInput name="lipideos_g" label="Gorduras Totais" value={formData.lipideos_g} unit="g" onChange={handleFormChange} />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <NutrientInput name="gordura_saturada_g" label="Gord. Saturadas" value={formData.gordura_saturada_g} unit="g" onChange={handleFormChange} />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <NutrientInput name="gordura_trans_g" label="Gord. Trans" value={formData.gordura_trans_g} unit="g" onChange={handleFormChange} />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <NutrientInput name="fibra_alimentar_g" label="Fibra Alimentar" value={formData.fibra_alimentar_g} unit="g" onChange={handleFormChange} />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <NutrientInput name="sodio_mg" label="Sódio" value={formData.sodio_mg} unit="mg" onChange={handleFormChange} />
        </Grid>
      </Grid>
    </Paper>
  );

  const renderNutrientesOpcionais = () => (
    <Accordion sx={{ mt: 2, border: '1px solid', borderColor: 'divider', boxShadow: 'none', '&:before': { display: 'none' } }}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>+ Nutrientes Detalhados (Vitaminas, Minerais, etc.)</Typography>
      </AccordionSummary>
      <AccordionDetails>
        <Grid container spacing={2}>
          <Grid size={12}><Typography variant="caption" sx={{ fontWeight: 'bold', color: 'text.secondary' }}>PERFIL LIPÍDICO & COLESTEROL</Typography></Grid>
          <Grid size={{ xs: 4 }}><NutrientInput name="gordura_mono_g" label="Gord. Mono" value={formData.gordura_mono_g} unit="g" onChange={handleFormChange} /></Grid>
          <Grid size={{ xs: 4 }}><NutrientInput name="gordura_poli_g" label="Gord. Poli" value={formData.gordura_poli_g} unit="g" onChange={handleFormChange} /></Grid>
          <Grid size={{ xs: 4 }}><NutrientInput name="colesterol_mg" label="Colesterol" value={formData.colesterol_mg} unit="mg" onChange={handleFormChange} /></Grid>
          
          <Grid size={12} sx={{ mt: 1 }}><Typography variant="caption" sx={{ fontWeight: 'bold', color: 'text.secondary' }}>DETALHAMENTO DE CARBOIDRATOS</Typography></Grid>
          <Grid size={{ xs: 6, sm: 3 }}><NutrientInput name="lactose_g" label="Lactose" value={formData.lactose_g} unit="g" onChange={handleFormChange} /></Grid>
          <Grid size={{ xs: 6, sm: 3 }}><NutrientInput name="galactose_g" label="Galactose" value={formData.galactose_g} unit="g" onChange={handleFormChange} /></Grid>
          <Grid size={{ xs: 6, sm: 3 }}><NutrientInput name="amido_g" label="Amido" value={formData.amido_g} unit="g" onChange={handleFormChange} /></Grid>
          <Grid size={{ xs: 6, sm: 3 }}><NutrientInput name="poliois_totais_g" label="Polióis Totais" value={formData.poliois_totais_g} unit="g" onChange={handleFormChange} /></Grid>

          <Grid size={12} sx={{ mt: 1 }}><Typography variant="caption" sx={{ fontWeight: 'bold', color: 'text.secondary' }}>VITAMINAS</Typography></Grid>
          <Grid size={{ xs: 6, sm: 3 }}><NutrientInput name="vitamina_a_mcg" label="Vit. A" value={formData.vitamina_a_mcg} unit="mcg" onChange={handleFormChange} /></Grid>
          <Grid size={{ xs: 6, sm: 3 }}><NutrientInput name="vitamina_c_mg" label="Vit. C" value={formData.vitamina_c_mg} unit="mg" onChange={handleFormChange} /></Grid>
          <Grid size={{ xs: 6, sm: 3 }}><NutrientInput name="vitamina_d_mcg" label="Vit. D" value={formData.vitamina_d_mcg} unit="mcg" onChange={handleFormChange} /></Grid>
          <Grid size={{ xs: 6, sm: 3 }}><NutrientInput name="vitamina_e_mg" label="Vit. E" value={formData.vitamina_e_mg} unit="mg" onChange={handleFormChange} /></Grid>
          
          <Grid size={12} sx={{ mt: 1 }}><Typography variant="caption" sx={{ fontWeight: 'bold', color: 'text.secondary' }}>MINERAIS</Typography></Grid>
          <Grid size={{ xs: 6, sm: 3 }}><NutrientInput name="calcio_mg" label="Cálcio" value={formData.calcio_mg} unit="mg" onChange={handleFormChange} /></Grid>
          <Grid size={{ xs: 6, sm: 3 }}><NutrientInput name="ferro_mg" label="Ferro" value={formData.ferro_mg} unit="mg" onChange={handleFormChange} /></Grid>
          <Grid size={{ xs: 6, sm: 3 }}><NutrientInput name="sodio_mg" label="Sódio" value={formData.sodio_mg} unit="mg" onChange={handleFormChange} /></Grid>
          <Grid size={{ xs: 6, sm: 3 }}><NutrientInput name="potassio_mg" label="Potássio" value={formData.potassio_mg} unit="mg" onChange={handleFormChange} /></Grid>
        </Grid>
      </AccordionDetails>
    </Accordion>
  );

  const renderAlergenicosESeguranca = () => (
    <Paper variant="outlined" sx={{ p: 2, mt: 2, bgcolor: '#fff8f8', borderColor: '#f5c6cb' }}>
      <Typography variant="subtitle2" color="error" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <WarningAmberIcon fontSize="small" />(Obrigatório)
      </Typography>
      
      <FormControlLabel
        control={<Checkbox checked={formData.contem_gluten} onChange={handleFormChange} name="contem_gluten" color="error" />}
        label={<Typography fontWeight="bold">CONTÉM GLÚTEN</Typography>}
      />
      
      <Divider sx={{ my: 1 }} />
      
      <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
        SELECIONE OS ALERGÊNICOS PRESENTES (RDC 727):
      </Typography>
      
      <Autocomplete
        options={listaMestraAlergenicos.filter(m => !alergenosSelecionados.some(s => s.alergenico_id === m.id))}
        getOptionLabel={(option) => option.nome}
        onChange={(_, newValue) => handleAddAlergeno(newValue)}
        value={null}
        renderInput={(params) => <TextField {...params} label="Adicionar Alergênico..." size="small" placeholder="Ex: Leite, Soja..." />}
        sx={{ mb: 2 }}
      />

      <Stack direction="row" flexWrap="wrap" gap={1}>
        {alergenosSelecionados.map((tag) => (
          <Paper key={tag.alergenico_id} sx={{ p: 1, display: 'flex', alignItems: 'center', gap: 1, border: '1px solid #e0e0e0' }}>
            <Chip label={tag.nome} color="error" size="small" />
            <FormControlLabel 
              control={<Checkbox size="small" checked={tag.contem} onChange={() => handleAlergenoCheckboxChange(tag.alergenico_id, 'contem')} />} 
              label={<Typography variant="caption">Contém</Typography>} 
            />
            <FormControlLabel 
              control={<Checkbox size="small" checked={tag.contem_derivado} onChange={() => handleAlergenoCheckboxChange(tag.alergenico_id, 'contem_derivado')} />} 
              label={<Typography variant="caption">Derivado</Typography>} 
            />
            <IconButton size="small" onClick={() => handleRemoveAlergeno(tag.alergenico_id)}><RemoveCircleOutlineIcon fontSize="small" /></IconButton>
          </Paper>
        ))}
      </Stack>
    </Paper>
  );

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 8 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <RestaurantIcon color="primary" fontSize="large" />
          <div>
            <Typography variant="h4" component="h1" fontWeight="bold">Ingredientes</Typography>
            <Typography variant="body2" color="text.secondary">Gerencie sua base de dados nutricionais</Typography>
          </div>
        </Box>
      </Box>

      {!activeClientId && (
        <Alert severity="warning" sx={{ mb: 3 }}>Selecione um Cliente Ativo no menu superior para começar.</Alert>
      )}

      <Paper elevation={0} sx={{ p: 3, mb: 4, border: '1px solid #e0e0e0', borderRadius: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6" color="primary">
            {editingId ? '✏️ Editando Ingrediente' : '➕ Novo Ingrediente'}
          </Typography>
          {editingId && <Button onClick={resetForm} size="small">Cancelar Edição</Button>}
        </Box>

        <form onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            
            {/* Bloco 1: Identificação e Classificação */}
            <Grid size={12}>
              <Grid container spacing={2} alignItems="flex-start">
                <Grid size={{ xs: 12, sm: 4 }}>
                  <FormControl fullWidth>
                    <InputLabel shrink>Tipo de Ingrediente</InputLabel>
                    <Select name="tipo_ingrediente" value={formData.tipo_ingrediente} label="Tipo de Ingrediente" onChange={handleFormChange} displayEmpty>
                      <MenuItem value="SIMPLES">Simples</MenuItem>
                      <MenuItem value="COMPOSTO">Composto</MenuItem>
                      <MenuItem value="ADITIVO">Aditivo</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                
                {/* BUSCA INTELIGENTE DE ADITIVOS */}
                {formData.tipo_ingrediente === 'ADITIVO' ? (
                   <Grid size={{ xs: 12, sm: 8 }}>
                      <Autocomplete
                        options={listaAditivosMestre}
                        getOptionLabel={(option) => `INS ${option.ins} - ${option.nome}`}
                        filterOptions={(options, { inputValue }) => 
                          options.filter(opt => 
                            opt.nome.toLowerCase().includes(inputValue.toLowerCase()) || 
                            opt.ins.includes(inputValue)
                          )
                        }
                        onChange={(_, newVal) => handleSelectAditivoMestre(newVal)}
                        renderInput={(params) => (
                          <TextField 
                            {...params} 
                            label="Buscar Aditivo (INS ou Nome)" 
                            placeholder="Digite o código ou nome..." 
                            helperText="Preenche automaticamente nome, código e filtra a função."
                            InputLabelProps={{ shrink: true }}
                            InputProps={{
                              ...params.InputProps,
                              startAdornment: <InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>
                            }}
                          />
                        )}
                      />
                   </Grid>
                ) : (
                   <Grid size={{ xs: 12, sm: 8 }}>
                      <TextField name="nome" label="Nome do Ingrediente" value={formData.nome} onChange={handleFormChange} required fullWidth placeholder="Ex: Farinha de Trigo Especial" InputLabelProps={{ shrink: true }} />
                   </Grid>
                )}

                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField name="fonte" label="Fonte da Informação" value={formData.fonte || ''} onChange={handleFormChange} fullWidth placeholder="Ex: Tabela TACO" helperText="Rastreabilidade" InputLabelProps={{ shrink: true }} />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    name="peso_unitario_g"
                    label="Peso Médio da Unidade"
                    type="number"
                    value={formData.peso_unitario_g ?? ''}
                    onChange={handleFormChange}
                    fullWidth
                    placeholder="Ex: 50"
                    InputLabelProps={{ shrink: true }}
                    InputProps={{
                      startAdornment: <InputAdornment position="start"><ScaleIcon fontSize="small" /></InputAdornment>,
                      endAdornment: <InputAdornment position="end">g</InputAdornment>,
                    }}
                    helperText="Para cálculo de unidades"
                  />
                </Grid>
                {formData.tipo_ingrediente === 'ADITIVO' && (
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField name="ins_code" label="Código INS" value={formData.ins_code || ''} onChange={handleFormChange} fullWidth placeholder="Ex: 100i" InputLabelProps={{ shrink: true }} />
                  </Grid>
                )}
              </Grid>
            </Grid>

            {/* Bloco 3: Detalhes Específicos (COM LÓGICA INTELIGENTE DE FUNÇÃO) */}
            <Grid size={12}>
              {formData.tipo_ingrediente === 'ADITIVO' && (
                <Autocomplete
                  options={opcoesFuncaoDinamicas}
                  value={formData.funcao_aditivo || null}
                  onChange={(_, newValue) => setFormData(prev => ({ ...prev, funcao_aditivo: newValue }))}
                  renderInput={(params) => (
                    <TextField 
                      {...params} 
                      label="Função Principal" 
                      helperText={opcoesFuncaoDinamicas.length < 5 ? "Selecione a função específica para esta receita." : "Ex: Acidulante, Conservante"} 
                      fullWidth 
                      InputLabelProps={{ shrink: true }} 
                    />
                  )}
                />
              )}

              {formData.tipo_ingrediente === 'COMPOSTO' && (
                <TextField
                  name="declaracao_ingredientes_fornecedor"
                  label="Lista de Ingredientes (Rótulo do Fornecedor)"
                  multiline rows={3} fullWidth
                  value={formData.declaracao_ingredientes_fornecedor || ''}
                  onChange={handleFormChange}
                  placeholder="Copie aqui a lista de ingredientes exata da embalagem..."
                  InputLabelProps={{ shrink: true }}
                  sx={{ mb: 2 }}
                />
              )}

              {/* Nutrientes */}
              {(formData.tipo_ingrediente === 'SIMPLES' || formData.tipo_ingrediente === 'COMPOSTO') && (
                <>
                  {renderNutrientesPrincipais()}
                  {renderNutrientesOpcionais()}
                </>
              )}
            </Grid>

            {/* Bloco 4: Alergênicos */}
            <Grid size={12}>
              {renderAlergenicosESeguranca()}
            </Grid>

            <Grid size={12}>
              <Button type="submit" variant="contained" size="large" fullWidth disabled={!activeClientId || loading} sx={{ height: 50 }}>
                {editingId ? 'Salvar Alterações' : 'Cadastrar Ingrediente'}
              </Button>
            </Grid>
          </Grid>
        </form>
      </Paper>

      <Typography variant="h5" gutterBottom sx={{ mt: 6 }}>Base de Ingredientes</Typography>
      <TextField
        placeholder="Pesquisar ingrediente..."
        variant="outlined"
        fullWidth
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        sx={{ mb: 2, bgcolor: 'background.paper' }}
        InputProps={{ startAdornment: <InputAdornment position="start">🔍</InputAdornment> }}
      />

      {loading && <CircularProgress sx={{ display: 'block', margin: '20px auto' }} />}

      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead sx={{ bgcolor: '#f5f5f5' }}>
            <TableRow>
              <TableCell><strong>Nome</strong></TableCell>
              <TableCell><strong>Fonte</strong></TableCell>
              <TableCell><strong>Tipo</strong></TableCell>
              <TableCell align="right"><strong>Kcal</strong></TableCell>
              <TableCell align="center"><strong>Ações</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredIngredientes.map((ing) => (
              <TableRow key={ing.id} hover>
                <TableCell>{ing.nome}</TableCell>
                <TableCell>
                  <Typography variant="caption" sx={{ bgcolor: '#eee', px: 1, py: 0.5, borderRadius: 1 }}>
                    {ing.fonte || 'N/A'}
                  </Typography>
                </TableCell>
                <TableCell>
                  {ing.tipo_ingrediente === 'ADITIVO' ? <Chip label="Aditivo" size="small" color="secondary" variant="outlined" /> :
                   ing.tipo_ingrediente === 'COMPOSTO' ? <Chip label="Composto" size="small" color="primary" variant="outlined" /> :
                   'Simples'}
                </TableCell>
                <TableCell align="right">{ing.energia_kcal ?? '-'}</TableCell>
                <TableCell align="center">
                  <IconButton size="small" onClick={() => startEditing(ing)} disabled={!ing.cliente_id}><EditIcon fontSize="small" /></IconButton>
                  <IconButton size="small" onClick={() => handleDelete(ing.id)} disabled={!ing.cliente_id} color="error"><DeleteIcon fontSize="small" /></IconButton>
                </TableCell>
              </TableRow>
            ))}
            {filteredIngredientes.length === 0 && !loading && (
              <TableRow><TableCell colSpan={5} align="center" sx={{ py: 3 }}>Nenhum ingrediente encontrado.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Container>
  );
}