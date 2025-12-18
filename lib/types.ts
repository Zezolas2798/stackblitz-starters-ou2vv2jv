// lib/types.ts

// ========= 1. ENTIDADES GERAIS E NUTRIÇÃO =========

export interface Cliente {
  id: string;
  nome_cliente: string;
}

export interface TipoReceita {
  id: string;
  nome: string;
}

export interface AnvisaAlergenico {
  id: number;
  nome: string;
}

export interface IngredienteAlergenico {
  id?: string;
  ingrediente_id: string;
  alergenico_id: number;
  contem: boolean;
  contem_derivado: boolean;
  anvisa_alergenicos?: { nome: string };
}

export type TipoIngrediente = 'SIMPLES' | 'COMPOSTO' | 'ADITIVO';

export interface AnvisaFuncaoAditivo {
  id: number;
  nome: string;
}

export interface Ingrediente {
  id: string;
  cliente_id: string | null;
  created_at?: string;
  nome: string;
  tipo_ingrediente: TipoIngrediente;
  declaracao_ingredientes_fornecedor: string | null;
  funcao_aditivo: string | null;
  ins_code: string | null;
  peso_unitario_g: number | null;
  fonte: string | null;
  
  // Nutrientes
  contem_gluten: boolean;
  energia_kcal: number | null;
  carboidrato_g: number | null;
  acucar_total_g: number | null;
  acucar_adicionado_g: number | null;
  proteina_g: number | null;
  lipideos_g: number | null;
  gordura_saturada_g: number | null;
  gordura_trans_g: number | null;
  fibra_alimentar_g: number | null;
  sodio_mg: number | null;
  // ... outros micronutrientes opcionais podem ser adicionados aqui conforme necessidade
}

export interface AnvisaCategoria {
  id: number;
  grupo_anvisa: string;
  nome_produto: string;
  porcao_referencia_g_ml: number;
  medida_caseira_sugerida: string;
  tipo_calculo: 'TAL_COMO_EXPOSTO' | 'PRONTO_PARA_CONSUMO';
}

export interface AnvisaGrupoPopulacional {
  id: string;
  nome: string;
  descricao: string | null;
  base_legal: string | null;
}

export interface PreparoProntoConsumo {
  adicionar: {
    ingrediente_id: string;
    quantidade_g: number;
  }[];
}

export interface Receita {
  id: string;
  cliente_id: string;
  anvisa_categoria_id: number | null;
  grupo_populacional_id: string | null;
  tipo_receita_id: string | null;
  nome: string;
  rendimento_total_g: number;
  peso_embalagem_g: number;
  modo_preparo: string | null;
  foto_url: string | null;
  porcao_final_g_ml: number;
  medida_caseira_nome: string | null; 
  medida_caseira_peso_g: number | null; 
  instrucoes_preparo_tabela: PreparoProntoConsumo | null;
  estado_alimento: 'solido' | 'liquido';
  risco_contaminacao_cruzada_ids: number[] | null; 
  area_painel_principal_cm2: number | null; 
  anvisa_categorias?: AnvisaCategoria;
  tipos_receita?: TipoReceita;
}

export interface ComposicaoReceita {
  id: string;
  receita_id: string;
  item_id: string; 
  item_type: 'ingrediente' | 'receita';
  peso_bruto_g: number;
  peso_liquido_g: number;
}

// ========= 2. TIPOS DE CÁLCULO DE ROTULAGEM =========

export interface DeclaracoesObrigatorias {
  lista_ingredientes: string | null; 
  alergenicos: string | null;
  contem_gluten: boolean;
  contem_lactose: boolean;
}

export interface InfoPorcao {
  porcao_g_ml: number; 
  medida_caseira_nome: string | null; 
  medida_caseira_quantidade: number | null; 
  total_porcoes_embalagem: string;
}

export type NutrientesFormatados = Record<string, string | null>;
export type PercentuaisVD = Record<string, string | null>;

export interface LupasFrontais {
  alto_em_acucar_adicionado: boolean;
  alto_em_gordura_saturada: boolean;
  alto_em_sodio: boolean;
}

export interface ResultadoCalculo {
  infoPorcao: InfoPorcao;
  por100g: NutrientesFormatados;
  porPorcao: NutrientesFormatados;
  percentualVD: PercentuaisVD;
  lupas: LupasFrontais;
  nutrientesCondicionais: string[];
  declaracoes: DeclaracoesObrigatorias; 
  alegacoes: string[]; 
}

// ========= 3. MÓDULO DE ESTOQUE (NOVOS) =========

export interface EstoqueLote {
  id: string;
  ingrediente_id: string;
  cliente_id: string;
  
  // Rastreabilidade & Origem
  codigo_lote_fornecedor: string;
  sif_fornecedor?: string | null;
  fornecedor?: string | null;
  marca?: string | null;
  nota_fiscal?: string | null;
  categoria_produto?: string | null;
  data_recebimento?: string | null; // ISO Date
  
  // Datas
  data_fabricacao?: string | null;
  data_validade_original: string;
  data_validade_atual: string;
  
  // Detalhes da Embalagem (Recebimento)
  qtd_embalagens?: number | null;
  peso_unitario_embalagem?: number | null;
  unidade_peso_embalagem?: 'KG' | 'G' | 'L' | 'ML' | 'UN' | null;
  
  // Estoque Real (Total Calculado)
  quantidade_inicial: number;
  quantidade_atual: number;
  unidade_medida: string;
  valor_unitario?: number | null;
  
  // Controle de Qualidade & Logística
  temperatura_recebimento?: number | null;
  estado_produto?: string | null; 
  local_armazenamento?: string | null; // CORRIGIDO PARA SER UNIFORME
  status_lote: 'ATIVO' | 'ABERTO' | 'BLOQUEADO' | 'ESGOTADO' | 'VENCIDO';
  
  qr_code_hash?: string | null;
  created_at?: string;
  
  // Relacionamentos
  ingredientes?: Ingrediente;
}

export interface EstoqueMovimentacao {
  id: string;
  lote_id: string;
  tipo_movimento: 'ENTRADA' | 'ABERTURA' | 'BAIXA_PRODUCAO' | 'PERDA_VALIDADE' | 'AJUSTE_INVENTARIO';
  quantidade_anterior?: number | null;
  quantidade_movimentada: number;
  quantidade_nova?: number | null;
  usuario_id?: string | null;
  data_movimento: string;
  justificativa?: string | null;
}

// ========= 4. MÓDULO DE CHECKLISTS (NOVOS) =========

export interface ChecklistModelo {
  id: string;
  cliente_id?: string | null;
  nome: string;
  descricao?: string | null;
  frequencia_sugerida?: 'DIARIO' | 'SEMANAL' | 'MENSAL' | null;
  ativo: boolean;
  versao: number;
  created_at?: string;
  secoes?: ChecklistSecao[];
}

export interface ChecklistSecao {
  id: string;
  modelo_id: string;
  titulo: string;
  ordem: number;
  checklist_itens?: ChecklistItem[];
}

export interface ChecklistItem {
  id: string;
  secao_id: string;
  texto_pergunta: string;
  tipo_resposta: 'CONFORME_NAOCONFORME' | 'TEXTO' | 'NUMERO' | 'TEMPERATURA' | 'SELECAO_UNICA' | 'FOTO';
  obrigatorio: boolean;
  requer_foto: boolean;
  ajuda_texto?: string | null;
  ordem: number;
}
// Adicione ao final do arquivo lib/types.ts

export interface ClienteLocalEstoque {
  id: string;
  cliente_id: string;
  nome: string;
  descricao?: string;
  ativo: boolean;
}

export interface ClienteCategoriaProduto {
  id: string;
  cliente_id: string;
  nome: string;
  ativo: boolean;
}