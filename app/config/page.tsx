// app/config/page.tsx
'use client';

import Link from 'next/link';
import { 
  Box, Typography, Paper, Button, Divider
} from '@mui/material';
import Grid from '@mui/material/Grid'; // MUI v7
import { 
  MapPin, Tag, Settings, ChevronRight, Users, Store
} from 'lucide-react';

export default function ConfigPage() {
  return (
    <Box>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'text.primary' }}>
          Configurações do Sistema
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Gerencie parâmetros, cadastros auxiliares e preferências.
        </Typography>
      </Box>

      <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, color: 'primary.main' }}>
        Logística e Estoque
      </Typography>
      
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {/* Card: Configuração de Estoque */}
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <Link href="/config/estoque" passHref style={{ textDecoration: 'none' }}>
            <Paper 
              sx={{ 
                p: 3, 
                borderRadius: 2, 
                border: '1px solid #e0e0e0',
                transition: 'all 0.2s',
                '&:hover': { 
                  transform: 'translateY(-4px)', 
                  boxShadow: 4,
                  borderColor: 'primary.main'
                },
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                cursor: 'pointer'
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'blue.50', color: 'blue.600' }}>
                  <MapPin size={24} />
                </Box>
                <ChevronRight size={20} className="text-gray-400" />
              </Box>
              
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 1, color: 'text.primary' }}>
                Locais e Categorias
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Defina onde seus produtos são armazenados (Câmaras, Despensas) e as categorias de produtos.
              </Typography>
            </Paper>
          </Link>
        </Grid>
      </Grid>

      <Divider sx={{ my: 4 }} />

      <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, color: 'primary.main' }}>
        Administrativo (Em Breve)
      </Typography>

      <Grid container spacing={3}>
        {/* Placeholder: Unidades */}
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <Paper sx={{ p: 3, borderRadius: 2, bgcolor: 'grey.50', opacity: 0.7 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <Store size={24} className="text-gray-500" />
              <Typography variant="h6" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                Unidades / Filiais
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">
              Gerencie os endereços e dados fiscais de cada unidade do cliente.
            </Typography>
          </Paper>
        </Grid>

        {/* Placeholder: Usuários */}
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <Paper sx={{ p: 3, borderRadius: 2, bgcolor: 'grey.50', opacity: 0.7 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <Users size={24} className="text-gray-500" />
              <Typography variant="h6" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                Equipe e Acessos
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">
              Controle quem tem acesso ao sistema e quais permissões (Nutricionista, Estoquista).
            </Typography>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}