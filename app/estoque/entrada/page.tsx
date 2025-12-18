'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Box, Typography, Button, Paper, TextField, 
  MenuItem, Autocomplete, InputAdornment, Divider,
  FormControl, InputLabel, Select, Tooltip
} from '@mui/material';
import Grid from '@mui/material/Grid'; 
import { 
  Save, ArrowLeft, Truck, Thermometer, Scale, FileText, MapPin, Plus, History 
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { useClient } from '@/lib/ClientContext';
import QuickIngredienteDialog from '@/components/QuickIngredienteDialog';

export default function EntradaEstoquePage() {
  const router = useRouter();
  const { activeClientId: clienteId } = useClient();
  const [loading, setLoading] = useState(false);
  
  // Modais e Dados
  const [modalOpen, setModalOpen] = useState(false);
  const [termoBuscaIngrediente, setTermoBuscaIngrediente] = useState('');
  const [ingredientes, setIngredientes] = useState<any[]>([]);
  const [locaisDisponiveis, setLocaisDisponiveis] = useState<any[]>([]);
  const [categoriasDisponiveis, setCategoriasDisponiveis] = useState<any[]>([]);
  
  // NOVO: Sugestões de marcas baseadas no histórico
  const [marcasSugeridas, setMarcasSugeridas] = useState<string[]>([]);
  
  // Estados do Formulário
  const [ingredienteSelecionado, setIngredienteSelecionado] = useState<any | null>(null);
  const [categoria, setCategoria] = useState('');
  const [marca, setMarca] = useState('');
  const [fornecedor, setFornecedor] = useState('');
  const [notaFiscal, setNotaFiscal] = useState('');
  const [codigoLote, setCodigoLote] = useState('');
  const [sif, setSif] = useState('');
  const [qtdPacotes, setQtdPacotes] = useState('');
  const [pesoPacote, setPesoPacote] = useState('');
  const [unidadePeso, setUnidadePeso] = useState('KG');
  const [precoTotal, setPrecoTotal] = useState('');
  const [dataRecebimento, setDataRecebimento] = useState(new Date().toISOString().split('T')[0]);
  const [dataFabricacao, setDataFabricacao] = useState('');
  const [validade, setValidade] = useState('');
  const [temperatura, setTemperatura] = useState('');
  const [estadoProduto, setEstadoProduto] = useState('CONFORME');
  const [local, setLocal] = useState('');

  useEffect(() => {
    if (clienteId) loadDados();
  }, [clienteId]);

  // --- ROBÔ INTELIGENTE (Marca e Peso) ---
  useEffect(() => {
    async function fetchHistoricoMarcas() {
      if (!ingredienteSelecionado || !clienteId) return;

      // 1. Marca: Se o ingrediente tem Fonte fixa, usa ela. Senão busca histórico.
      if (ingredienteSelecionado.fonte) {
        setMarca(ingredienteSelecionado.fonte);
        setMarcasSugeridas([]); 
      } else {
        setMarca(''); // Limpa para escolha
        const { data } = await supabase
          .from('estoque_lotes')
          .select('marca')
          .eq('cliente_id', clienteId)
          .eq('ingrediente_id', ingredienteSelecionado.id)
          .not('marca', 'is', null);
        
        if (data) {
          const marcasUnicas = Array.from(new Set(data.map(item => item.marca).filter(Boolean)));
          setMarcasSugeridas(marcasUnicas as string[]);
        }
      }

      // 2. Peso: Sugere peso unitário cadastrado
      if (ingredienteSelecionado.peso_unitario_g) {
        if (ingredienteSelecionado.peso_unitario_g >= 1000) {
           setPesoPacote((ingredienteSelecionado.peso_unitario_g / 1000).toString());
           setUnidadePeso('KG');
        } else {
           setPesoPacote(ingredienteSelecionado.peso_unitario_g.toString());
           setUnidadePeso('G');
        }
      }
    }

    fetchHistoricoMarcas();
  }, [ingredienteSelecionado, clienteId]);

  async function loadDados() {
    const { data: ingData } = await supabase
      .from('ingredientes')
      .select('id, nome, fonte, peso_unitario_g')
      .eq('cliente_id', clienteId)
      .order('nome');
    if (ingData) setIngredientes(ingData);

    const { data: locaisData } = await supabase.from('cliente_locais_estoque').select('*').eq('cliente_id', clienteId).order('nome');
    if (locaisData) setLocaisDisponiveis(locaisData);

    const { data: catData } = await supabase.from('cliente_categorias_produto').select('*').eq('cliente_id', clienteId).order('nome');
    if (catData) setCategoriasDisponiveis(catData);
  }

  // CALLBACK: Chamado quando o modal cria um item com sucesso
  const handleIngredienteCriado = (novoIngrediente: any, categoriaSugerida?: string) => {
    // Adiciona o ingrediente à lista e seleciona
    setIngredientes(prev => [novoIngrediente, ...prev]);
    setIngredienteSelecionado(novoIngrediente);
    
    // Se tiver fonte definida no modal, preenche a marca
    if (novoIngrediente.fonte) setMarca(novoIngrediente.fonte);

    // Se veio uma categoria do modal, preenche e adiciona à lista se for nova
    if (categoriaSugerida) {
      const existe = categoriasDisponiveis.some(c => c.nome === categoriaSugerida);
      if (!existe) {
        setCategoriasDisponiveis(prev => [...prev, { id: 'temp_' + Date.now(), nome: categoriaSugerida }]);
      }
      setCategoria(categoriaSugerida);
    }
  };

  const calcularTotalEstoque = () => {
    const qtd = Number(qtdPacotes);
    const peso = Number(pesoPacote);
    if (!qtd || !peso) return { valor: 0, unidade: 'KG' };
    let total = qtd * peso;
    let unidadeFinal = unidadePeso;
    if (unidadePeso === 'G') { total /= 1000; unidadeFinal = 'KG'; }
    else if (unidadePeso === 'ML') { total /= 1000; unidadeFinal = 'L'; }
    return { valor: parseFloat(total.toFixed(3)), unidade: unidadeFinal };
  };
  const estoqueCalculado = calcularTotalEstoque();

  const handleSalvar = async () => {
    if (!clienteId || !ingredienteSelecionado || !codigoLote || !validade || !qtdPacotes || !pesoPacote || !local) {
      alert('Preencha os campos obrigatórios (*).');
      return;
    }
    setLoading(true);
    try {
      const { data: lote, error: erroLote } = await supabase.from('estoque_lotes').insert({
          cliente_id: clienteId,
          ingrediente_id: ingredienteSelecionado.id,
          data_recebimento: new Date(dataRecebimento).toISOString(),
          fornecedor, 
          marca: marca, // Marca Inteligente
          nota_fiscal: notaFiscal, 
          categoria_produto: categoria,
          codigo_lote_fornecedor: codigoLote, 
          sif_fornecedor: sif || null,
          data_fabricacao: dataFabricacao || null, data_validade_original: validade, data_validade_atual: validade,
          qtd_embalagens: Number(qtdPacotes), peso_unitario_embalagem: Number(pesoPacote), unidade_peso_embalagem: unidadePeso as any,
          quantidade_inicial: estoqueCalculado.valor, quantidade_atual: estoqueCalculado.valor, unidade_medida: estoqueCalculado.unidade,
          valor_unitario: precoTotal ? (Number(precoTotal) / estoqueCalculado.valor) : null,
          temperatura_recebimento: temperatura ? Number(temperatura) : null, estado_produto: estadoProduto, local_armazenamento: local,
          status_lote: estadoProduto === 'CONFORME' ? 'ATIVO' : 'BLOQUEADO'
        }).select().single();

      if (erroLote) throw erroLote;
      
      await supabase.from('estoque_movimentacoes').insert({
        lote_id: lote.id, tipo_movimento: 'ENTRADA', quantidade_movimentada: estoqueCalculado.valor,
        quantidade_nova: estoqueCalculado.valor, data_movimento: new Date().toISOString(), justificativa: `Recebimento NF ${notaFiscal} -> ${local}`
      });

      alert('Entrada registrada com sucesso!');
      router.push('/estoque');
    } catch (err: any) {
      alert('Erro: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Box sx={{ mb: 4, display: 'flex', alignItems: 'center' }}>
        <Button startIcon={<ArrowLeft />} onClick={() => router.back()} sx={{ mr: 2 }}>Voltar</Button>
        <Typography variant="h5" sx={{ fontWeight: 'bold', color: 'text.primary' }}>Recebimento de Mercadoria</Typography>
      </Box>

      {/* MODAL DE CADASTRO RÁPIDO */}
      <QuickIngredienteDialog 
        open={modalOpen} 
        onClose={() => setModalOpen(false)} 
        onSuccess={handleIngredienteCriado}
        nomeSugerido={termoBuscaIngrediente}
      />

      <Paper sx={{ p: 4, maxWidth: 1100, mx: 'auto', borderRadius: 3, boxShadow: 3 }}>
        
        {/* 1. NOTA FISCAL */}
        <Typography variant="h6" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1, color: 'primary.main', fontWeight: 600 }}>
          <FileText size={22} /> 1. Nota Fiscal e Fornecedor
        </Typography>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 3 }}><TextField label="Data Recebimento *" type="date" fullWidth InputLabelProps={{ shrink: true }} value={dataRecebimento} onChange={e => setDataRecebimento(e.target.value)} /></Grid>
          <Grid size={{ xs: 12, md: 6 }}><TextField label="Fornecedor" fullWidth value={fornecedor} onChange={e => setFornecedor(e.target.value)} placeholder="Ex: Distribuidora Alimentos Ltda" /></Grid>
          <Grid size={{ xs: 12, md: 3 }}><TextField label="Nº Nota Fiscal" fullWidth value={notaFiscal} onChange={e => setNotaFiscal(e.target.value)} /></Grid>
        </Grid>

        <Divider sx={{ my: 4 }} />

        {/* 2. IDENTIFICAÇÃO DO PRODUTO */}
        <Typography variant="h6" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1, color: 'primary.main', fontWeight: 600 }}>
          <Truck size={22} /> 2. Identificação do Produto
        </Typography>

        <Grid container spacing={3} alignItems="flex-start">
          <Grid size={{ xs: 12, md: 5 }}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Autocomplete
                fullWidth
                options={ingredientes}
                getOptionLabel={(option) => `${option.nome} ${option.fonte ? `(${option.fonte})` : ''}`}
                value={ingredienteSelecionado}
                onChange={(_, newValue) => setIngredienteSelecionado(newValue)}
                onInputChange={(_, newInputValue) => setTermoBuscaIngrediente(newInputValue)}
                renderInput={(params) => (
                  <TextField 
                    {...params} label="Ingrediente (Sistema) *" placeholder="Busque ou crie..."
                    helperText={ingredientes.length === 0 ? "Nenhum ingrediente." : "A marca será sugerida automaticamente."}
                  />
                )}
              />
              <Tooltip title="Item não cadastrado? Crie agora!">
                <Button variant="contained" color="secondary" sx={{ minWidth: 50, height: 56, mb: 2 }} onClick={() => setModalOpen(true)}><Plus /></Button>
              </Tooltip>
            </Box>
          </Grid>
          
          <Grid size={{ xs: 12, md: 4 }}>
            {/* MARCA INTELIGENTE (FreeSolo + Histórico) */}
            <Autocomplete
              freeSolo
              options={marcasSugeridas}
              value={marca}
              onInputChange={(_, newValue) => setMarca(newValue)}
              renderInput={(params) => (
                <TextField 
                  {...params} label="Marca do Produto" fullWidth placeholder="Selecione ou digite nova..."
                  helperText={marcasSugeridas.length > 0 ? "Sugestões do histórico." : "Digite para registrar."}
                  InputProps={{
                    ...params.InputProps,
                    endAdornment: (
                      <>
                        {marcasSugeridas.length > 0 && <InputAdornment position="end"><History size={16} color="gray" /></InputAdornment>}
                        {params.InputProps.endAdornment}
                      </>
                    )
                  }}
                />
              )}
            />
          </Grid>
          
          <Grid size={{ xs: 12, md: 3 }}>
            <FormControl fullWidth>
              <InputLabel>Categoria</InputLabel>
              <Select value={categoria} label="Categoria" onChange={e => setCategoria(e.target.value)} displayEmpty>
                {categoriasDisponiveis.map((cat) => (<MenuItem key={cat.id} value={cat.nome}>{cat.nome}</MenuItem>))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>

        <Divider sx={{ my: 4 }} />

        {/* 3. QUANTIDADE */}
        <Typography variant="h6" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1, color: 'primary.main', fontWeight: 600 }}>
          <Scale size={22} /> 3. Quantidade e Conversão
        </Typography>
        <Grid container spacing={3} alignItems="center">
          <Grid size={{ xs: 12, md: 2 }}><TextField label="Qtd. Embalagens *" type="number" fullWidth value={qtdPacotes} onChange={e => setQtdPacotes(e.target.value)} /></Grid>
          <Grid size={{ xs: 12, md: 2 }}><TextField label="Peso Unitário *" type="number" fullWidth value={pesoPacote} onChange={e => setPesoPacote(e.target.value)} /></Grid>
          <Grid size={{ xs: 12, md: 2 }}>
            <TextField select label="Unidade" fullWidth value={unidadePeso} onChange={e => setUnidadePeso(e.target.value)}>
              <MenuItem value="KG">KG</MenuItem><MenuItem value="G">G</MenuItem><MenuItem value="L">L</MenuItem><MenuItem value="ML">ML</MenuItem><MenuItem value="UN">UN</MenuItem>
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Paper variant="outlined" sx={{ p: 2, bgcolor: 'action.hover', textAlign: 'center' }}>
              <Typography variant="caption" sx={{ fontWeight: 'bold' }}>TOTAL ESTOQUE</Typography>
              <Typography variant="h5" color="success.main" fontWeight="bold">{estoqueCalculado.valor} {estoqueCalculado.unidade}</Typography>
            </Paper>
          </Grid>
        </Grid>

        <Divider sx={{ my: 4 }} />

        {/* 4. QUALIDADE E ARMAZENAMENTO */}
        <Typography variant="h6" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1, color: 'primary.main', fontWeight: 600 }}>
          <Thermometer size={22} /> 4. Qualidade e Armazenamento
        </Typography>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 4 }}><TextField label="Lote Fabricante *" fullWidth value={codigoLote} onChange={e => setCodigoLote(e.target.value)} /></Grid>
          <Grid size={{ xs: 12, md: 4 }}><TextField label="Validade *" type="date" fullWidth InputLabelProps={{ shrink: true }} value={validade} onChange={e => setValidade(e.target.value)} /></Grid>
          <Grid size={{ xs: 12, md: 4 }}><TextField label="Temp. (°C)" type="number" fullWidth value={temperatura} onChange={e => setTemperatura(e.target.value)} InputProps={{ endAdornment: <InputAdornment position="end">°C</InputAdornment> }} /></Grid>
          
          <Grid size={{ xs: 12, md: 4 }}>
            <FormControl fullWidth required>
              <InputLabel>Estoque de Destino</InputLabel>
              <Select value={local} label="Estoque de Destino" onChange={e => setLocal(e.target.value)}>
                {locaisDisponiveis.map((loc) => (<MenuItem key={loc.id} value={loc.nome}><Box sx={{ display: 'flex', gap: 1 }}><MapPin size={16} /> {loc.nome}</Box></MenuItem>))}
              </Select>
            </FormControl>
          </Grid>
          
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField select label="Estado" fullWidth value={estadoProduto} onChange={e => setEstadoProduto(e.target.value)}>
              <MenuItem value="CONFORME">Conforme</MenuItem><MenuItem value="EMBALAGEM_DANIFICADA">Emb. Danificada</MenuItem><MenuItem value="AVARIADO">Avariado</MenuItem>
            </TextField>
          </Grid>
        </Grid>

        <Box sx={{ mt: 5 }}>
          <Button variant="contained" size="large" fullWidth startIcon={<Save />} onClick={handleSalvar} disabled={loading} sx={{ height: 56, fontWeight: 'bold' }}>
            {loading ? 'Processando...' : 'Confirmar Entrada'}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}