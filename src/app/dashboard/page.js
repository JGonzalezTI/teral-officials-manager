'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import {
  Box,
  Typography,
  Button,
  Container,
  Paper,
  AppBar,
  Toolbar,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Snackbar,
  CircularProgress,
  Divider
} from '@mui/material';
import {
  Add as AddIcon,
  Logout as LogoutIcon,
  Person as PersonIcon,
  Business as BusinessIcon,
  Phone as PhoneIcon,
  Badge as BadgeIcon,
  Store as StoreIcon,
  Lock as LockIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  CloudUpload as UploadIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Build as BuildIcon
} from '@mui/icons-material';
import { createOfficial, updateOfficialPassword, deleteOfficial, generateEmail } from '../../services/officialsService';
import { getTokenInfo, clearTokenCache } from '../../services/authService';
import { getFinancialEntityByInternalCode } from '../../services/mongoService';
import { COMPANIES } from '../../utils/config';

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
      main: '#000000',
    },
    background: {
      default: '#f5f5f5',
    },
  },
});

export default function Dashboard() {
  const router = useRouter();
  
  // Estados principales
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [officials, setOfficials] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [editingOfficial, setEditingOfficial] = useState(null);
  const [tokenInfo, setTokenInfo] = useState(null);
  
  // Estados para formularios
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    cedula: '',
    codigo_tienda: '',
    password: ''
  });
  
  // Estado para mostrar/ocultar contraseña
  const [showPassword, setShowPassword] = useState(false);
  
  // Estados para alertas
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });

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
      // Actualizar información del token
      updateTokenInfo();
      // Aquí podrías cargar la lista de funcionarios si tuvieras el endpoint
      // loadOfficials();
    };

    checkAuth();
  }, [router]);

  // Actualizar información del token
  const updateTokenInfo = () => {
    const info = getTokenInfo();
    setTokenInfo(info);
  };

  // Manejar logout
  const handleLogout = () => {
    localStorage.removeItem('adminAuthenticated');
    localStorage.removeItem('loginTime');
    clearTokenCache(); // Limpiar cache de tokens OAuth2
    router.push('/');
  };

  // Mostrar snackbar
  const showSnackbar = (message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  // Cerrar snackbar
  const closeSnackbar = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  // Limpiar formulario
  const clearForm = () => {
    setFormData({
      name: '',
      phone: '',
      cedula: '',
      codigo_tienda: '',
      password: ''
    });
    setShowPassword(false);
  };

  // Manejar cambios en el formulario
  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Validar formulario
  const validateForm = () => {
    const { name, phone, cedula, codigo_tienda, password } = formData;
    
    if (!name.trim()) {
      showSnackbar('El nombre es requerido', 'error');
      return false;
    }
    
    if (!phone.trim()) {
      showSnackbar('El teléfono es requerido', 'error');
      return false;
    }
    
    if (!cedula.trim()) {
      showSnackbar('La cédula es requerida', 'error');
      return false;
    }
    
    if (!codigo_tienda || codigo_tienda.length !== 3) {
      showSnackbar('El código de tienda debe tener exactamente 3 dígitos', 'error');
      return false;
    }
    
    if (!password.trim()) {
      showSnackbar('La contraseña es requerida', 'error');
      return false;
    }
    
    return true;
  };

  // Crear funcionario
  const handleCreateOfficial = async () => {
    if (!validateForm()) return;
    
    setLoading(true);
    
    try {
      // Obtener financial_entity_id desde MongoDB usando codigo_tienda
      console.log(`🔍 Obteniendo financial_entity_id para código tienda: ${formData.codigo_tienda}`);
      const financialEntityId = await getFinancialEntityByInternalCode(formData.codigo_tienda);
      
      if (!financialEntityId) {
        throw new Error(`No se encontró entidad financiera para código tienda: ${formData.codigo_tienda}`);
      }

      // Preparar datos con financial_entity_id
      const officialData = {
        ...formData,
        financial_entity_id: financialEntityId,
        branchOffice: formData.codigo_tienda // Mapear para compatibilidad con API
      };
      
      const result = await createOfficial(officialData);
      
      if (result.success) {
        showSnackbar(`Funcionario ${formData.name} creado exitosamente. Email: ${result.email}`, 'success');
        setShowCreateDialog(false);
        clearForm();
        // Aquí podrías actualizar la lista de funcionarios
        // loadOfficials();
      }
    } catch (error) {
      console.error('❌ Error creando funcionario:', error);
      showSnackbar(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Actualizar contraseña
  const handleUpdatePassword = async () => {
    if (!formData.password.trim()) {
      showSnackbar('La nueva contraseña es requerida', 'error');
      return;
    }
    
    setLoading(true);
    
    try {
      const result = await updateOfficialPassword(editingOfficial.cedula, formData.password);
      
      if (result.success) {
        showSnackbar(`Contraseña actualizada exitosamente para ${editingOfficial.name}`, 'success');
        setShowPasswordDialog(false);
        setEditingOfficial(null);
        clearForm();
      }
    } catch (error) {
      showSnackbar(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Eliminar funcionario
  const handleDeleteOfficial = async (official) => {
    if (!confirm(`¿Estás seguro de que quieres eliminar a ${official.name}?`)) {
      return;
    }
    
    setLoading(true);
    
    try {
      const result = await deleteOfficial(official.cedula, official.company);
      
      if (result.success) {
        showSnackbar(`Funcionario ${official.name} eliminado exitosamente`, 'success');
        // Aquí podrías actualizar la lista de funcionarios
        // loadOfficials();
      }
    } catch (error) {
      showSnackbar(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Abrir diálogo de edición de contraseña
  const openPasswordDialog = (official) => {
    setEditingOfficial(official);
    setFormData(prev => ({ ...prev, password: '' }));
    setShowPasswordDialog(true);
  };


  if (!isAuthenticated) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <Box sx={{ flexGrow: 1, minHeight: '100vh', bgcolor: 'background.default' }}>
        {/* AppBar */}
        <AppBar position="static">
          <Toolbar>
            <PersonIcon sx={{ mr: 2 }} />
            <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
              Dashboard Administrativo - Gestión de Funcionarios
            </Typography>
            <IconButton color="inherit" onClick={handleLogout}>
              <LogoutIcon />
            </IconButton>
          </Toolbar>
        </AppBar>

        <Container maxWidth="lg" sx={{ py: 4 }}>
          {/* Header */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
            <Box>
              <Typography variant="h4" component="h1" gutterBottom>
                Gestión de Funcionarios
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Administra los funcionarios de STOP y YOYO
              </Typography>
              {/* Estado del token OAuth2 */}
              {tokenInfo && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    Token OAuth2: {tokenInfo.hasToken ? (
                      tokenInfo.isExpired ? (
                        <span style={{ color: '#f44336' }}>Expirado</span>
                      ) : (
                        <span style={{ color: '#4caf50' }}>
                          Válido ({tokenInfo.timeUntilExpiryMinutes} min restantes)
                        </span>
                      )
                    ) : (
                      <span style={{ color: '#ff9800' }}>No disponible</span>
                    )}
                  </Typography>
                </Box>
              )}
            </Box>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setShowCreateDialog(true)}
                size="large"
              >
                Crear Funcionario
              </Button>
              <Button
                variant="outlined"
                startIcon={<UploadIcon />}
                onClick={() => router.push('/bulk')}
                size="large"
              >
                Gestión Masiva
              </Button>
              <Button
                variant="outlined"
                startIcon={<BuildIcon />}
                onClick={() => router.push('/correccion-creditos')}
                size="large"
                color="secondary"
              >
                Corrección Sedes Créditos
              </Button>
            </Box>
          </Box>

          {/* Estadísticas */}
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 3, mb: 4 }}>
            <Paper sx={{ p: 3, textAlign: 'center' }}>
              <PersonIcon sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="h4" component="div">
                {officials.length}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Total Funcionarios
              </Typography>
            </Paper>
            <Paper sx={{ p: 3, textAlign: 'center' }}>
              <BusinessIcon sx={{ fontSize: 40, color: 'secondary.main', mb: 1 }} />
              <Typography variant="h4" component="div">
                {officials.filter(o => o.company === 'STOP').length}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Funcionarios STOP
              </Typography>
            </Paper>
            <Paper sx={{ p: 3, textAlign: 'center' }}>
              <BusinessIcon sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="h4" component="div">
                {officials.filter(o => o.company === 'YOYO').length}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Funcionarios YOYO
              </Typography>
            </Paper>
          </Box>

          {/* Lista de funcionarios */}
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Lista de Funcionarios
            </Typography>
            <Divider sx={{ mb: 3 }} />
            
            {officials.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <PersonIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  No hay funcionarios registrados
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  Comienza creando tu primer funcionario
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => setShowCreateDialog(true)}
                >
                  Crear Primer Funcionario
                </Button>
              </Box>
            ) : (
              <Box sx={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f5f5f5' }}>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>
                        Nombre
                      </th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>
                        Cédula
                      </th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>
                        Empresa
                      </th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>
                        Teléfono
                      </th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>
                        Tienda
                      </th>
                      <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>
                        Email
                      </th>
                      <th style={{ padding: '12px', textAlign: 'center', borderBottom: '1px solid #ddd' }}>
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {officials.map((official, index) => (
                      <tr key={index} style={{ borderBottom: '1px solid #eee' }}>
                        <td style={{ padding: '12px' }}>{official.name}</td>
                        <td style={{ padding: '12px' }}>{official.cedula}</td>
                        <td style={{ padding: '12px' }}>
                          <Box sx={{ 
                            display: 'inline-block', 
                            px: 1, 
                            py: 0.5, 
                            borderRadius: 1,
                            backgroundColor: COMPANIES[official.company]?.color || '#666',
                            color: 'white',
                            fontSize: '0.75rem',
                            fontWeight: 'bold'
                          }}>
                            {official.company}
                          </Box>
                        </td>
                        <td style={{ padding: '12px' }}>{official.phone}</td>
                        <td style={{ padding: '12px' }}>{official.branchOffice}</td>
                        <td style={{ padding: '12px' }}>{generateEmail(official.cedula)}</td>
                        <td style={{ padding: '12px', textAlign: 'center' }}>
                          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => openPasswordDialog(official)}
                              title="Cambiar contraseña"
                            >
                              <LockIcon fontSize="small" />
                            </IconButton>
                            <IconButton
                              size="small"
                              color="secondary"
                              onClick={() => handleDeleteOfficial(official)}
                              title="Eliminar funcionario"
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Box>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Box>
            )}
          </Paper>
        </Container>

        {/* Diálogo para crear funcionario */}
        <Dialog open={showCreateDialog} onClose={() => setShowCreateDialog(false)} maxWidth="md" fullWidth>
          <DialogTitle>Crear Nuevo Funcionario</DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mt: 1 }}>
              <TextField
                label="Nombre Completo"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                fullWidth
                required
              />
              <TextField
                label="Cédula"
                value={formData.cedula}
                onChange={(e) => handleInputChange('cedula', e.target.value.replace(/[^0-9_]/g, ''))}
                fullWidth
                required
                helperText="Puede incluir sufijos _0 o _1 para funcionarios con acceso a múltiples marcas"
              />
              <TextField
                label="Teléfono"
                value={formData.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                fullWidth
                required
                placeholder="+57XXXXXXXXXX"
                helperText="Se agregará automáticamente el prefijo +57"
              />
              <TextField
                label="Código de Tienda"
                value={formData.codigo_tienda}
                onChange={(e) => handleInputChange('codigo_tienda', e.target.value.replace(/\D/g, '').slice(0, 3))}
                fullWidth
                required
                inputProps={{ inputMode: 'numeric', maxLength: 3 }}
                helperText="Debe tener exactamente 3 dígitos - La marca se detectará automáticamente"
              />
              <TextField
                label="Contraseña"
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                fullWidth
                required
                InputProps={{
                  endAdornment: (
                    <IconButton
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                      size="small"
                    >
                      {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                    </IconButton>
                  )
                }}
              />
            </Box>
            <Alert severity="info" sx={{ mt: 2 }}>
              <Typography variant="body2">
                <strong>Email automático:</strong> {formData.cedula ? `${formData.cedula}@stopyoyo.com.co` : 'cedula@stopyoyo.com.co'}
              </Typography>
            </Alert>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowCreateDialog(false)}>Cancelar</Button>
            <Button
              onClick={handleCreateOfficial}
              variant="contained"
              disabled={loading}
            >
              {loading ? <CircularProgress size={20} /> : 'Crear Funcionario'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Diálogo para cambiar contraseña */}
        <Dialog open={showPasswordDialog} onClose={() => setShowPasswordDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Cambiar Contraseña</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Funcionario: {editingOfficial?.name}
            </Typography>
            <TextField
              label="Nueva Contraseña"
              type={showPassword ? 'text' : 'password'}
              value={formData.password}
              onChange={(e) => handleInputChange('password', e.target.value)}
              fullWidth
              required
              InputProps={{
                endAdornment: (
                  <IconButton
                    onClick={() => setShowPassword(!showPassword)}
                    edge="end"
                    size="small"
                  >
                    {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                  </IconButton>
                )
              }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowPasswordDialog(false)}>Cancelar</Button>
            <Button
              onClick={handleUpdatePassword}
              variant="contained"
              disabled={loading}
            >
              {loading ? <CircularProgress size={20} /> : 'Actualizar Contraseña'}
            </Button>
          </DialogActions>
        </Dialog>


        {/* Snackbar para notificaciones */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={6000}
          onClose={closeSnackbar}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          <Alert onClose={closeSnackbar} severity={snackbar.severity}>
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Box>
    </ThemeProvider>
  );
}
