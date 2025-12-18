// app/consultoria/modelos/criar/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Box, Typography, Button, Paper, TextField, 
  MenuItem, IconButton, Divider, Switch, FormControlLabel,
  Snackbar, Alert
} from '@mui/material';
import Grid from '@mui/material/Grid';
import { 
  Plus, Trash2, GripVertical, Save, ArrowLeft, Image as ImageIcon 
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { useClient } from '@/lib/ClientContext';

// Tipos locais para o estado do formulário
type NovoItem = {
  texto_pergunta: string;
  tipo_resposta: 'CONFORME_NAOCONFORME' | 'TEXTO' | 'NUMERO' | 'TEMPERATURA' | 'FOTO';
  obrigatorio: boolean;
  requer_foto: boolean;
};

type NovaSecao = {
  titulo: string;
  itens: NovoItem[];
};

export default function CriarModeloPage() {
  const router = useRouter();
  const { clienteId } = useClient();
  const [loading, setLoading] = useState(false);
  
  // Dados do Modelo
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [frequencia, setFrequencia] = useState('DIARIO');
  
  // Dados das Seções e Itens
  const [secoes, setSecoes] = useState<NovaSecao[]>([
    { titulo: 'Seção 1', itens: [] } // Começa com uma seção vazia
  ]);

  // Funções de Manipulação do Estado
  const addSecao = () => {
    setSecoes([...secoes, { titulo: `Nova Seção ${secoes.length + 1}`, itens: [] }]);
  };

  const removeSecao = (idx: number) => {
    const novas = [...secoes];
    novas.splice(idx, 1);
    setSecoes(novas);
  };

  const updateSecaoTitulo = (idx: number, titulo: string) => {
    const novas = [...secoes];
    novas[idx].titulo = titulo;
    setSecoes(novas);
  };

  const addItem = (secaoIdx: number) => {
    const novas = [...secoes];
    novas[secaoIdx].itens.push({
      texto_pergunta: '',
      tipo_resposta: 'CONFORME_NAOCONFORME',
      obrigatorio: true,
      requer_foto: false
    });
    setSecoes(novas);
  };

  const removeItem = (secaoIdx: number, itemIdx: number) => {
    const novas = [...secoes];
    novas[secaoIdx].itens.splice(itemIdx, 1);
    setSecoes(novas);
  };

  const updateItem = (secaoIdx: number, itemIdx: number, field: keyof NovoItem, value: any) => {
    const novas = [...secoes];
    novas[secaoIdx].itens[itemIdx] = { ...novas[secaoIdx].itens[itemIdx], [field]: value };
    setSecoes(novas);
  };

  // Função de Salvamento (A Lógica Complexa)
  const salvarModelo = async () => {
    if (!nome) return alert('Dê um nome ao modelo.');
    if (!clienteId) return alert('Selecione um cliente no topo.');

    setLoading(true);
    try {
      // 1. Criar o Modelo
      const { data: modeloData, error: modError } = await supabase
        .from('checklist_modelos')
        .insert({
          cliente_id: clienteId,
          nome,
          descricao,
          frequencia_sugerida: frequencia,
          ativo: true,
          versao: 1
        })
        .select()
        .single();

      if (modError) throw modError;
      const modeloId = modeloData.id;

      // 2. Loop para criar Seções e Itens (Sequencial para garantir ordem)
      for (let i = 0; i < secoes.length; i++) {
        const secao = secoes[i];
        
        // Inserir Seção
        const { data: secaoData, error: secError } = await supabase
          .from('checklist_secoes')
          .insert({
            modelo_id: modeloId,
            titulo: secao.titulo,
            ordem: i
          })
          .select()
          .single();

        if (secError) throw secError;
        const secaoId = secaoData.id;

        // Inserir Itens da Seção
        if (secao.itens.length > 0) {
          const itensParaInserir = secao.itens.map((item, itemIdx) => ({
            secao_id: secaoId,
            texto_pergunta: item.texto_pergunta,
            tipo_resposta: item.tipo_resposta,
            obrigatorio: item.obrigatorio,
            requer_foto: item.requer_foto,
            ordem: itemIdx
          }));

          const { error: itemError } = await supabase
            .from('checklist_itens')
            .insert(itensParaInserir);
            
          if (itemError) throw itemError;
        }
      }

      // Sucesso!
      router.push('/consultoria/modelos');
      
    } catch (error: any) {
      alert('Erro ao salvar: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      {/* Top Bar */}
      <Box sx={{ mb: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Button startIcon={<ArrowLeft />} onClick={() => router.back()}>Voltar</Button>
        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>Novo Modelo de Checklist</Typography>
        <Button 
          variant="contained" 
          startIcon={<Save />} 
          onClick={salvarModelo}
          disabled={loading}
        >
          {loading ? 'Salvando...' : 'Salvar Modelo'}
        </Button>
      </Box>

      <Grid container spacing={3}>
        {/* Lado Esquerdo: Configurações Gerais */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 3, position: 'sticky', top: 20 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>Configurações</Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField 
                label="Nome do Checklist" 
                fullWidth 
                value={nome}
                onChange={e => setNome(e.target.value)}
                placeholder="Ex: Auditoria Diária RDC 216"
              />
              <TextField 
                label="Descrição" 
                fullWidth 
                multiline 
                rows={3}
                value={descricao}
                onChange={e => setDescricao(e.target.value)}
              />
              <TextField 
                select 
                label="Frequência Sugerida" 
                fullWidth
                value={frequencia}
                onChange={e => setFrequencia(e.target.value)}
              >
                <MenuItem value="DIARIO">Diário</MenuItem>
                <MenuItem value="SEMANAL">Semanal</MenuItem>
                <MenuItem value="MENSAL">Mensal</MenuItem>
              </TextField>
            </Box>
          </Paper>
        </Grid>

        {/* Lado Direito: O Construtor Visual */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            
            {secoes.map((secao, sIdx) => (
              <Paper key={sIdx} sx={{ p: 3, borderLeft: '4px solid #1976d2' }}>
                {/* Cabeçalho da Seção */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                  <GripVertical className="text-gray-400 cursor-move" />
                  <TextField 
                    value={secao.titulo}
                    onChange={e => updateSecaoTitulo(sIdx, e.target.value)}
                    variant="standard"
                    placeholder="Nome da Seção (ex: Higiene Pessoal)"
                    fullWidth
                    sx={{ input: { fontSize: '1.1rem', fontWeight: 600 } }}
                  />
                  <IconButton color="error" onClick={() => removeSecao(sIdx)}>
                    <Trash2 size={18} />
                  </IconButton>
                </Box>

                {/* Lista de Itens */}
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {secao.itens.map((item, iIdx) => (
                    <Box key={iIdx} sx={{ display: 'flex', gap: 2, alignItems: 'start', p: 2, bgcolor: '#f8f9fa', borderRadius: 1 }}>
                      <Typography variant="caption" sx={{ mt: 2, color: 'text.secondary', fontWeight: 'bold' }}>
                        {iIdx + 1}.
                      </Typography>
                      
                      <Box sx={{ flexGrow: 1 }}>
                        <TextField 
                          fullWidth 
                          size="small" 
                          placeholder="Digite a pergunta..." 
                          value={item.texto_pergunta}
                          onChange={e => updateItem(sIdx, iIdx, 'texto_pergunta', e.target.value)}
                          sx={{ mb: 1, bgcolor: 'white' }}
                        />
                        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                          <TextField 
                            select 
                            size="small" 
                            value={item.tipo_resposta}
                            onChange={e => updateItem(sIdx, iIdx, 'tipo_resposta', e.target.value)}
                            sx={{ minWidth: 150, bgcolor: 'white' }}
                          >
                            <MenuItem value="CONFORME_NAOCONFORME">Conforme / Não C.</MenuItem>
                            <MenuItem value="TEXTO">Texto Livre</MenuItem>
                            <MenuItem value="NUMERO">Número</MenuItem>
                            <MenuItem value="TEMPERATURA">Temperatura (°C)</MenuItem>
                            <MenuItem value="FOTO">Apenas Foto</MenuItem>
                          </TextField>

                          <FormControlLabel 
                            control={
                              <Switch 
                                size="small" 
                                checked={item.requer_foto} 
                                onChange={e => updateItem(sIdx, iIdx, 'requer_foto', e.target.checked)}
                              />
                            } 
                            label={<Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}><ImageIcon size={14}/> <Typography variant="caption">Foto Obrig.</Typography></Box>} 
                          />
                        </Box>
                      </Box>

                      <IconButton size="small" color="default" onClick={() => removeItem(sIdx, iIdx)}>
                        <Trash2 size={16} />
                      </IconButton>
                    </Box>
                  ))}
                </Box>

                <Button 
                  startIcon={<Plus size={16} />} 
                  sx={{ mt: 2 }} 
                  onClick={() => addItem(sIdx)}
                >
                  Adicionar Pergunta
                </Button>
              </Paper>
            ))}

            <Button 
              variant="outlined" 
              startIcon={<Plus size={20} />} 
              fullWidth 
              size="large"
              sx={{ borderStyle: 'dashed', borderWidth: 2 }}
              onClick={addSecao}
            >
              Adicionar Nova Seção
            </Button>

          </Box>
        </Grid>
      </Grid>
    </Box>
  );
}