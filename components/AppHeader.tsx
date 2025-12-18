'use client';

import { AppBar, Toolbar, Box, IconButton, Badge, Typography, Avatar } from '@mui/material';
import { Bell, User } from 'lucide-react';
import ClientSelector from './ClientSelector';

const DRAWER_WIDTH = 260; // Deve casar com a sidebar

export default function AppHeader() {
  return (
    <AppBar 
      position="sticky" 
      color="default" 
      sx={{ 
        width: `calc(100% - ${DRAWER_WIDTH}px)`, // Ocupa apenas o espaço restante
        ml: `${DRAWER_WIDTH}px`,
        bgcolor: 'background.paper',
        boxShadow: 1
      }}
    >
      <Toolbar>
        {/* Lado Esquerdo: Seletor */}
        <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center' }}>
          <ClientSelector />
        </Box>

        {/* Lado Direito: Ações */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <IconButton size="large" color="inherit">
            <Badge badgeContent={4} color="error">
              <Bell size={20} />
            </Badge>
          </IconButton>
          
          <Box sx={{ textAlign: 'right', display: { xs: 'none', md: 'block' } }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>Admin</Typography>
            <Typography variant="caption" color="text.secondary">Nutricionista</Typography>
          </Box>
          
          <Avatar sx={{ bgcolor: 'primary.light' }}>
            <User size={20} />
          </Avatar>
        </Box>
      </Toolbar>
    </AppBar>
  );
}