// app/ingredientes/novo/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Box, Typography, Button, Paper, TextField, 
  MenuItem, InputAdornment, Tabs, Tab, Divider
} from '@mui/material';
import Grid from '@mui/material/Grid';
import { Save, ArrowLeft, Leaf, Activity } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { useClient } from '@/lib/ClientContext';

export default function NovoIngredientePage() {
  const router = useRouter();
  const { activeClientId } = useClient(); // Usando o contexto corretamente
  const [loading, setLoading] = useState(false);
  const [tabIndex, setTabIndex] = useState(0);

  // Estado do Ingrediente
  const [formData, setFormData] = useState({
    nome: '',
    marca: '', // Pode salvar em 'fonte' ou campo específico
    tipo_ingrediente: 'SIMPLES',
    peso_unitario_g: '',
    // Nutrientes Básicos
    energia_kcal: '',
    carboidrato_g: '',
    proteina_g: '',
    lipideos_g: '', // Gorduras Totais
    gordura_saturada_g: '',
    fibra_alimentar_g: '',
    sodio_mg: '',
    acucar_total_g: ''
  });

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSalvar = async () => {
    if (!activeClientId) return alert('Selecione um cliente!');
    if (!formData.nome) return alert('Nome é obrigatório');

    setLoading(true);
    try {
      const { error } = await supabase.from('ingredientes').insert({
        cliente_id: activeClientId,
        nome: formData.nome,
        fonte: formData.marca, // Usando campo fonte para marca/fornecedor
        tipo_ingrediente: formData.tipo_ingrediente,
        peso_unitario_g: formData.peso_unitario_g ? Number(formData.peso_unitario_g) : null,
        
        // Nutrientes (Convertendo para número ou null)
        energia_kcal: formData.energia_kcal ? Number(formData.energia_kcal) : null,
        carboidrato_g: formData.carboidrato_g ? Number(formData.carboidrato_g) : null,
        proteina_g: formData.proteina_g ? Number(formData.proteina_g) : null,
        lipideos_g: formData.lipideos_g ? Number(formData.lipideos_g) : null,
        gordura_saturada_g: formData.gordura_saturada_g ? Number(formData.gordura_saturada_g) : null,
        fibra_alimentar_g: formData.fibra_alimentar_g ? Number(formData.fibra_alimentar_g) : null,
        sodio_mg: formData.sodio_mg ? Number(formData.sodio_mg) : null,
        acucar_total_g: formData.acucar_total_g ? Number(formData.acucar_total_g) : null,
        
        // Valores padrão para booleanos obrigatórios
        contem_gluten: false 
      });

      if (error) throw error;
      alert('Ingrediente cadastrado com sucesso!');
      router.push('/ingredientes'); // Volta para a lista
    } catch (err: any) {
      alert('Erro: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center' }}>
        <Button startIcon={<ArrowLeft />} onClick={() => router.back()} sx={{ mr: 2 }}>Voltar</Button>
        <Typography variant="h5" fontWeight="bold">Novo Ingrediente</Typography>
      </Box>

      <Paper sx={{ width: '100%', borderRadius: 2, overflow: 'hidden' }}>
        <Tabs value={tabIndex} onChange={(_, v) => setTabIndex(v)} variant="fullWidth" sx={{ bgcolor: 'grey.50' }}>
          <Tab icon={<Leaf size={20} />} label="Dados Gerais" />
          <Tab icon={<Activity size={20} />} label="Tabela Nutricional (100g)" />
        </Tabs>

        <Box sx={{ p: 4 }}>
          {/* ABA 1: DADOS GERAIS */}
          {tabIndex === 0 && (
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField 
                  label="Nome do Ingrediente *" 
                  fullWidth 
                  value={formData.nome}
                  onChange={e => handleChange('nome', e.target.value)}
                  placeholder="Ex: Arroz Branco Cozido"
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField 
                  label="Marca / Fonte" 
                  fullWidth 
                  value={formData.marca}
                  onChange={e => handleChange('marca', e.target.value)}
                  placeholder="Ex: Tabela TACO ou Marca X"
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField 
                  select 
                  label="Tipo" 
                  fullWidth 
                  value={formData.tipo_ingrediente}
                  onChange={e => handleChange('tipo_ingrediente', e.target.value)}
                >
                  <MenuItem value="SIMPLES">Ingrediente Simples</MenuItem>
                  <MenuItem value="COMPOSTO">Produto Composto (Industrializado)</MenuItem>
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField 
                  label="Peso Médio Unitário (g)" 
                  type="number" 
                  fullWidth 
                  value={formData.peso_unitario_g}
                  onChange={e => handleChange('peso_unitario_g', e.target.value)}
                  helperText="Opcional: Use se o item for vendido por unidade (ex: Ovo 50g)"
                />
              </Grid>
            </Grid>
          )}

          {/* ABA 2: NUTRICIONAL */}
          {tabIndex === 1 && (
            <Grid container spacing={3}>
              <Grid size={{ xs: 12 }}>
                <Typography variant="body2" color="info.main" sx={{ bgcolor: 'info.lighter', p: 1, borderRadius: 1 }}>
                  Informe os valores para <b>100g</b> ou <b>100ml</b> do alimento.
                </Typography>
              </Grid>
              
              <Grid size={{ xs: 6, md: 3 }}>
                <TextField label="Energia (kcal)" type="number" fullWidth value={formData.energia_kcal} onChange={e => handleChange('energia_kcal', e.target.value)} />
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                <TextField label="Carboidratos (g)" type="number" fullWidth value={formData.carboidrato_g} onChange={e => handleChange('carboidrato_g', e.target.value)} />
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                <TextField label="Açúcares Totais (g)" type="number" fullWidth value={formData.acucar_total_g} onChange={e => handleChange('acucar_total_g', e.target.value)} />
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                <TextField label="Proteínas (g)" type="number" fullWidth value={formData.proteina_g} onChange={e => handleChange('proteina_g', e.target.value)} />
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                <TextField label="Gorduras Totais (g)" type="number" fullWidth value={formData.lipideos_g} onChange={e => handleChange('lipideos_g', e.target.value)} />
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                <TextField label="Gord. Saturadas (g)" type="number" fullWidth value={formData.gordura_saturada_g} onChange={e => handleChange('gordura_saturada_g', e.target.value)} />
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                <TextField label="Fibra Alimentar (g)" type="number" fullWidth value={formData.fibra_alimentar_g} onChange={e => handleChange('fibra_alimentar_g', e.target.value)} />
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                <TextField label="Sódio (mg)" type="number" fullWidth value={formData.sodio_mg} onChange={e => handleChange('sodio_mg', e.target.value)} />
              </Grid>
            </Grid>
          )}

          <Divider sx={{ my: 3 }} />
          
          <Button 
            variant="contained" 
            size="large" 
            fullWidth 
            startIcon={<Save />}
            onClick={handleSalvar}
            disabled={loading}
            sx={{ fontWeight: 'bold' }}
          >
            {loading ? 'Salvando...' : 'Cadastrar Ingrediente'}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}