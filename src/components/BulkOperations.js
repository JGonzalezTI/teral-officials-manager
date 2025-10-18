import React, { useState, useRef } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Stepper,
  Step,
  StepLabel,
  StepContent,
  Alert,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  IconButton,
  Tooltip,
  Divider
} from '@mui/material';
import {
  CloudUpload as UploadIcon,
  CloudDownload as DownloadIcon,
  Description as TemplateIcon,
  CheckCircle as SuccessIcon,
  Error as ErrorIcon,
  Info as InfoIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  FileDownload as FileDownloadIcon
} from '@mui/icons-material';
import {
  processExcelFile,
  createOfficialsBulk,
  deleteOfficialsBulk,
  downloadExcelTemplate,
  exportOfficialsToExcel,
  downloadCredentialsFile,
  EXCEL_CONFIG
} from '../services/bulkOperationsService';
import { COMPANIES } from '../utils/config';

const steps = [
  'Subir archivo Excel',
  'Revisar y validar datos',
  'Confirmar operación',
  'Procesar en lote'
];

export default function BulkOperations({ onComplete }) {
  const [activeStep, setActiveStep] = useState(0);
  const [file, setFile] = useState(null);
  const [processedData, setProcessedData] = useState(null);
  const [operation, setOperation] = useState('create'); // 'create' o 'delete'
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, percentage: 0, currentOfficial: '' });
  const [results, setResults] = useState(null);
  const [showResults, setShowResults] = useState(false);
  const [error, setError] = useState(null);
  const [successfulOfficials, setSuccessfulOfficials] = useState([]);
  
  const fileInputRef = useRef(null);

  // Manejar selección de archivo
  const handleFileSelect = (event) => {
    const selectedFile = event.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      // No cambiar el paso aquí, esperar a que se procese
    }
  };

  // Procesar archivo Excel
  const handleProcessFile = async () => {
    if (!file) return;

    setIsProcessing(true);
    setError(null); // Limpiar errores previos
    
    try {
      console.log('🔍 Procesando archivo:', file.name, file.size, 'bytes');
      const data = await processExcelFile(file);
      console.log('✅ Datos procesados:', data);
      setProcessedData(data);
      setActiveStep(1); // Ir al paso 1 (Revisar y validar datos)
    } catch (error) {
      console.error('❌ Error procesando archivo:', error);
      setError(error.message);
      // No cambiar el paso si hay error
    } finally {
      setIsProcessing(false);
    }
  };

  // Ejecutar operación masiva
  const handleExecuteBulkOperation = async () => {
    if (!processedData || !processedData.officials.length) return;

    setIsProcessing(true);
    setActiveStep(3);

    try {
      let result;
      if (operation === 'create') {
        result = await createOfficialsBulk(processedData.officials, (progressData) => {
          setProgress(progressData);
        });
      } else {
        result = await deleteOfficialsBulk(processedData.officials, (progressData) => {
          setProgress(progressData);
        });
      }

      setResults(result);
      setShowResults(true);
      
      // Guardar funcionarios creados exitosamente para descarga
      if (operation === 'create' && result.data && result.data.successful) {
        setSuccessfulOfficials(result.data.successful);
      }
      
      if (onComplete) {
        onComplete(result);
      }
    } catch (error) {
      console.error('Error en operación masiva:', error);
      // Aquí podrías mostrar un snackbar de error
    } finally {
      setIsProcessing(false);
    }
  };

  // Descargar plantilla
  const handleDownloadTemplate = () => {
    downloadExcelTemplate();
  };

  // Resetear componente
  const handleReset = () => {
    setActiveStep(0);
    setFile(null);
    setProcessedData(null);
    setResults(null);
    setProgress({ current: 0, total: 0, percentage: 0, currentOfficial: '' });
    setShowResults(false);
    setError(null);
    setSuccessfulOfficials([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Cerrar diálogo de resultados
  const handleCloseResults = () => {
    setShowResults(false);
    handleReset();
  };

  // Descargar credenciales de funcionarios creados
  const handleDownloadCredentials = () => {
    try {
      if (successfulOfficials.length === 0) {
        setError('No hay funcionarios creados para descargar');
        return;
      }

      downloadCredentialsFile(successfulOfficials, operation);
    } catch (error) {
      console.error('Error descargando credenciales:', error);
      setError(`Error descargando credenciales: ${error.message}`);
    }
  };

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', p: 3 }}>
      <Typography variant="h5" gutterBottom>
        Gestión Masiva de Funcionarios
      </Typography>
      
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Sube un archivo Excel para crear o eliminar funcionarios masivamente
      </Typography>

      {/* Descargar plantilla */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <TemplateIcon color="primary" />
            <Box>
              <Typography variant="h6">
                Plantilla de Excel
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Descarga la plantilla con el formato correcto
              </Typography>
            </Box>
          </Box>
          <Button
            variant="outlined"
            startIcon={<FileDownloadIcon />}
            onClick={handleDownloadTemplate}
          >
            Descargar Plantilla
          </Button>
        </Box>
      </Paper>

      {/* Stepper */}
      <Paper sx={{ p: 3 }}>
        <Stepper activeStep={activeStep} orientation="vertical">
          
          {/* Paso 1: Subir archivo */}
          <Step>
            <StepLabel>Subir archivo Excel</StepLabel>
            <StepContent>
              <Box sx={{ mb: 2 }}>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileSelect}
                  style={{ display: 'none' }}
                />
                <Button
                  variant="contained"
                  startIcon={<UploadIcon />}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isProcessing}
                >
                  Seleccionar archivo Excel
                </Button>
              </Box>
              
              {file && (
                <Alert severity="info" sx={{ mb: 2 }}>
                  Archivo seleccionado: <strong>{file.name}</strong> ({Math.round(file.size / 1024)} KB)
                </Alert>
              )}

              {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  <strong>Error:</strong> {error}
                </Alert>
              )}

              <Box sx={{ display: 'flex', gap: 2 }}>
                <Button
                  variant="contained"
                  onClick={handleProcessFile}
                  disabled={!file || isProcessing}
                >
                  {isProcessing ? 'Procesando...' : 'Procesar archivo'}
                </Button>
                <Button onClick={handleReset}>
                  Cancelar
                </Button>
              </Box>
            </StepContent>
          </Step>

          {/* Paso 2: Revisar datos */}
          <Step>
            <StepLabel>Revisar y validar datos</StepLabel>
            <StepContent>
              {processedData && (
                <Box>
                  {/* Resumen */}
                  <Alert 
                    severity={processedData.errors.length === 0 ? 'success' : 'warning'} 
                    sx={{ mb: 2 }}
                  >
                    <Typography variant="body2">
                      <strong>Resumen del archivo:</strong><br/>
                      • Total de filas en archivo: {processedData.summary.totalRows}<br/>
                      • Filas procesadas: {processedData.summary.processedRows}<br/>
                      • Filas vacías (saltadas): {processedData.summary.emptyRows || 0}<br/>
                      • Filas válidas: {processedData.summary.validRows}<br/>
                      • Filas con errores: {processedData.summary.errorRows}
                    </Typography>
                  </Alert>

                  {/* Seleccionar operación */}
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="h6" gutterBottom>
                      Seleccionar operación:
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 2 }}>
                      <Button
                        variant={operation === 'create' ? 'contained' : 'outlined'}
                        startIcon={<AddIcon />}
                        onClick={() => setOperation('create')}
                      >
                        Crear Funcionarios
                      </Button>
                      <Button
                        variant={operation === 'delete' ? 'contained' : 'outlined'}
                        startIcon={<DeleteIcon />}
                        onClick={() => setOperation('delete')}
                        color="error"
                      >
                        Eliminar Funcionarios
                      </Button>
                    </Box>
                  </Box>

                  {/* Vista previa de datos */}
                  {processedData.officials.length > 0 && (
                    <Box sx={{ mb: 3 }}>
                      <Typography variant="h6" gutterBottom>
                        Vista previa de funcionarios válidos:
                      </Typography>
                      <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 300 }}>
                        <Table size="small" stickyHeader>
                          <TableHead>
                            <TableRow>
                              <TableCell>Nombre</TableCell>
                              <TableCell>Cédula</TableCell>
                              <TableCell>Teléfono</TableCell>
                              <TableCell>Código Tienda</TableCell>
                              <TableCell>Email</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {processedData.officials.slice(0, 10).map((official, index) => (
                              <TableRow key={index}>
                                <TableCell>{official.name}</TableCell>
                                <TableCell>{official.cedula}</TableCell>
                                <TableCell>{official.phone}</TableCell>
                                <TableCell>{official.codigo_tienda}</TableCell>
                                <TableCell>{official.email}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                      {processedData.officials.length > 10 && (
                        <Typography variant="caption" color="text.secondary">
                          Mostrando los primeros 10 de {processedData.officials.length} funcionarios
                        </Typography>
                      )}
                    </Box>
                  )}

                  {/* Errores */}
                  {processedData.errors.length > 0 && (
                    <Box sx={{ mb: 3 }}>
                      <Typography variant="h6" gutterBottom color="error">
                        Errores encontrados:
                      </Typography>
                      <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 200 }}>
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell>Fila</TableCell>
                              <TableCell>Errores</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {processedData.errors.slice(0, 5).map((error, index) => (
                              <TableRow key={index}>
                                <TableCell>{error.rowNumber}</TableCell>
                                <TableCell>
                                  {Object.entries(error.errors).map(([field, message]) => (
                                    <Typography key={field} variant="caption" color="error" display="block">
                                      {field}: {message}
                                    </Typography>
                                  ))}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                      {processedData.errors.length > 5 && (
                        <Typography variant="caption" color="text.secondary">
                          Mostrando los primeros 5 de {processedData.errors.length} errores
                        </Typography>
                      )}
                    </Box>
                  )}

                  <Box sx={{ display: 'flex', gap: 2 }}>
                    <Button
                      variant="contained"
                      onClick={() => setActiveStep(2)}
                      disabled={processedData.officials.length === 0}
                    >
                      Continuar con {processedData.officials.length} funcionarios válidos
                    </Button>
                    <Button onClick={() => setActiveStep(0)}>
                      Volver
                    </Button>
                  </Box>
                </Box>
              )}
            </StepContent>
          </Step>

          {/* Paso 3: Confirmar operación */}
          <Step>
            <StepLabel>Confirmar operación</StepLabel>
            <StepContent>
              <Alert severity="warning" sx={{ mb: 2 }}>
                <Typography variant="body2">
                  <strong>¿Estás seguro de que quieres {operation === 'create' ? 'crear' : 'eliminar'} {processedData?.officials.length} funcionarios?</strong><br/>
                  Esta operación no se puede deshacer.
                </Typography>
              </Alert>

              <Box sx={{ display: 'flex', gap: 2 }}>
                <Button
                  variant="contained"
                  color={operation === 'delete' ? 'error' : 'primary'}
                  onClick={handleExecuteBulkOperation}
                >
                  Sí, {operation === 'create' ? 'crear' : 'eliminar'} funcionarios
                </Button>
                <Button onClick={() => setActiveStep(1)}>
                  Volver
                </Button>
              </Box>
            </StepContent>
          </Step>

          {/* Paso 4: Procesando */}
          <Step>
            <StepLabel>Procesando en lote</StepLabel>
            <StepContent>
              <Box sx={{ mb: 2 }}>
                <Typography variant="h6" gutterBottom>
                  Procesando funcionarios...
                </Typography>
                
                <LinearProgress 
                  variant="determinate" 
                  value={progress.percentage} 
                  sx={{ mb: 2 }}
                />
                
                <Typography variant="body2" color="text.secondary">
                  {progress.current} de {progress.total} funcionarios procesados ({progress.percentage}%)
                </Typography>
                
                {progress.currentOfficial && (
                  <Typography variant="body2" color="primary">
                    Procesando: {progress.currentOfficial}
                  </Typography>
                )}
              </Box>
            </StepContent>
          </Step>
        </Stepper>
      </Paper>

      {/* Diálogo de resultados */}
      <Dialog open={showResults} onClose={handleCloseResults} maxWidth="md" fullWidth>
        <DialogTitle>
          Resultados de la Operación Masiva
        </DialogTitle>
        <DialogContent>
          {results && (
            <Box>
              <Alert 
                severity={results.results.summary.failed === 0 ? 'success' : 'warning'} 
                sx={{ mb: 3 }}
              >
                <Typography variant="h6">
                  {results.message}
                </Typography>
              </Alert>

              {/* Resumen */}
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mb: 3 }}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <SuccessIcon color="success" sx={{ fontSize: 40, mb: 1 }} />
                  <Typography variant="h4" color="success.main">
                    {results.results.summary.successful}
                  </Typography>
                  <Typography variant="body2">
                    Exitosos
                  </Typography>
                </Paper>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <ErrorIcon color="error" sx={{ fontSize: 40, mb: 1 }} />
                  <Typography variant="h4" color="error.main">
                    {results.results.summary.failed}
                  </Typography>
                  <Typography variant="body2">
                    Fallidos
                  </Typography>
                </Paper>
              </Box>

              {/* Errores detallados */}
              {results.results.failed.length > 0 && (
                <Box>
                  <Typography variant="h6" gutterBottom color="error">
                    Errores detallados:
                  </Typography>
                  <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 300 }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Nombre</TableCell>
                          <TableCell>Cédula</TableCell>
                          <TableCell>Error</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {results.results.failed.map((failed, index) => (
                          <TableRow key={index}>
                            <TableCell>{failed.name}</TableCell>
                            <TableCell>{failed.cedula}</TableCell>
                            <TableCell>
                              <Typography variant="caption" color="error">
                                {failed.error}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          {operation === 'create' && successfulOfficials.length > 0 && (
            <Button
              variant="contained"
              color="primary"
              startIcon={<FileDownloadIcon />}
              onClick={handleDownloadCredentials}
              sx={{ mr: 1 }}
            >
              Descargar Credenciales ({successfulOfficials.length})
            </Button>
          )}
          <Button onClick={handleCloseResults}>
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
