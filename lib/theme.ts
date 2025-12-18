'use client';
import { createTheme } from '@mui/material/styles';
import { Roboto } from 'next/font/google';

const roboto = Roboto({
  weight: ['300', '400', '500', '700'],
  subsets: ['latin'],
  display: 'swap',
});

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#0D6EFD', // Azul tecnológico
      light: '#4B9AFE',
      dark: '#0A58C9',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#E3F2FD', // Azul claro (fundo de destaque)
      dark: '#BBDEFB',
      contrastText: '#0A58C9',
    },
    background: {
      default: '#F8F9FA', // Fundo geral
      paper: '#FFFFFF',    // Fundo dos cartões
    },
    text: {
      primary: '#212529',
      secondary: '#6C757D',
    },
    divider: '#DEE2E6',
  },
  typography: {
    fontFamily: roboto.style.fontFamily,
    button: {
      textTransform: 'none', // Botões minimalistas
      fontWeight: 500,
    },
  },
  shape: {
    borderRadius: 8, // Arredondamento sutil e moderno
  },
  components: {
    MuiPaper: {
      defaultProps: {
        elevation: 0, // Minimalista
      },
      styleOverrides: {
        root: {
          // Sombra muito sutil e borda leve
          boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.04)',
          border: '1px solid #E9ECEF',
        },
      },
    },
    MuiAppBar: {
      defaultProps: {
        elevation: 0, // Remove a sombra padrão
      },
      styleOverrides: {
        root: {
          backgroundColor: '#FFFFFF',
          color: '#212529',
          boxShadow: '0px 2px 4px -1px rgba(0,0,0,0.06)', // Sombra sutil customizada
          borderBottom: '1px solid #DEE2E6',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          boxShadow: 'none',
          '&:hover': {
            boxShadow: '0px 2px 8px rgba(13, 110, 253, 0.2)', // Sombra azul sutil no hover
          },
        },
      },
    },
  },
});

export default theme;