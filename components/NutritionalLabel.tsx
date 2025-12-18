// components/NutritionalLabel.tsx
'use client';

import React from 'react';
import { Box, Typography, Stack, Alert } from '@mui/material';
import { ResultadoCalculo, LupasFrontais, DeclaracoesObrigatorias, InfoPorcao } from '@/lib/types';

// =====================================================================
// PARTE 1: GEOMETRIA DA LUPA (IN 75 - ANEXO XVIII)
// =====================================================================

const ptToPx = (pt: number) => pt * (96 / 72);
const mmToPx = (mm: number) => mm * (96 / 25.4);

function getMalhaStyles(areaCm2: number | null | undefined) {
  const area = areaCm2 || 300;
  let Y_mm: number; 
  let border_mm: number;
  let margin_mm: number;

  if (area > 500) { Y_mm = 4.25; border_mm = 1.02; margin_mm = 2.10; }
  else if (area > 350) { Y_mm = 3.47; border_mm = 1.02; margin_mm = 1.71; }
  else if (area > 150) { Y_mm = 2.34; border_mm = 1.02; margin_mm = 1.15; }
  else if (area > 100) { Y_mm = 1.65; border_mm = 1.02; margin_mm = 0.81; }
  else { Y_mm = 1.50; border_mm = 1.02; margin_mm = 0.81; }

  const Y = mmToPx(Y_mm);
  const Z = Y * 0.28; 
  const blockBorderWidth = mmToPx(0.34); 

  return {
    Y, Z,
    blockHeight: 3 * Y,
    blockWidth: 8 * Y,
    fontFamily: 'Arial, Helvetica, sans-serif',
    fontSizeAltoEm: Y,
    fontSizeNutriente: Y * 0.85,
    borderWidth: blockBorderWidth,
    borderRadius: 0.5 * Y,
    gap: 1 * Z,
    paddingX: 2 * Z,
    lupaDiameter: 1.7 * Y,
    lupaThickness: 1.4 * Z,
    handleLength: 1.3 * Y,
    handleThickness: 2.6 * Z,
    handleAngle: 30,
    safeZone: mmToPx(margin_mm)
  };
}

const LupaSVG = ({ s }: { s: ReturnType<typeof getMalhaStyles> }) => {
  const radius = s.lupaDiameter / 2;
  const offset = s.lupaThickness / 2; 
  const size = s.lupaDiameter + s.lupaThickness + (s.handleLength * 0.8);
  return (
    <svg width={size} height={size} style={{ display: 'block', overflow: 'visible' }}>
      <g transform={`translate(${offset}, ${offset})`}>
        <circle cx={radius} cy={radius} r={radius} fill="none" stroke="black" strokeWidth={s.lupaThickness} />
        <rect
          x={radius - (s.handleThickness / 2)}
          y={s.lupaDiameter}
          width={s.handleThickness}
          height={s.handleLength}
          fill="black"
          rx={s.handleThickness / 2}
          transform={`rotate(${-s.handleAngle - 90}, ${radius}, ${radius}) translate(${s.lupaThickness}, 0)`} 
        />
      </g>
    </svg>
  );
};

const BlocoAltoEm = ({ s, style }: { s: ReturnType<typeof getMalhaStyles>, style?: React.CSSProperties }) => (
  <Box sx={{
    display: 'flex', alignItems: 'center', justifyContent: 'flex-start',
    position: 'relative', height: s.blockHeight, width: s.blockWidth,
    bgcolor: 'white', color: 'black', border: `${s.borderWidth}px solid black`,
    boxSizing: 'border-box', pl: `calc(${s.lupaDiameter}px + ${s.paddingX}px)`, 
    overflow: 'visible', ...style
  }}>
    <Box sx={{ position: 'absolute', left: s.paddingX, top: '50%', transform: 'translateY(-50%)', zIndex: 1 }}>
      <LupaSVG s={s} />
    </Box>
    <Typography sx={{ fontFamily: s.fontFamily, fontWeight: 'bold', fontSize: s.fontSizeAltoEm, lineHeight: 1, whiteSpace: 'nowrap' }}>
      ALTO EM
    </Typography>
  </Box>
);

const BlocoNutriente = ({ label, s, style }: { label: string, s: ReturnType<typeof getMalhaStyles>, style?: React.CSSProperties }) => (
  <Box sx={{
    display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
    height: s.blockHeight, width: s.blockWidth, bgcolor: 'black', color: 'white',
    border: `${s.borderWidth}px solid black`, boxSizing: 'border-box', ...style
  }}>
    <Typography sx={{ fontFamily: s.fontFamily, fontWeight: 'bold', fontSize: s.fontSizeNutriente, lineHeight: 1.1, whiteSpace: 'pre-line' }}>
      {label}
    </Typography>
  </Box>
);

export function LupaFrontalANVISA({ lupas, areaPainelCm2, layout = 'VERTICAL' }: { lupas: LupasFrontais, areaPainelCm2: number | null | undefined, layout?: 'VERTICAL' | 'HORIZONTAL' | 'COMPACTO' }) {
  const s = getMalhaStyles(areaPainelCm2);
  const alertasAtivos = [
    { id: 'acucar', show: lupas.alto_em_acucar_adicionado, label: 'AÇÚCAR\nADICIONADO' },
    { id: 'gordura', show: lupas.alto_em_gordura_saturada, label: 'GORDURA\nSATURADA' },
    { id: 'sodio', show: lupas.alto_em_sodio, label: 'SÓDIO' },
  ].filter(a => a.show);

  if (alertasAtivos.length === 0) return null;

  if (layout === 'VERTICAL' || layout === 'COMPACTO') {
    return (
      <Box sx={{ width: s.blockWidth, display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ '& > div': { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottom: 0 } }}>
          <BlocoAltoEm s={s} />
        </Box>
        {alertasAtivos.map((alerta, idx) => (
          <Box key={alerta.id} sx={{ '& > div': { borderTop: '1px solid white' } }}>
            <BlocoNutriente label={alerta.label} s={s} style={{ borderBottomLeftRadius: idx === alertasAtivos.length - 1 ? s.borderRadius : 0, borderBottomRightRadius: idx === alertasAtivos.length - 1 ? s.borderRadius : 0, borderBottom: idx === alertasAtivos.length - 1 ? undefined : 0 }} />
          </Box>
        ))}
      </Box>
    );
  }
  if (layout === 'HORIZONTAL') {
    return (
      <Stack direction="row" spacing={s.gap / 2}>
        <BlocoAltoEm s={s} style={{ borderRadius: s.borderRadius }} />
        {alertasAtivos.map(alerta => (
          <BlocoNutriente key={alerta.id} label={alerta.label} s={s} style={{ borderRadius: s.borderRadius }} />
        ))}
      </Stack>
    );
  }
  return null;
}

// =====================================================================
// PARTE 2: TABELAS NUTRICIONAIS (MODELOS RÍGIDOS HTML/CSS)
// =====================================================================

const font = "Arial, Helvetica, sans-serif";
// Unidades baseadas em Pontos (pt) para impressão
const borderThick = '2pt solid black'; 
const borderThin = '1pt solid black'; 

// Helpers
function formatarMedidaCaseira(info: InfoPorcao): string {
    if (!info.medida_caseira_nome) return `${info.porcao_g_ml}g`;
    return `${info.porcao_g_ml}g (${info.medida_caseira_quantidade || 1} ${info.medida_caseira_nome})`;
}

const getAllNutrientes = (tabela: ResultadoCalculo) => {
  const { porPorcao, percentualVD } = tabela;
  const n = [
      { key: 'energia_kcal', label: 'Valor energético (kcal)', unidade: '', recuo: 0 },
      { key: 'carboidrato_g', label: 'Carboidratos', unidade: 'g', recuo: 0 },
      { key: 'acucar_total_g', label: 'Açúcares totais', unidade: 'g', recuo: 1 },
      { key: 'acucar_adicionado_g', label: 'Açúcares adicionados', unidade: 'g', recuo: 2 },
      { key: 'proteina_g', label: 'Proteínas', unidade: 'g', recuo: 0 },
      { key: 'lipideos_g', label: 'Gorduras totais', unidade: 'g', recuo: 0 },
      { key: 'gordura_saturada_g', label: 'Gorduras saturadas', unidade: 'g', recuo: 1 },
      { key: 'gordura_trans_g', label: 'Gorduras trans', unidade: 'g', recuo: 1 },
      { key: 'fibra_alimentar_g', label: 'Fibra alimentar', unidade: 'g', recuo: 0 },
      { key: 'sodio_mg', label: 'Sódio', unidade: 'mg', recuo: 0 },
  ];
  // Para produção real, deve-se incluir a lógica de nutrientes condicionais aqui
  return n;
};

// --- COMPONENTES DE TABELA (HTML PURO PARA RIGIDEZ) ---

// 1. VERTICAL PADRÃO (Anexo IX - Modelo 1)
export const TabelaVertical = React.forwardRef<HTMLDivElement, { tabela: ResultadoCalculo }>(({ tabela }, ref) => {
  const nutrientes = getAllNutrientes(tabela);
  const medida = formatarMedidaCaseira(tabela.infoPorcao);

  return (
    <div ref={ref} style={{ border: borderThick, background: 'white', width: 'fit-content', padding: '4px', fontFamily: font, color: 'black' }}>
      <div style={{ fontSize: '10pt', fontWeight: 'bold', borderBottom: 'none' }}>INFORMAÇÃO NUTRICIONAL</div>
      <div style={{ fontSize: '10pt', marginBottom: '4px' }}>
        Porções por embalagem: {tabela.infoPorcao.total_porcoes_embalagem} <br />
        Porção: {medida}
      </div>
      
      <table style={{ width: '100%', borderCollapse: 'collapse', borderTop: borderThick }}>
        <thead>
          <tr style={{ borderBottom: borderThick }}>
            <th style={{ textAlign: 'left', width: '150px', fontSize: '10pt', padding: '2px', borderRight: borderThin }}> </th>
            <th style={{ width: '50px', fontSize: '10pt', borderRight: borderThin, padding: '2px' }}>100 g</th>
            <th style={{ width: '50px', fontSize: '10pt', borderRight: borderThin, padding: '2px' }}>{tabela.infoPorcao.porcao_g_ml} g</th>
            <th style={{ width: '40px', fontSize: '10pt', padding: '2px' }}>%VD*</th>
          </tr>
        </thead>
        <tbody>
          {nutrientes.map((n, i) => (
            <tr key={n.key} style={{ borderBottom: borderThin }}>
              <td style={{ fontSize: '10pt', padding: '2px', paddingLeft: `${4 + n.recuo * 8}px`, borderRight: borderThin, whiteSpace: 'nowrap' }}>
                {n.label} {n.unidade ? `(${n.unidade})` : ''}
              </td>
              <td style={{ fontSize: '10pt', textAlign: 'center', borderRight: borderThin, padding: '2px' }}>{tabela.por100g[n.key] ?? '0'}</td>
              <td style={{ fontSize: '10pt', textAlign: 'center', borderRight: borderThin, padding: '2px' }}>{tabela.porPorcao[n.key] ?? '0'}</td>
              <td style={{ fontSize: '10pt', textAlign: 'center', padding: '2px' }}>{tabela.percentualVD[n.key] ? `${tabela.percentualVD[n.key]}%` : '0%'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ fontSize: '8pt', marginTop: '2px' }}>*Percentual de valores diários fornecidos pela porção.</div>
    </div>
  );
});
TabelaVertical.displayName = 'TabelaVertical';

// 2. VERTICAL QUEBRADA (Anexo IX - Modelo 3)
export const TabelaVerticalQuebrada = React.forwardRef<HTMLDivElement, { tabela: ResultadoCalculo }>(({ tabela }, ref) => {
  const nutrientes = getAllNutrientes(tabela);
  const splitIndex = Math.ceil(nutrientes.length / 2);
  const col1 = nutrientes.slice(0, splitIndex);
  const col2 = nutrientes.slice(splitIndex);
  const medida = formatarMedidaCaseira(tabela.infoPorcao);

  return (
    <div ref={ref} style={{ border: borderThick, background: 'white', width: '100%', padding: '4px', fontFamily: font, color: 'black' }}>
      <div style={{ fontSize: '10pt', fontWeight: 'bold' }}>INFORMAÇÃO NUTRICIONAL</div>
      <div style={{ fontSize: '10pt', marginBottom: '4px' }}>
        Porções por embalagem: {tabela.infoPorcao.total_porcoes_embalagem} • Porção: {medida}
      </div>
      
      {/* Tabela Única com 7 colunas para garantir alinhamento (Col 1 | Val | % | VAZIO | Col 2 | Val | %) */}
      <table style={{ width: '100%', borderCollapse: 'collapse', borderTop: borderThick }}>
        <thead>
          <tr style={{ borderBottom: borderThick }}>
            <th style={{ width: '30%', textAlign: 'left', fontSize: '9pt', borderRight: borderThin, padding: '2px' }}> </th>
            <th style={{ width: '10%', fontSize: '9pt', borderRight: borderThin, padding: '2px' }}>100g</th>
            <th style={{ width: '5%', fontSize: '9pt', borderRight: borderThick, padding: '2px' }}>%VD*</th>
            
            <th style={{ width: '30%', textAlign: 'left', fontSize: '9pt', borderRight: borderThin, padding: '2px' }}> </th>
            <th style={{ width: '10%', fontSize: '9pt', borderRight: borderThin, padding: '2px' }}>100g</th>
            <th style={{ width: '5%', fontSize: '9pt', padding: '2px' }}>%VD*</th>
          </tr>
        </thead>
        <tbody>
          {col1.map((n1, i) => {
            const n2 = col2[i];
            return (
              <tr key={n1.key} style={{ borderBottom: borderThin }}>
                {/* Coluna Esquerda */}
                <td style={{ fontSize: '9pt', paddingLeft: `${4 + n1.recuo * 6}px`, borderRight: borderThin, whiteSpace: 'nowrap' }}>{n1.label} {n1.unidade}</td>
                <td style={{ fontSize: '9pt', textAlign: 'center', borderRight: borderThin }}>{tabela.por100g[n1.key] ?? '0'}</td>
                <td style={{ fontSize: '9pt', textAlign: 'center', borderRight: borderThick }}>{tabela.percentualVD[n1.key] ? `${tabela.percentualVD[n1.key]}%` : '0%'}</td>
                
                {/* Coluna Direita */}
                <td style={{ fontSize: '9pt', paddingLeft: n2 ? `${4 + n2.recuo * 6}px` : '0', borderRight: borderThin, whiteSpace: 'nowrap' }}>{n2 ? `${n2.label} ${n2.unidade}` : ''}</td>
                <td style={{ fontSize: '9pt', textAlign: 'center', borderRight: borderThin }}>{n2 ? (tabela.por100g[n2.key] ?? '0') : ''}</td>
                <td style={{ fontSize: '9pt', textAlign: 'center' }}>{n2 ? (tabela.percentualVD[n2.key] ? `${tabela.percentualVD[n2.key]}%` : '0%') : ''}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div style={{ fontSize: '8pt', marginTop: '2px' }}>*Percentual de valores diários fornecidos pela porção.</div>
    </div>
  );
});
TabelaVerticalQuebrada.displayName = 'TabelaVerticalQuebrada';

// 3. HORIZONTAL (Anexo IX - Modelo 2)
export const TabelaHorizontal = React.forwardRef<HTMLDivElement, { tabela: ResultadoCalculo }>(({ tabela }, ref) => {
  const nutrientes = getAllNutrientes(tabela);
  const medida = formatarMedidaCaseira(tabela.infoPorcao);

  return (
    <div ref={ref} style={{ border: borderThick, background: 'white', width: '100%', display: 'flex', fontFamily: font, color: 'black' }}>
      {/* Bloco Esquerdo: Títulos */}
      <div style={{ width: '30%', padding: '6px', borderRight: borderThick, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
         <div style={{ fontSize: '10pt', fontWeight: 'bold', marginBottom: '4px' }}>INFORMAÇÃO NUTRICIONAL</div>
         <div style={{ fontSize: '10pt' }}>Porções por embalagem: {tabela.infoPorcao.total_porcoes_embalagem}</div>
         <div style={{ fontSize: '10pt' }}>Porção: {medida}</div>
      </div>
      {/* Bloco Direito: Dados */}
      <div style={{ width: '70%', padding: '4px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: borderThick }}>
              <th style={{ textAlign: 'left', fontSize: '10pt', borderRight: borderThin, padding: '2px' }}> </th>
              <th style={{ fontSize: '10pt', borderRight: borderThin, padding: '2px' }}>100 g</th>
              <th style={{ fontSize: '10pt', borderRight: borderThin, padding: '2px' }}>{tabela.infoPorcao.porcao_g_ml} g</th>
              <th style={{ fontSize: '10pt', padding: '2px' }}>%VD*</th>
            </tr>
          </thead>
          <tbody>
            {nutrientes.map((n) => (
              <tr key={n.key} style={{ borderBottom: borderThin }}>
                <td style={{ fontSize: '10pt', paddingLeft: `${4 + n.recuo * 8}px`, borderRight: borderThin, whiteSpace: 'nowrap' }}>{n.label} {n.unidade}</td>
                <td style={{ fontSize: '10pt', textAlign: 'center', borderRight: borderThin }}>{tabela.por100g[n.key] ?? '0'}</td>
                <td style={{ fontSize: '10pt', textAlign: 'center', borderRight: borderThin }}>{tabela.porPorcao[n.key] ?? '0'}</td>
                <td style={{ fontSize: '10pt', textAlign: 'center' }}>{tabela.percentualVD[n.key] ? `${tabela.percentualVD[n.key]}%` : '0%'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ fontSize: '8pt', marginTop: '2px' }}>*Percentual de valores diários fornecidos pela porção.</div>
      </div>
    </div>
  );
});
TabelaHorizontal.displayName = 'TabelaHorizontal';

// 4. HORIZONTAL QUEBRADA (Anexo IX - Modelo 4)
export const TabelaHorizontalQuebrada = React.forwardRef<HTMLDivElement, { tabela: ResultadoCalculo }>(({ tabela }, ref) => {
  const nutrientes = getAllNutrientes(tabela);
  const half = Math.ceil(nutrientes.length / 2);
  const col1 = nutrientes.slice(0, half);
  const col2 = nutrientes.slice(half);
  const medida = formatarMedidaCaseira(tabela.infoPorcao);

  return (
    <div ref={ref} style={{ border: borderThick, background: 'white', width: '100%', display: 'flex', fontFamily: font, color: 'black' }}>
       {/* Bloco Esquerdo */}
       <div style={{ width: '20%', padding: '6px', borderRight: borderThick, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
         <div style={{ fontSize: '9pt', fontWeight: 'bold' }}>INFORMAÇÃO NUTRICIONAL</div>
         <div style={{ fontSize: '9pt' }}>Porções: {tabela.infoPorcao.total_porcoes_embalagem}</div>
         <div style={{ fontSize: '9pt' }}>Porção: {medida}</div>
      </div>
      {/* Bloco Direito (Tabela Dupla) */}
      <div style={{ width: '80%', padding: '4px' }}>
         <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: borderThick }}>
                 <th style={{ textAlign: 'left', fontSize: '9pt', borderRight: borderThin }}> </th>
                 <th style={{ fontSize: '9pt', borderRight: borderThin }}>100g</th>
                 <th style={{ fontSize: '9pt', borderRight: borderThick }}>%VD*</th>
                 <th style={{ textAlign: 'left', fontSize: '9pt', borderRight: borderThin, paddingLeft: '4px' }}> </th>
                 <th style={{ fontSize: '9pt', borderRight: borderThin }}>100g</th>
                 <th style={{ fontSize: '9pt' }}>%VD*</th>
              </tr>
            </thead>
            <tbody>
              {col1.map((n1, i) => {
                const n2 = col2[i];
                return (
                  <tr key={n1.key} style={{ borderBottom: borderThin }}>
                    <td style={{ fontSize: '9pt', paddingLeft: `${4 + n1.recuo * 6}px`, borderRight: borderThin, whiteSpace: 'nowrap' }}>{n1.label} {n1.unidade}</td>
                    <td style={{ fontSize: '9pt', textAlign: 'center', borderRight: borderThin }}>{tabela.por100g[n1.key] ?? '0'}</td>
                    <td style={{ fontSize: '9pt', textAlign: 'center', borderRight: borderThick }}>{tabela.percentualVD[n1.key] ? `${tabela.percentualVD[n1.key]}%` : '0%'}</td>
                    
                    <td style={{ fontSize: '9pt', paddingLeft: n2 ? `${4 + n2.recuo * 6}px` : '0', borderRight: borderThin, whiteSpace: 'nowrap' }}>{n2 ? `${n2.label} ${n2.unidade}` : ''}</td>
                    <td style={{ fontSize: '9pt', textAlign: 'center', borderRight: borderThin }}>{n2 ? (tabela.por100g[n2.key] ?? '0') : ''}</td>
                    <td style={{ fontSize: '9pt', textAlign: 'center' }}>{n2 ? (tabela.percentualVD[n2.key] ? `${tabela.percentualVD[n2.key]}%` : '0%') : ''}</td>
                  </tr>
                );
              })}
            </tbody>
         </table>
         <div style={{ fontSize: '8pt', marginTop: '2px' }}>*Percentual de valores diários fornecidos pela porção.</div>
      </div>
    </div>
  );
});
TabelaHorizontalQuebrada.displayName = 'TabelaHorizontalQuebrada';

// 5. LINEAR (Anexo XIII)
export const TabelaLinear = React.forwardRef<HTMLDivElement, { tabela: ResultadoCalculo }>(({ tabela }, ref) => {
    const { infoPorcao, por100g, porPorcao, percentualVD } = tabela;
    const nutrientes = getAllNutrientes(tabela);
    const medida = formatarMedidaCaseira(tabela.infoPorcao);
    
    const itensTexto = nutrientes.map(n => {
      const v100 = por100g[n.key] ?? '0';
      const vPorc = porPorcao[n.key] ?? '0';
      const vd = percentualVD[n.key] ? `${percentualVD[n.key]}%` : '0%';
      const label = n.key === 'energia_kcal' ? 'Valor energético' : n.label;
      const un = n.unidade;
      return `${label} ${v100}${un} (${vPorc}${un}, ${vd})`;
    });

    return (
      <div ref={ref} style={{ padding: '6px', border: borderThick, fontFamily: font, background: 'white', color: 'black' }}>
        <div style={{ fontSize: '9pt', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px' }}>INFORMAÇÃO NUTRICIONAL:</div>
        <div style={{ fontSize: '9pt', lineHeight: 1.4, textAlign: 'justify' }}>
           Porções por embalagem: {infoPorcao.total_porcoes_embalagem}. Porção: {medida}.
           {' '}
           Por 100 g ({infoPorcao.porcao_g_ml} g, %VD*): {itensTexto.join('; ')}.
           {' '}
           *Percentual de valores diários fornecidos pela porção.
        </div>
      </div>
    );
});
TabelaLinear.displayName = 'TabelaLinear';

export function RenderBlocoDeclaracoes({ declaracoes }: { declaracoes: DeclaracoesObrigatorias }) {
  const { lista_ingredientes, contem_gluten, contem_lactose, alergenicos } = declaracoes;
  
  let ingredientesTexto = lista_ingredientes || '...';
  ingredientesTexto = ingredientesTexto.replace(/^ingredientes:?\s*/i, '').toLowerCase();
  if (ingredientesTexto.length > 0) ingredientesTexto = ingredientesTexto.charAt(0).toUpperCase() + ingredientesTexto.slice(1);

  let alergenicosTexto = alergenicos || '';
  if (alergenicosTexto && /[^.]\s+PODE CONTER/.test(alergenicosTexto)) {
     alergenicosTexto = alergenicosTexto.replace(/([^.])\s+PODE CONTER/, "$1. PODE CONTER");
  }

  return (
    <div style={{ marginTop: '10px', padding: '8px', border: '1px dashed #999', fontFamily: font }}>
      <div style={{ fontSize: '10pt', marginBottom: '6px', color: '#000', lineHeight: 1.4 }}>
        <strong>Ingredientes:</strong> {ingredientesTexto}
      </div>
      {alergenicosTexto && <div style={{ fontSize: '10pt', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '6px' }}>{alergenicosTexto}</div>}
      <div style={{ fontSize: '10pt', fontWeight: 'bold', textTransform: 'uppercase' }}>
        {contem_gluten ? "CONTÉM GLÚTEN." : "NÃO CONTÉM GLÚTEN."} {contem_lactose ? "CONTÉM LACTOSE." : ""}
      </div>
    </div>
  );
}