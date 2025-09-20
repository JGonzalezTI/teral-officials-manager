import { Box, CircularProgress, Typography } from '@mui/material';

/**
 * Componente de loading personalizado
 */
export const LoadingSpinner = ({ 
  message = 'Cargando...', 
  size = 40, 
  color = 'primary',
  showMessage = true,
  fullScreen = false 
}) => {
  const containerSx = fullScreen ? {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    bgcolor: 'background.default'
  } : {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    py: 4
  };

  return (
    <Box sx={containerSx}>
      <CircularProgress size={size} color={color} />
      {showMessage && (
        <Typography 
          variant="body1" 
          color="text.secondary" 
          sx={{ mt: 2 }}
        >
          {message}
        </Typography>
      )}
    </Box>
  );
};

/**
 * Componente de loading para operaciones específicas
 */
export const OperationLoading = ({ operation = 'Procesando...' }) => (
  <Box sx={{ 
    display: 'flex', 
    alignItems: 'center', 
    justifyContent: 'center',
    py: 2 
  }}>
    <CircularProgress size={20} sx={{ mr: 2 }} />
    <Typography variant="body2" color="text.secondary">
      {operation}
    </Typography>
  </Box>
);

/**
 * Componente de loading para botones
 */
export const ButtonLoading = ({ size = 20, color = 'inherit' }) => (
  <CircularProgress size={size} color={color} />
);
