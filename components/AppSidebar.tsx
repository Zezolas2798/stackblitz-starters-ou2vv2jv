'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Box,
  Divider,
  Toolbar
} from '@mui/material';
import {
  ChefHat,
  ClipboardCheck,
  Package,
  LayoutDashboard,
  FileText,
  Settings,
  Users,
  Scale
} from 'lucide-react';

const DRAWER_WIDTH = 260;

export default function AppSidebar() {
  const pathname = usePathname();

  const navGroups = [
    {
      title: 'GESTÃO & BI',
      items: [
        { name: 'Dashboard', href: '/', icon: LayoutDashboard },
        { name: 'Relatórios', href: '/relatorios', icon: FileText },
      ]
    },
    {
      title: 'NUTRIÇÃO',
      items: [
        { name: 'Minhas Receitas', href: '/receitas', icon: ChefHat },
        { name: 'Ingredientes', href: '/ingredientes', icon: Scale },
      ]
    },
    {
      title: 'SEGURANÇA (RDC)',
      items: [
        { name: 'Modelos Checklist', href: '/consultoria/modelos', icon: ClipboardCheck },
        { name: 'Auditorias', href: '/operacao/auditorias', icon: ClipboardCheck },
      ]
    },
    {
      title: 'LOGÍSTICA',
      items: [
        { name: 'Estoque', href: '/estoque', icon: Package },
      ]
    },
    {
      title: 'CONFIGURAÇÕES',
      items: [
        { name: 'Clientes', href: '/clientes', icon: Users },
        { name: 'Ajustes', href: '/config', icon: Settings },
      ]
    }
  ];

  const isActive = (path: string) => {
    if (path === '/' && pathname === '/') return true;
    if (path !== '/' && pathname?.startsWith(path)) return true;
    return false;
  };

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: DRAWER_WIDTH,
        flexShrink: 0,
        [`& .MuiDrawer-paper`]: { width: DRAWER_WIDTH, boxSizing: 'border-box' },
      }}
    >
      <Toolbar>
        <Typography variant="h6" noWrap component="div" sx={{ color: 'primary.main', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 1 }}>
          <ChefHat size={24} />
          NutriDev
        </Typography>
      </Toolbar>
      <Divider />
      
      <Box sx={{ overflow: 'auto', mt: 2 }}>
        {navGroups.map((group, idx) => (
          <Box key={idx} sx={{ mb: 2 }}>
            <Typography variant="caption" sx={{ px: 3, color: 'text.secondary', fontWeight: 'bold' }}>
              {group.title}
            </Typography>
            <List>
              {group.items.map((item) => {
                const active = isActive(item.href);
                return (
                  <ListItem key={item.href} disablePadding>
                    <Link href={item.href} passHref style={{ textDecoration: 'none', color: 'inherit', width: '100%' }}>
                      <ListItemButton selected={active} sx={{ 
                        mx: 1, 
                        borderRadius: 1,
                        '&.Mui-selected': { bgcolor: 'primary.light', color: 'primary.contrastText', '&:hover': { bgcolor: 'primary.main' } } 
                      }}>
                        <ListItemIcon sx={{ minWidth: 40, color: active ? 'inherit' : 'text.secondary' }}>
                          <item.icon size={20} />
                        </ListItemIcon>
                        <ListItemText primary={item.name} primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: active ? 600 : 400 }} />
                      </ListItemButton>
                    </Link>
                  </ListItem>
                );
              })}
            </List>
          </Box>
        ))}
      </Box>
    </Drawer>
  );
}