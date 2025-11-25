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
  Button,
  Paper,
  TextField,
  Grid,
  Card,
  CardContent,
  Divider,
  Alert,
  Snackbar,
  CircularProgress,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Accordion,
  AccordionSummary,
  AccordionDetails
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Search as SearchIcon,
  Done as DoneIcon,
  Storage as StorageIcon,
  Dns as DatabaseIcon,
  Edit as EditIcon,
  Payment as PaymentIcon,
  ExpandMore as ExpandMoreIcon,
  Warning as WarningIcon
} from '@mui/icons-material';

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

export default function CorreccionCreditosPage() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [loadingSql, setLoadingSql] = useState(false);
  
  // Estados para el formulario
  const [creditoId, setCreditoId] = useState('');
  const [mongoSedeId, setMongoSedeId] = useState('');
  const [sqlSedeId, setSqlSedeId] = useState('');
  
  // Estados para la información del crédito
  const [creditoInfo, setCreditoInfo] = useState(null);
  const [mongoInfo, setMongoInfo] = useState(null);
  const [sqlInfo, setSqlInfo] = useState(null);
  
  // Estados para los pagos
  const [pagos, setPagos] = useState([]);
  const [pagosCorrecciones, setPagosCorrecciones] = useState({});
  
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
    };

    checkAuth();
  }, [router]);

  // Mostrar snackbar
  const showSnackbar = (message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  // Cerrar snackbar
  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  // Buscar información del crédito
  const handleSearch = async () => {
    if (!creditoId.trim()) {
      showSnackbar('Por favor ingrese un ID de crédito', 'error');
      return;
    }

    setSearching(true);
    setLoadingSql(false);
    setCreditoInfo(null);
    setMongoInfo(null);
    setSqlInfo(null);
    setMongoSedeId('');
    setSqlSedeId('');
    setPagos([]);
    setPagosCorrecciones({});

    try {
      // Obtener información del crédito desde MongoDB
      const loanResponse = await fetch(`/api/mongo/loan-info?loan_id=${encodeURIComponent(creditoId)}`);
      const loanData = await loanResponse.json();

      if (!loanData.success) {
        throw new Error(loanData.error || 'Error al obtener información del crédito');
      }

      // Actualizar información de MongoDB
      if (loanData.data.branch_office) {
        setMongoInfo({
          sedeId: loanData.data.branch_office.internal_code,
          sedeNombre: loanData.data.branch_office.name,
          branchOfficeId: loanData.data.branch_office.branch_office_id,
          encontrado: true
        });
      } else {
        setMongoInfo({
          sedeId: null,
          sedeNombre: null,
          encontrado: false,
          mensaje: loanData.data.message || 'No se encontró información de sede'
        });
      }

      // Actualizar información del crédito
      if (loanData.data.loan) {
        setCreditoInfo({
          id: loanData.data.loan._id,
          tipo: 'Crédito',
          branchOffice: loanData.data.loan.branch_office,
          amount: loanData.data.loan.amount,
          financial_entity_id: loanData.data.branch_office?.financial_entity_id || null,
          disbursement_date: loanData.data.loan.disbursement_date || loanData.data.loan.created_at || null,
          // Agregar otros campos del loan si están disponibles
        });
      }

      // Procesar pagos del crédito de MongoDB primero
      let pagosProcesados = [];
      if (loanData.data.payments && loanData.data.payments.length > 0) {
        pagosProcesados = loanData.data.payments.map((pago) => ({
          id: pago._id,
          monto: pago.amount,
          fecha: pago.date ? new Date(pago.date).toLocaleDateString('es-CO') : 'N/A',
          fechaCompleta: pago.date ? new Date(pago.date).toISOString() : null,
          // Información de sede MongoDB
          mongoSedeId: pago.branch_office_info?.internal_code || null,
          mongoSedeNombre: pago.branch_office_info?.name || null,
          mongoBranchOfficeId: pago.branch_office || null,
          mongoFinancialEntityId: pago.branch_office_info?.financial_entity_id || null,
          // Información de sede SQL (se obtendrá después)
          sqlSedeId: null,
          sqlSedeNombre: null,
          sqlBranchOfficeId: null,
          // Información adicional del pago
          user_name: pago.user_name || null,
          user_id: pago.user_id || null,
          payment_type: pago.payment_type || null,
          loan_product_name: pago.loan_product_name || null,
          full_payment: pago.full_payment || false,
          created_by: pago.created_by || null
        }));
      }

      // Obtener información de SQL si tenemos financial_entity_id
      if (loanData.data.branch_office?.financial_entity_id) {
        setLoadingSql(true);
        try {
          const financialEntityId = loanData.data.branch_office.financial_entity_id;
          const sqlResponse = await fetch(
            `/api/postgres/loan-info?loan_id=${encodeURIComponent(creditoId)}&financial_entity_id=${encodeURIComponent(financialEntityId)}`
          );
          const sqlData = await sqlResponse.json();

          if (sqlData.success && sqlData.data.loan) {
            // Actualizar información de SQL del crédito
            // La API ahora retorna branch_office_info con name e internal_code desde MongoDB
            const branchOfficeInfo = sqlData.data.branch_office;
            setSqlInfo({
              sedeId: branchOfficeInfo?.internal_code || sqlData.data.loan.branch_office || null,
              sedeNombre: branchOfficeInfo?.name || sqlData.data.loan.branch_office || null,
              branchOfficeId: sqlData.data.loan.branch_office,
              encontrado: true
            });

            // Combinar información de SQL con los pagos de MongoDB
            if (sqlData.data.payments && sqlData.data.payments.length > 0) {
              pagosProcesados = pagosProcesados.map(pago => {
                const sqlPago = sqlData.data.payments.find(sp => sp.id === pago.id);
                if (sqlPago) {
                  // Usar branch_office_info que viene enriquecido desde MongoDB
                  const pagoBranchOfficeInfo = sqlPago.branch_office_info;
                  return {
                    ...pago,
                    sqlSedeId: pagoBranchOfficeInfo?.internal_code || sqlPago.branch_office || null,
                    sqlSedeNombre: pagoBranchOfficeInfo?.name || sqlPago.branch_office || null,
                    sqlBranchOfficeId: sqlPago.branch_office || null
                  };
                }
                return pago;
              });
            }
          } else {
            setSqlInfo({
              sedeId: null,
              sedeNombre: null,
              encontrado: false,
              mensaje: sqlData.error || 'No se encontró información en SQL'
            });
          }
        } catch (sqlError) {
          console.error('Error obteniendo información de SQL:', sqlError);
          setSqlInfo({
            sedeId: null,
            sedeNombre: null,
            encontrado: false,
            mensaje: `Error al consultar SQL: ${sqlError.message}`
          });
        } finally {
          setLoadingSql(false);
        }
      } else {
        setSqlInfo({
          sedeId: null,
          sedeNombre: null,
          encontrado: false,
          mensaje: 'No se pudo determinar financial_entity_id para consultar SQL'
        });
        setLoadingSql(false);
      }

      // Establecer los pagos procesados
      setPagos(pagosProcesados);
      
      if (pagosProcesados.length > 0) {
        showSnackbar(`Información del crédito y ${pagosProcesados.length} pago(s) encontrada`, 'success');
      } else {
        showSnackbar('Información del crédito encontrada (sin pagos)', 'success');
      }
    } catch (error) {
      console.error('Error buscando crédito:', error);
      showSnackbar(`Error al buscar crédito: ${error.message}`, 'error');
    } finally {
      setSearching(false);
    }
  };

  // Actualizar corrección de sede para un pago específico
  const handlePagoCorreccionChange = (pagoId, tipo, value) => {
    setPagosCorrecciones(prev => ({
      ...prev,
      [pagoId]: {
        ...prev[pagoId],
        [tipo]: value
      }
    }));
  };

  // Aplicar corrección
  const handleApplyCorrection = async () => {
    const tieneCorreccionCredito = mongoSedeId.trim() || sqlSedeId.trim();
    const tieneCorreccionesPagos = Object.keys(pagosCorrecciones).some(
      pagoId => pagosCorrecciones[pagoId]?.mongoSedeId?.trim() || pagosCorrecciones[pagoId]?.sqlSedeId?.trim()
    );

    if (!tieneCorreccionCredito && !tieneCorreccionesPagos) {
      showSnackbar('Debe ingresar al menos un ID de sede para corregir (crédito o pagos)', 'error');
      return;
    }

    if (!creditoInfo) {
      showSnackbar('Debe buscar un crédito primero', 'error');
      return;
    }

    setLoading(true);

    try {
      // Obtener financial_entity_id
      // Prioridad: 1) creditoInfo.financial_entity_id, 2) sqlInfo.found_financial_entity_id, 3) consultar desde mongoInfo
      let financialEntityId = creditoInfo?.financial_entity_id || null;
      
      // Si no se obtuvo, usar el de SQL
      if (!financialEntityId && sqlInfo?.found_financial_entity_id) {
        financialEntityId = sqlInfo.found_financial_entity_id;
      }
      
      // Si aún no se tiene, intentar obtenerlo desde mongoInfo
      if (!financialEntityId && mongoInfo?.sedeId) {
        try {
          const branchOfficeResponse = await fetch(`/api/mongo/branch-office?internal_code=${mongoInfo.sedeId}`);
          const branchOfficeData = await branchOfficeResponse.json();
          financialEntityId = branchOfficeData.data?.financial_entity_id;
        } catch (error) {
          console.error('Error obteniendo financial_entity_id desde mongoInfo:', error);
        }
      }

      if (!financialEntityId && (sqlSedeId.trim() || Object.keys(pagosCorrecciones).some(p => pagosCorrecciones[p]?.sqlSedeId?.trim()))) {
        showSnackbar('No se pudo determinar financial_entity_id para actualizar SQL', 'error');
        setLoading(false);
        return;
      }

      const errors = [];
      const successes = [];

      // 1. Corregir sede del crédito si hay valores
      if (tieneCorreccionCredito) {
        // Actualizar en MongoDB
        if (mongoSedeId.trim()) {
          try {
            // Primero obtener el branch_office_id desde el internal_code
            const branchOfficeResponse = await fetch(`/api/mongo/branch-office?internal_code=${mongoSedeId.trim()}`);
            const branchOfficeData = await branchOfficeResponse.json();
            
            if (branchOfficeData.success && branchOfficeData.data?.branch_office_id) {
              const updateResponse = await fetch('/api/mongo/update-loan-branch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  loan_id: creditoInfo.id,
                  branch_office_id: branchOfficeData.data.branch_office_id
                })
              });
              
              const updateData = await updateResponse.json();
              if (updateData.success) {
                successes.push('MongoDB: ' + updateData.message);
              } else {
                errors.push('MongoDB: ' + updateData.error);
              }
            } else {
              errors.push(`MongoDB: No se encontró branch_office con código ${mongoSedeId.trim()}`);
            }
          } catch (error) {
            errors.push(`MongoDB: ${error.message}`);
          }
        }

        // Actualizar en SQL
        if (sqlSedeId.trim()) {
          try {
            // Primero obtener el branch_office_id desde el internal_code
            const branchOfficeResponse = await fetch(`/api/mongo/branch-office?internal_code=${sqlSedeId.trim()}`);
            const branchOfficeData = await branchOfficeResponse.json();
            
            if (branchOfficeData.success && branchOfficeData.data?.branch_office_id) {
              // Usar el financial_entity_id del nuevo branch_office, no el del loan actual
              const newFinancialEntityId = branchOfficeData.data.financial_entity_id;
              
              // Si no tenemos financialEntityId, usar el del nuevo branch_office
              const financialEntityIdToUse = newFinancialEntityId || financialEntityId;
              
              if (!financialEntityIdToUse) {
                errors.push('SQL: No se pudo determinar financial_entity_id');
              } else {
                const updateResponse = await fetch('/api/postgres/update-loan-branch', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    loan_id: creditoInfo.id,
                    branch_office_id: branchOfficeData.data.branch_office_id,
                    financial_entity_id: financialEntityIdToUse
                  })
                });
              
                const updateData = await updateResponse.json();
                if (updateData.success) {
                  successes.push('SQL: ' + updateData.message);
                } else {
                  errors.push('SQL: ' + updateData.error);
                }
              }
            } else {
              errors.push(`SQL: No se encontró branch_office con código ${sqlSedeId.trim()}`);
            }
          } catch (error) {
            errors.push(`SQL: ${error.message}`);
          }
        }
      }

      // 2. Corregir sedes de los pagos
      for (const pagoId of Object.keys(pagosCorrecciones)) {
        const correccion = pagosCorrecciones[pagoId];
        const pago = pagos.find(p => p.id === pagoId);
        
        if (!pago) continue;

        // Actualizar en MongoDB
        if (correccion?.mongoSedeId?.trim()) {
          try {
            const branchOfficeResponse = await fetch(`/api/mongo/branch-office?internal_code=${correccion.mongoSedeId.trim()}`);
            const branchOfficeData = await branchOfficeResponse.json();
            
            if (branchOfficeData.success && branchOfficeData.data?.branch_office_id) {
              const updateResponse = await fetch('/api/mongo/update-payment-branch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  payment_id: pagoId,
                  branch_office_id: branchOfficeData.data.branch_office_id
                })
              });
              
              const updateData = await updateResponse.json();
              if (updateData.success) {
                successes.push(`Pago ${pagoId} MongoDB: ${updateData.message}`);
              } else {
                errors.push(`Pago ${pagoId} MongoDB: ${updateData.error}`);
              }
            } else {
              errors.push(`Pago ${pagoId} MongoDB: No se encontró branch_office con código ${correccion.mongoSedeId.trim()}`);
            }
          } catch (error) {
            errors.push(`Pago ${pagoId} MongoDB: ${error.message}`);
          }
        }

        // Actualizar en SQL
        if (correccion?.sqlSedeId?.trim()) {
          try {
            const branchOfficeResponse = await fetch(`/api/mongo/branch-office?internal_code=${correccion.sqlSedeId.trim()}`);
            const branchOfficeData = await branchOfficeResponse.json();
            
            if (branchOfficeData.success && branchOfficeData.data?.branch_office_id) {
              // Usar el financial_entity_id del nuevo branch_office, no el del payment actual
              const newFinancialEntityId = branchOfficeData.data.financial_entity_id;
              
              // Si no tenemos financialEntityId, usar el del nuevo branch_office
              const financialEntityIdToUse = newFinancialEntityId || financialEntityId;
              
              if (!financialEntityIdToUse) {
                errors.push(`Pago ${pagoId} SQL: No se pudo determinar financial_entity_id`);
                continue;
              }
              
              const updateResponse = await fetch('/api/postgres/update-payment-branch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  payment_id: pagoId,
                  branch_office_id: branchOfficeData.data.branch_office_id,
                  financial_entity_id: financialEntityIdToUse
                })
              });
              
              const updateData = await updateResponse.json();
              if (updateData.success) {
                successes.push(`Pago ${pagoId} SQL: ${updateData.message}`);
              } else {
                errors.push(`Pago ${pagoId} SQL: ${updateData.error}`);
              }
            } else {
              errors.push(`Pago ${pagoId} SQL: No se encontró branch_office con código ${correccion.sqlSedeId.trim()}`);
            }
          } catch (error) {
            errors.push(`Pago ${pagoId} SQL: ${error.message}`);
          }
        }
      }

      // Mostrar resultados
      if (errors.length > 0 && successes.length === 0) {
        showSnackbar(`Error al aplicar corrección: ${errors.join('; ')}`, 'error');
      } else if (errors.length > 0) {
        showSnackbar(`Corrección parcial: ${successes.length} exitosas, ${errors.length} errores. Ver consola.`, 'warning');
        console.error('Errores:', errors);
        console.log('Éxitos:', successes);
      } else {
        showSnackbar(`Corrección aplicada exitosamente: ${successes.length} actualización(es)`, 'success');
      }
      
      // Limpiar formulario solo si todo fue exitoso
      if (errors.length === 0) {
        setCreditoId('');
        setMongoSedeId('');
        setSqlSedeId('');
        setCreditoInfo(null);
        setMongoInfo(null);
        setSqlInfo(null);
        setPagos([]);
        setPagosCorrecciones({});
      }
    } catch (error) {
      console.error('Error aplicando corrección:', error);
      showSnackbar(`Error al aplicar corrección: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Volver al dashboard
  const handleBackToDashboard = () => {
    router.push('/dashboard');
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
            <IconButton
              edge="start"
              color="inherit"
              onClick={handleBackToDashboard}
              sx={{ mr: 2 }}
            >
              <ArrowBackIcon />
            </IconButton>
            <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
              Corrección de Créditos y Abonos
            </Typography>
          </Toolbar>
        </AppBar>

        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
          {/* Título y descripción */}
          <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
            <Typography variant="h5" gutterBottom>
              Corrección Sede de Créditos y Abonos
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Ingrese el ID del crédito para verificar en qué sede está registrado actualmente 
              en MongoDB y SQL, y luego especifique la sede correcta para aplicar la corrección.
            </Typography>
          </Paper>

          {/* Formulario de búsqueda */}
          <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
              Buscar Crédito
            </Typography>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={8}>
                <TextField
                  fullWidth
                  label="ID del Crédito"
                  variant="outlined"
                  value={creditoId}
                  onChange={(e) => setCreditoId(e.target.value)}
                  placeholder="Ingrese el ID del crédito o abono"
                  disabled={searching}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <Button
                  fullWidth
                  variant="contained"
                  startIcon={searching ? null : <SearchIcon />}
                  onClick={handleSearch}
                  disabled={searching || !creditoId.trim()}
                  sx={{ height: '56px' }}
                >
                  {searching ? (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <CircularProgress size={20} />
                      Buscando...
                    </Box>
                  ) : (
                    'Buscar'
                  )}
                </Button>
              </Grid>
            </Grid>
          </Paper>

          {/* Información del crédito encontrado */}
          {creditoInfo && (
            <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
                Información del Crédito
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <Typography variant="body2" color="text.secondary">ID</Typography>
                  <Typography variant="body1" fontWeight="bold">{creditoInfo.id}</Typography>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Typography variant="body2" color="text.secondary">Tipo</Typography>
                  <Typography variant="body1" fontWeight="bold">{creditoInfo.tipo}</Typography>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Typography variant="body2" color="text.secondary">Monto</Typography>
                  <Typography variant="body1" fontWeight="bold">
                    {creditoInfo.amount
                      ? `$${typeof creditoInfo.amount === 'number' 
                          ? (creditoInfo.amount / 100).toLocaleString('es-CO') 
                          : (parseFloat(creditoInfo.amount) / 100).toLocaleString('es-CO')}` 
                      : 'N/A'}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Typography variant="body2" color="text.secondary">Fecha Creación</Typography>
                  <Typography variant="body1" fontWeight="bold">
                    {creditoInfo.disbursement_date 
                      ? (typeof creditoInfo.disbursement_date === 'string' 
                          ? creditoInfo.disbursement_date
                          : creditoInfo.disbursement_date)
                      : 'N/A'}
                  </Typography>
                </Grid>
              </Grid>
            </Paper>
          )}

          {/* Información de sedes actuales */}
          {(mongoInfo || sqlInfo) && (
            <Grid container spacing={3} sx={{ mb: 3 }}>
              {/* MongoDB */}
              <Grid item xs={12} md={6}>
                <Card elevation={3}>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <StorageIcon sx={{ mr: 1, color: 'primary.main' }} />
                      <Typography variant="h6">MongoDB</Typography>
                    </Box>
                    <Divider sx={{ mb: 2 }} />
                    {mongoInfo?.encontrado ? (
                      <>
                        <Box sx={{ mb: 2 }}>
                          <Typography variant="body2" color="text.secondary">Sede Actual</Typography>
                          <Typography variant="body1" fontWeight="bold">
                            {mongoInfo.sedeNombre || mongoInfo.sedeId}
                          </Typography>
                          <Chip 
                            label={`ID: ${mongoInfo.sedeId}`} 
                            size="small" 
                            color="primary" 
                            sx={{ mt: 1 }}
                          />
                        </Box>
                        <Alert severity="info" sx={{ mb: 2 }}>
                          El crédito está registrado en esta sede en MongoDB
                        </Alert>
                      </>
                    ) : (
                      <Alert severity="warning">
                        {mongoInfo?.mensaje || 'No se encontró información en MongoDB'}
                      </Alert>
                    )}
                  </CardContent>
                </Card>
              </Grid>

              {/* SQL */}
              <Grid item xs={12} md={6}>
                <Card elevation={3}>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <DatabaseIcon sx={{ mr: 1, color: 'secondary.main' }} />
                      <Typography variant="h6">SQL</Typography>
                    </Box>
                    <Divider sx={{ mb: 2 }} />
                    {loadingSql ? (
                      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 3 }}>
                        <CircularProgress size={40} sx={{ mb: 2 }} />
                        <Typography variant="body2" color="text.secondary" align="center">
                          Espera un momento mientras se carga la información SQL...
                        </Typography>
                      </Box>
                    ) : sqlInfo?.encontrado ? (
                      <>
                        <Box sx={{ mb: 2 }}>
                          <Typography variant="body2" color="text.secondary">Sede Actual</Typography>
                          <Typography variant="body1" fontWeight="bold">
                            {sqlInfo.sedeNombre || sqlInfo.sedeId}
                          </Typography>
                          <Chip 
                            label={`ID: ${sqlInfo.sedeId}`} 
                            size="small" 
                            color="secondary" 
                            sx={{ mt: 1 }}
                          />
                        </Box>
                        <Alert severity="info" sx={{ mb: 2 }}>
                          El crédito está registrado en esta sede en SQL
                        </Alert>
                      </>
                    ) : (
                      <Alert severity="warning">
                        {sqlInfo?.mensaje || 'No se encontró información en SQL'}
                      </Alert>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          )}

          {/* Información de pagos */}
          {pagos.length > 0 && (
            <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <PaymentIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6">
                  Pagos del Crédito ({pagos.length})
                </Typography>
              </Box>
              <Divider sx={{ mb: 3 }} />
              
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell><strong>ID Pago</strong></TableCell>
                      <TableCell><strong>Monto</strong></TableCell>
                      <TableCell><strong>Fecha</strong></TableCell>
                      <TableCell><strong>Usuario</strong></TableCell>
                      <TableCell><strong>Sede MongoDB</strong></TableCell>
                      <TableCell><strong>Sede SQL</strong></TableCell>
                      <TableCell><strong>Corrección MongoDB</strong></TableCell>
                      <TableCell><strong>Corrección SQL</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {pagos.map((pago) => (
                      <TableRow key={pago.id}>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
                            {pago.id.substring(0, 8)}...
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight="bold">
                            {pago.monto
                              ? `$${typeof pago.monto === 'number' 
                                  ? (pago.monto / 100).toLocaleString('es-CO') 
                                  : (parseFloat(pago.monto) / 100).toLocaleString('es-CO')}`
                              : 'N/A'}
                          </Typography>
                        </TableCell>
                        <TableCell>{pago.fecha}</TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ maxWidth: '150px' }}>
                            {pago.user_name || 'N/A'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          {pago.mongoSedeNombre || pago.mongoSedeId ? (
                            <Box>
                              <Typography variant="body2" fontWeight="medium">
                                {pago.mongoSedeNombre || 'Sede sin nombre'}
                              </Typography>
                              {pago.mongoSedeId && (
                                <Chip 
                                  label={`ID: ${pago.mongoSedeId}`} 
                                  size="small" 
                                  color="primary" 
                                  sx={{ mt: 0.5 }}
                                />
                              )}
                              {!pago.mongoSedeNombre && pago.mongoBranchOfficeId && (
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                  Branch ID: {pago.mongoBranchOfficeId}
                                </Typography>
                              )}
                            </Box>
                          ) : (
                            <Box>
                              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                                Sin sede asignada
                              </Typography>
                              {pago.mongoBranchOfficeId && (
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                  Branch ID: {pago.mongoBranchOfficeId}
                                </Typography>
                              )}
                            </Box>
                          )}
                        </TableCell>
                        <TableCell>
                          {pago.sqlSedeNombre || pago.sqlSedeId ? (
                            <Box>
                              <Typography variant="body2" fontWeight="medium">
                                {pago.sqlSedeNombre || 'Sede sin nombre'}
                              </Typography>
                              {pago.sqlSedeId && (
                                <Chip 
                                  label={`ID: ${pago.sqlSedeId}`} 
                                  size="small" 
                                  color="secondary" 
                                  sx={{ mt: 0.5 }}
                                />
                              )}
                            </Box>
                          ) : (
                            <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                              No disponible
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            placeholder="Ej: 867"
                            value={pagosCorrecciones[pago.id]?.mongoSedeId || ''}
                            onChange={(e) => handlePagoCorreccionChange(pago.id, 'mongoSedeId', e.target.value)}
                            disabled={loading}
                            sx={{ width: '120px' }}
                            helperText={pago.mongoSedeId ? `Actual: ${pago.mongoSedeId}` : ''}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            placeholder="Ej: 867"
                            value={pagosCorrecciones[pago.id]?.sqlSedeId || ''}
                            onChange={(e) => handlePagoCorreccionChange(pago.id, 'sqlSedeId', e.target.value)}
                            disabled={loading}
                            sx={{ width: '120px' }}
                            helperText={pago.sqlSedeId ? `Actual: ${pago.sqlSedeId}` : ''}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          )}

          {/* Formulario de corrección */}
          {creditoInfo && (
            <Paper elevation={3} sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
                <EditIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                Aplicar Corrección
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Ingrese el ID de la sede correcta para cada base de datos que desee corregir.
                Puede corregir el crédito y/o los pagos. Deje en blanco si no desea modificar esa base de datos.
              </Typography>
              
              <Accordion defaultExpanded sx={{ mb: 3 }}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography variant="subtitle1" fontWeight="bold">
                    Corrección del Crédito
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Grid container spacing={3}>
                    <Grid item xs={12} md={6}>
                      <TextField
                        fullWidth
                        label="ID Sede Correcta (MongoDB)"
                        variant="outlined"
                        value={mongoSedeId}
                        onChange={(e) => setMongoSedeId(e.target.value)}
                        placeholder="Ej: 867"
                        disabled={loading}
                      />
                      <Box sx={{ 
                        mt: 1,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1
                      }}>
                        <WarningIcon sx={{ color: 'warning.main', fontSize: '1.2rem' }} />
                        <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                          Deje en blanco si no desea modificar MongoDB
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <TextField
                        fullWidth
                        label="ID Sede Correcta (SQL)"
                        variant="outlined"
                        value={sqlSedeId}
                        onChange={(e) => setSqlSedeId(e.target.value)}
                        placeholder="Ej: 867"
                        disabled={loading}
                      />
                      <Box sx={{ 
                        mt: 1,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1
                      }}>
                        <WarningIcon sx={{ color: 'warning.main', fontSize: '1.2rem' }} />
                        <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                          Deje en blanco si no desea modificar SQL
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>
                </AccordionDetails>
              </Accordion>

              {pagos.length > 0 && (
                <Alert severity="info" sx={{ mb: 3 }}>
                  Los pagos se pueden corregir individualmente en la tabla de arriba. 
                  Los cambios se aplicarán junto con la corrección del crédito.
                </Alert>
              )}

              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                    <Button
                      variant="outlined"
                      onClick={() => {
                        setMongoSedeId('');
                        setSqlSedeId('');
                        setPagosCorrecciones({});
                      }}
                      disabled={loading}
                    >
                      Limpiar Todo
                    </Button>
                    <Button
                      variant="contained"
                      startIcon={loading ? null : <DoneIcon />}
                      onClick={handleApplyCorrection}
                      disabled={loading || (!mongoSedeId.trim() && !sqlSedeId.trim() && Object.keys(pagosCorrecciones).length === 0)}
                    >
                      {loading ? (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <CircularProgress size={20} />
                          Aplicando...
                        </Box>
                      ) : (
                        'Aplicar Corrección'
                      )}
                    </Button>
                  </Box>
                </Grid>
              </Grid>
            </Paper>
          )}

          {/* Snackbar para notificaciones */}
          <Snackbar
            open={snackbar.open}
            autoHideDuration={6000}
            onClose={handleCloseSnackbar}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          >
            <Alert 
              onClose={handleCloseSnackbar} 
              severity={snackbar.severity} 
              sx={{ width: '100%' }}
            >
              {snackbar.message}
            </Alert>
          </Snackbar>
        </Container>
      </Box>
    </ThemeProvider>
  );
}

