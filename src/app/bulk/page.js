'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import {
  Box,
  Typography,
  AppBar,
  Toolbar,
  IconButton,
  Container,
  Button
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  CloudUpload as UploadIcon
} from '@mui/icons-material';
import BulkOperations from '../../components/BulkOperations';

// Tema personalizado
const theme = createTheme({
  typography: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
  },
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
    background: {
      default: '#f5f5f5',
    },
  },
});

export default function BulkPage() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Verificar autenticación al cargar
  useEffect(() => {
    const checkAuth = () => {
      const isAuth = localStorage.getItem('adminAuthenticated');
      const loginTime = localStorage.getItem('loginTime');
      
      if (!isAuth || !loginTime) {
        router.push('/');
        return;
      }
      
      // Verificar si la sesión no ha expirado (24 horas)
      const sessionAge = Date.now() - new Date(loginTime).getTime();
      const maxSessionAge = 24 * 60 * 60 * 1000; // 24 horas
      
      if (sessionAge >= maxSessionAge) {
        localStorage.removeItem('adminAuthenticated');
        localStorage.removeItem('loginTime');
        router.push('/');
        return;
      }
      
      setIsAuthenticated(true);
    };

    checkAuth();
  }, [router]);

  // Manejar completación de operaciones masivas
  const handleBulkOperationComplete = (result) => {
    console.log('Operación masiva completada:', result);
    // Aquí podrías mostrar una notificación o redirigir
  };

  // Volver al dashboard
  const handleBackToDashboard = () => {
    router.push('/dashboard');
  };

  if (!isAuthenticated) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <Typography>Cargando...</Typography>
      </Box>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <Box sx={{ flexGrow: 1, minHeight: '100vh', bgcolor: 'background.default' }}>
        {/* AppBar */}
        <AppBar position="static">
          <Toolbar>
            <IconButton
              edge="start"
              color="inherit"
              onClick={handleBackToDashboard}
              sx={{ mr: 2 }}
            >
              <ArrowBackIcon />
            </IconButton>
            <UploadIcon sx={{ mr: 2 }} />
            <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
              Gestión Masiva de Funcionarios
            </Typography>
          </Toolbar>
        </AppBar>

        <Container maxWidth="lg" sx={{ py: 4 }}>
          <BulkOperations onComplete={handleBulkOperationComplete} />
        </Container>
      </Box>
    </ThemeProvider>
  );
}
