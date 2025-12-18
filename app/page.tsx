'use client';

import Link from 'next/link';
import { 
  Typography, 
  Paper, 
  Box, 
  Button, 
  Avatar,
  Chip 
} from '@mui/material';

// CORREÇÃO: Na v7, importamos do Grid padrão
import Grid from '@mui/material/Grid';

import { 
  ChefHat, 
  ClipboardCheck, 
  Package, 
  TrendingUp, 
  AlertTriangle, 
  Plus 
} from 'lucide-react';

export default function Home() {
  return (
    <Box>
      {/* Cabeçalho do Dashboard */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'text.primary' }}>
            Painel de Controle
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Visão geral da operação e segurança alimentar.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button variant="outlined" color="primary">Exportar Relatório</Button>
          <Link href="/receitas/criar" passHref>
             <Button variant="contained" startIcon={<Plus size={18} />}>Nova Receita</Button>
          </Link>
        </Box>
      </Box>

      {/* Cards de Métricas (KPIs) */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <KPICard title="Receitas Ativas" value="24" icon={ChefHat} trend="+3 essa semana" color="primary.main" />
        <KPICard title="Conformidade" value="87%" icon={ClipboardCheck} trend="-2% vs mês anterior" color="#2e7d32" />
        <KPICard title="Estoque Baixo" value="12" icon={Package} trend="Itens críticos" color="#ed6c02" />
        <KPICard title="Planos de Ação" value="5" icon={AlertTriangle} trend="2 Atrasados" color="#d32f2f" />
      </Grid>

      {/* Seção Inferior */}
      <Grid container spacing={3}>
        {/* Lista Recente */}
        {/* CORREÇÃO: Use 'size' em vez de xs/md soltos */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3, borderRadius: 2 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>Receitas Recentes</Typography>
            {[1, 2, 3].map((i) => (
              <Box key={i} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, p: 1, '&:hover': { bgcolor: 'action.hover', borderRadius: 1 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Avatar variant="rounded" sx={{ bgcolor: 'secondary.main', color: 'primary.main' }}>
                    <ChefHat size={20} />
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle2">Strogonoff de Frango {i}</Typography>
                    <Typography variant="caption" color="text.secondary">Atualizado há 2h</Typography>
                  </Box>
                </Box>
                <Chip label="Aprovado" size="small" color="success" variant="outlined" />
              </Box>
            ))}
            <Button fullWidth sx={{ mt: 1 }}>Ver todas</Button>
          </Paper>
        </Grid>
        
        {/* Agenda */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3, borderRadius: 2 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>Próximas Auditorias</Typography>
             <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
                <Box sx={{ textAlign: 'center', minWidth: 50 }}>
                   <Typography variant="caption" display="block" color="text.secondary">DEZ</Typography>
                   <Typography variant="h6" sx={{ lineHeight: 1 }}>18</Typography>
                </Box>
                <Box>
                   <Typography variant="subtitle2">Checklist Diário RDC 216</Typography>
                   <Typography variant="body2" color="text.secondary">Cozinha Central • Pendente</Typography>
                </Box>
             </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}

// Componente Auxiliar
function KPICard({ title, value, icon: Icon, trend, color }: any) {
  return (
    // CORREÇÃO: Prop 'size' com objeto de breakpoints
    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
      <Paper sx={{ p: 3, borderRadius: 2, height: '100%' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="subtitle2" color="text.secondary">{title}</Typography>
          <Box sx={{ color: color }}><Icon size={24} /></Box>
        </Box>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>{value}</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <TrendingUp size={14} color="gray" />
          <Typography variant="caption" color="text.secondary">{trend}</Typography>
        </Box>
      </Paper>
    </Grid>
  );
}