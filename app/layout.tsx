'use client'; // Necessário pois usamos ThemeProvider no ClientContext

import './globals.css';
import { Inter } from 'next/font/google';
import { ClientProvider } from '@/lib/ClientContext';
import AppSidebar from '@/components/AppSidebar';
import AppHeader from '@/components/AppHeader';
import { Box, CssBaseline, Toolbar } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import theme from '@/lib/theme'; // Importando seu tema original

const inter = Inter({ subsets: ['latin'] });

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className={inter.className}>
        <ThemeProvider theme={theme}>
          <ClientProvider>
            <CssBaseline /> {/* Normaliza estilos do browser */}
            
            <Box sx={{ display: 'flex' }}>
              {/* Menu Lateral Fixo */}
              <AppSidebar />

              {/* Área Principal */}
              <Box component="main" sx={{ flexGrow: 1, height: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
                
                {/* Cabeçalho */}
                <AppHeader />

                {/* Conteúdo da Página (com rolagem) */}
                <Box sx={{ p: 3, flexGrow: 1, overflow: 'auto' }}>
                  {children}
                </Box>
                
              </Box>
            </Box>
          </ClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}