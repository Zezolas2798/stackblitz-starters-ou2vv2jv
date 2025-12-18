'use client';

import { useState, useEffect } from 'react';
import { 
  Dialog, DialogTitle, DialogContent, DialogActions, Button, 
  TextField, Box, Tabs, Tab, InputAdornment, 
  FormControlLabel, Checkbox, Autocomplete, Chip, Alert, IconButton, Typography, Divider, 
  createFilterOptions
} from '@mui/material';
import Grid from '@mui/material/Grid'; 
import { 
  Save, X, Activity, FileText, AlertTriangle, Leaf, Tag, Info, Plus
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { useClient } from '@/lib/ClientContext';

// Configuração do filtro para permitir a opção "Adicionar"
const filter = createFilterOptions<any>();

interface QuickIngredienteDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (novoIngrediente: any, categoriaSugerida?: string) => void;
  nomeSugerido?: string;
}

export default function QuickIngredienteDialog({ open, onClose, onSuccess, nomeSugerido }: QuickIngredienteDialogProps) {
  const { activeClientId } = useClient();
  const [tabIndex, setTabIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  
  // Dados Mestres
  const [alergenicosMestre, setAlergenicosMestre] = useState<any[]>([]);
  const [categoriasMestre, setCategoriasMestre] = useState<any[]>([]);
  
  // Estado do Formulário
  const [nome, setNome] = useState('');
  const [marca, setMarca] = useState('');
  
  // CATEGORIA: Pode ser um objeto {id, nome} ou uma string "Nova Categoria"
  const [categoriaValue, setCategoriaValue] = useState<any>(null);
  
  const [listaIngredientes, setListaIngredientes] = useState('');
  const [alergenicosSelecionados, setAlergenicosSelecionados] = useState<any[]>([]);
  const [contemGluten, setContemGluten] = useState(false);
  const [contemLactose, setContemLactose] = useState(false);
  
  const [nutrientes, setNutrientes] = useState({
    energia_kcal: '', carboidrato_g: '', acucar_total_g: '', acucar_adicionado_g: '',
    proteina_g: '', lipideos_g: '', gordura_saturada_g: '', gordura_trans_g: '',
    gordura_mono_g: '', gordura_poli_g: '', fibra_alimentar_g: '', sodio_mg: '',
    colesterol_mg: '', calcio_mg: '', ferro_mg: '', vitamina_a_mcg: '', vitamina_c_mg: ''
  });

  useEffect(() => {
    if (open && activeClientId) {
      setNome(nomeSugerido || '');
      loadDadosAuxiliares();
    }
  }, [open, nomeSugerido, activeClientId]);

  const loadDadosAuxiliares = async () => {
    const { data: alergData } = await supabase.from('anvisa_alergenicos').select('*').order('nome');
    if (alergData) setAlergenicosMestre(alergData);

    const { data: catData } = await supabase
      .from('cliente_categorias_produto')
      .select('id, nome')
      .eq('cliente_id', activeClientId!)
      .order('nome');
    if (catData) setCategoriasMestre(catData);
  };

  const handleChangeNutriente = (field: string, value: string) => {
    setNutrientes(prev => ({ ...prev, [field]: value }));
  };

  const handleSalvar = async () => {
    if (!activeClientId || !nome) return alert('Nome é obrigatório.');

    setLoading(true);
    try {
      // 1. LÓGICA ROBUSTA PARA SALVAR CATEGORIA
      let nomeCategoriaFinal = '';
      
      if (categoriaValue) {
        // Caso 1: Usuário selecionou um objeto existente
        if (typeof categoriaValue === 'object' && !categoriaValue.inputValue) {
            nomeCategoriaFinal = categoriaValue.nome;
        }
        // Caso 2: Usuário clicou em "Adicionar 'X'" (Objeto especial)
        else if (typeof categoriaValue === 'object' && categoriaValue.inputValue) {
            nomeCategoriaFinal = categoriaValue.inputValue;
        }
        // Caso 3: Usuário digitou e saiu do campo (String pura - freeSolo)
        else if (typeof categoriaValue === 'string') {
            nomeCategoriaFinal = categoriaValue;
        }

        // Se temos um nome válido, verificamos se precisa criar no banco
        if (nomeCategoriaFinal) {
            // Verifica se JÁ existe na lista carregada (case insensitive)
            const existe = categoriasMestre.some(c => c.nome.toLowerCase() === nomeCategoriaFinal.toLowerCase());
            
            if (!existe) {
                const { error: errCat } = await supabase
                    .from('cliente_categorias_produto')
                    .insert({ cliente_id: activeClientId, nome: nomeCategoriaFinal });
                
                if (errCat) console.error('Erro ao criar categoria:', errCat);
                // Mesmo com erro (ex: race condition), tentamos seguir
            }
        }
      }

      // 2. Inserir Ingrediente
      const { data: ing, error: errIng } = await supabase.from('ingredientes').insert({
        cliente_id: activeClientId,
        nome,
        fonte: marca,
        tipo_ingrediente: 'COMPOSTO',
        declaracao_ingredientes_fornecedor: listaIngredientes,
        contem_gluten: contemGluten,
        // contem_lactose: contemLactose,
        
        energia_kcal: Number(nutrientes.energia_kcal) || null,
        carboidrato_g: Number(nutrientes.carboidrato_g) || null,
        acucar_total_g: Number(nutrientes.acucar_total_g) || null,
        acucar_adicionado_g: Number(nutrientes.acucar_adicionado_g) || null,
        proteina_g: Number(nutrientes.proteina_g) || null,
        lipideos_g: Number(nutrientes.lipideos_g) || null,
        gordura_saturada_g: Number(nutrientes.gordura_saturada_g) || null,
        gordura_trans_g: Number(nutrientes.gordura_trans_g) || null,
        // gordura_mono_g: Number(nutrientes.gordura_mono_g) || null,
        // gordura_poli_g: Number(nutrientes.gordura_poli_g) || null,
        fibra_alimentar_g: Number(nutrientes.fibra_alimentar_g) || null,
        sodio_mg: Number(nutrientes.sodio_mg) || null,
        // colesterol_mg: Number(nutrientes.colesterol_mg) || null,
        // calcio_mg: Number(nutrientes.calcio_mg) || null,
        // ferro_mg: Number(nutrientes.ferro_mg) || null,
        // vitamina_a_mcg: Number(nutrientes.vitamina_a_mcg) || null,
        // vitamina_c_mg: Number(nutrientes.vitamina_c_mg) || null,
      }).select().single();

      if (errIng) throw errIng;

      // 3. Inserir Alergênicos
      if (alergenicosSelecionados.length > 0) {
        const links = alergenicosSelecionados.map(a => ({ ingrediente_id: ing.id, alergenico_id: a.id, contem: true, contem_derivado: false }));
        await supabase.from('ingredientes_alergenicos_link').insert(links);
      }

      // Retorna sucesso
      onSuccess(ing, nomeCategoriaFinal);
      resetForm();
      onClose();

    } catch (err: any) {
      alert('Erro ao salvar: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setNome(''); setMarca(''); setCategoriaValue(null); setListaIngredientes('');
    setNutrientes({
      energia_kcal: '', carboidrato_g: '', acucar_total_g: '', acucar_adicionado_g: '',
      proteina_g: '', lipideos_g: '', gordura_saturada_g: '', gordura_trans_g: '',
      gordura_mono_g: '', gordura_poli_g: '', fibra_alimentar_g: '', sodio_mg: '',
      colesterol_mg: '', calcio_mg: '', ferro_mg: '', vitamina_a_mcg: '', vitamina_c_mg: ''
    });
    setAlergenicosSelecionados([]); setContemGluten(false); setContemLactose(false); setTabIndex(0);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: 'grey.50' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <FileText className="text-blue-600" />
          <Typography variant="h6" fontWeight="bold">Cadastro Completo</Typography>
        </Box>
        <IconButton onClick={onClose} size="small"><X /></IconButton>
      </DialogTitle>

      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tabIndex} onChange={(_, v) => setTabIndex(v)} variant="fullWidth" indicatorColor="primary">
          <Tab icon={<Leaf size={18} />} label="Identificação" />
          <Tab icon={<Activity size={18} />} label="Tabela Nutricional" />
          <Tab icon={<AlertTriangle size={18} />} label="Alergênicos" />
        </Tabs>
      </Box>

      <DialogContent sx={{ pt: 3 }}>
        
        {/* ABA 1 */}
        {tabIndex === 0 && (
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 8 }}>
              <TextField label="Nome do Produto *" fullWidth value={nome} onChange={e => setNome(e.target.value)} placeholder="Ex: Biscoito Maria" />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField label="Marca / Fonte" fullWidth value={marca} onChange={e => setMarca(e.target.value)} />
            </Grid>
            
            {/* COMPONENTE DE CATEGORIA CORRIGIDO */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Autocomplete
                value={categoriaValue}
                onChange={(event, newValue) => {
                  if (typeof newValue === 'string') {
                    // Usuário digitou e deu enter
                    setCategoriaValue({ nome: newValue });
                  } else if (newValue && newValue.inputValue) {
                    // Usuário clicou em "Adicionar..."
                    setCategoriaValue({ nome: newValue.inputValue, inputValue: newValue.inputValue });
                  } else {
                    // Usuário selecionou existente
                    setCategoriaValue(newValue);
                  }
                }}
                filterOptions={(options, params) => {
                  const filtered = filter(options, params);
                  const { inputValue } = params;
                  // Se o que foi digitado não existe, adiciona opção de criar
                  const isExisting = options.some((option) => inputValue.toLowerCase() === option.nome.toLowerCase());
                  if (inputValue !== '' && !isExisting) {
                    filtered.push({
                      inputValue,
                      nome: `Adicionar "${inputValue}"`,
                    });
                  }
                  return filtered;
                }}
                selectOnFocus
                clearOnBlur
                handleHomeEndKeys
                freeSolo
                options={categoriasMestre}
                getOptionLabel={(option) => {
                  // Value selected with enter, right from the input
                  if (typeof option === 'string') return option;
                  // Add "xxx" option created dynamically
                  if (option.inputValue) return option.inputValue;
                  // Regular option
                  return option.nome;
                }}
                renderOption={(props, option) => {
                    const { key, ...otherProps } = props;
                    return (
                        <li key={key} {...otherProps}>
                            {option.nome.startsWith('Adicionar "') ? (
                                <Box sx={{ color: 'primary.main', display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
                                    <Plus size={16} /> {option.nome}
                                </Box>
                            ) : option.nome}
                        </li>
                    );
                }}
                renderInput={(params) => (
                  <TextField 
                    {...params} 
                    label="Categoria" 
                    placeholder="Selecione ou digite nova..." 
                    helperText="Digite para criar uma nova."
                    InputProps={{
                      ...params.InputProps,
                      endAdornment: (<><InputAdornment position="end"><Tag size={16} /></InputAdornment>{params.InputProps.endAdornment}</>)
                    }}
                  />
                )}
              />
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField label="Lista de Ingredientes" multiline rows={6} fullWidth value={listaIngredientes} onChange={e => setListaIngredientes(e.target.value)} placeholder="Copie do rótulo..." />
            </Grid>
          </Grid>
        )}

        {/* ABA 2 (NUTRICIONAL COMPLETA) */}
        {tabIndex === 1 && (
          <Box>
            <Alert severity="info" sx={{ mb: 2 }}>Valores para <b>100g</b> ou <b>100ml</b>.</Alert>
            <Grid container spacing={2}>
              <Grid size={{ xs: 6, md: 3 }}><NutrientInput label="Valor Energético" value={nutrientes.energia_kcal} onChange={(v: string) => handleChangeNutriente('energia_kcal', v)} unit="kcal" /></Grid>
              <Grid size={{ xs: 6, md: 3 }}><NutrientInput label="Carboidratos" value={nutrientes.carboidrato_g} onChange={(v: string) => handleChangeNutriente('carboidrato_g', v)} unit="g" /></Grid>
              <Grid size={{ xs: 6, md: 3 }}><NutrientInput label="Proteínas" value={nutrientes.proteina_g} onChange={(v: string) => handleChangeNutriente('proteina_g', v)} unit="g" /></Grid>
              <Grid size={{ xs: 6, md: 3 }}><NutrientInput label="Gorduras Totais" value={nutrientes.lipideos_g} onChange={(v: string) => handleChangeNutriente('lipideos_g', v)} unit="g" /></Grid>
              <Grid size={{ xs: 6, md: 3 }}><NutrientInput label="Gord. Saturadas" value={nutrientes.gordura_saturada_g} onChange={(v: string) => handleChangeNutriente('gordura_saturada_g', v)} unit="g" /></Grid>
              <Grid size={{ xs: 6, md: 3 }}><NutrientInput label="Gord. Trans" value={nutrientes.gordura_trans_g} onChange={(v: string) => handleChangeNutriente('gordura_trans_g', v)} unit="g" /></Grid>
              <Grid size={{ xs: 6, md: 3 }}><NutrientInput label="Fibra Alimentar" value={nutrientes.fibra_alimentar_g} onChange={(v: string) => handleChangeNutriente('fibra_alimentar_g', v)} unit="g" /></Grid>
              <Grid size={{ xs: 6, md: 3 }}><NutrientInput label="Sódio" value={nutrientes.sodio_mg} onChange={(v: string) => handleChangeNutriente('sodio_mg', v)} unit="mg" /></Grid>
              {/* Extras */}
              <Grid size={{ xs: 6, md: 4 }}><NutrientInput label="Açúcares Totais" value={nutrientes.acucar_total_g} onChange={(v: string) => handleChangeNutriente('acucar_total_g', v)} unit="g" /></Grid>
              <Grid size={{ xs: 6, md: 4 }}><NutrientInput label="Aç. Adicionados" value={nutrientes.acucar_adicionado_g} onChange={(v: string) => handleChangeNutriente('acucar_adicionado_g', v)} unit="g" /></Grid>
            </Grid>
          </Box>
        )}

        {/* ABA 3 */}
        {tabIndex === 2 && (
          <Box>
            <Box sx={{ display: 'flex', gap: 3, mb: 3 }}>
                <FormControlLabel control={<Checkbox checked={contemGluten} onChange={e => setContemGluten(e.target.checked)} color="error" />} label={<Typography sx={{ fontWeight: 'bold', color: 'error.main' }}>CONTÉM GLÚTEN</Typography>} />
                <FormControlLabel control={<Checkbox checked={contemLactose} onChange={e => setContemLactose(e.target.checked)} color="warning" />} label={<Typography sx={{ fontWeight: 'bold', color: 'warning.main' }}>CONTÉM LACTOSE</Typography>} />
            </Box>
            <Autocomplete multiple options={alergenicosMestre} getOptionLabel={(option) => option.nome} value={alergenicosSelecionados} onChange={(_, newVal) => setAlergenicosSelecionados(newVal)} renderInput={(params) => <TextField {...params} label="Alergênicos" />} renderTags={(value, getTagProps) => value.map((option, index) => { const { key, ...tagProps } = getTagProps({ index }); return (<Chip variant="outlined" label={option.nome} color="warning" key={key} {...tagProps} />); })} />
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button onClick={onClose} color="inherit">Cancelar</Button>
        <Button variant="contained" onClick={handleSalvar} disabled={loading} startIcon={<Save />}>Salvar e Usar</Button>
      </DialogActions>
    </Dialog>
  );
}

function NutrientInput({ label, value, unit, onChange }: any) {
  return <TextField label={label} value={value} onChange={e => onChange(e.target.value)} type="number" fullWidth size="small" InputProps={{ endAdornment: <InputAdornment position="end">{unit}</InputAdornment> }} />;
}