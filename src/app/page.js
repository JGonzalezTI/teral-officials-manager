'use client';

import { useState, useEffect } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { 
  Box, 
  Typography, 
  TextField, 
  Button, 
  CircularProgress,
  Alert,
  Snackbar,
  Paper,
  Container
} from '@mui/material';
import LockIcon from '@mui/icons-material/Lock';
import { useRouter } from 'next/navigation';

// Array de contraseñas válidas para administradores
const ADMIN_PASSWORDS = [
  'Lc@2t5', '7Kp#9q', 'E3$m5Z', 'Vx8&7J', 'T4!p9D',
  'Q2w#E4', 'Z7@x9R', 'M3$n8P', 'B5^k2S', 'H7*d3A',
  'J9!f5N', 'G4@v6Y', 'P2#c7U', 'F6$r3W', 'X5%b8K',
  'D3&z9L', 'S8*m4C', '2Tr!p5', 'N7@j3V', 'W4#g6Y'
];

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
  },
});

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [alertType, setAlertType] = useState('error');
  const router = useRouter();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (isLoading) return;

    setIsLoading(true);
    
    // Simular delay para mejor UX
    await new Promise(resolve => setTimeout(resolve, 800));
    
    if (ADMIN_PASSWORDS.includes(password)) {
      setAlertType('success');
      setAlertMessage('Acceso autorizado. Redirigiendo al dashboard...');
      setShowAlert(true);
      
      // Guardar estado de autenticación
      localStorage.setItem('adminAuthenticated', 'true');
      localStorage.setItem('loginTime', new Date().toISOString());
      
      // Redirigir al dashboard después de un breve delay
      setTimeout(() => {
        router.push('/dashboard');
      }, 1500);
    } else {
      setAlertType('error');
      setAlertMessage('Contraseña incorrecta. Intenta nuevamente.');
      setShowAlert(true);
    }
    
    setIsLoading(false);
    setPassword('');
  };

  // Verificar si ya está autenticado
  useEffect(() => {
    const isAuthenticated = localStorage.getItem('adminAuthenticated');
    const loginTime = localStorage.getItem('loginTime');
    
    if (isAuthenticated && loginTime) {
      // Verificar si la sesión no ha expirado (24 horas)
      const sessionAge = Date.now() - new Date(loginTime).getTime();
      const maxSessionAge = 24 * 60 * 60 * 1000; // 24 horas
      
      if (sessionAge < maxSessionAge) {
        router.push('/dashboard');
      } else {
        // Limpiar sesión expirada
        localStorage.removeItem('adminAuthenticated');
        localStorage.removeItem('loginTime');
      }
    }
  }, [router]);

  return (
    <ThemeProvider theme={theme}>
      <Container maxWidth="sm">
        <Box
          sx={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            py: 4
          }}
        >
          {/* Logo */}
          <Box sx={{ mb: 4, textAlign: 'center' }}>
            <img 
              src="/images/stop-yoyo-negro.png" 
              alt="STOP YOYO" 
              style={{ 
                maxWidth: '300px', 
                height: 'auto',
                marginBottom: '1rem'
              }} 
            />
          </Box>

          {/* Formulario de login */}
          <Paper elevation={3} sx={{ p: 4, width: '100%', maxWidth: 400 }}>
            <Box sx={{ textAlign: 'center', mb: 3 }}>
              <LockIcon sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="h5" component="h1" gutterBottom>
                Dashboard Administrativo
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Ingresa tu contraseña para acceder al sistema
              </Typography>
            </Box>

            <Box component="form" onSubmit={handleLogin}>
              <TextField
                fullWidth
                type="password"
                label="Contraseña de administrador"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                sx={{ mb: 3 }}
                autoComplete="current-password"
                autoFocus
              />
              
              <Button
                type="submit"
                fullWidth
                variant="contained"
                size="large"
                disabled={isLoading || !password.trim()}
                sx={{ mb: 2 }}
              >
                {isLoading ? (
                  <>
                    <CircularProgress size={20} sx={{ mr: 1 }} />
                    Verificando...
                  </>
                ) : (
                  'Ingresar al Dashboard'
                )}
              </Button>
            </Box>
          </Paper>

          {/* Información adicional */}
          <Box sx={{ mt: 4, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Sistema de gestión de funcionarios
            </Typography>
            <Typography variant="caption" color="text.secondary">
              STOP & YOYO - LeanCore
            </Typography>
          </Box>
        </Box>

        {/* Alertas */}
        <Snackbar
          open={showAlert}
          autoHideDuration={4000}
          onClose={() => setShowAlert(false)}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <Alert 
            onClose={() => setShowAlert(false)} 
            severity={alertType}
            sx={{ width: '100%' }}
          >
            {alertMessage}
          </Alert>
        </Snackbar>
      </Container>
    </ThemeProvider>
  );
}
