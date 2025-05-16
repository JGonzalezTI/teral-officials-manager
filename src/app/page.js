'use client';

import { useState, useEffect, useRef } from 'react';
import { getValidYoyoToken, getValidStopToken } from '../services/authService';
import { findStopUser, findYoyoUser, createUser, updateUser, updateUserBranch } from '../services/userService';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import Image from 'next/image';
import { 
  TextField, 
  Box, 
  Typography, 
  CircularProgress, 
  InputAdornment,
  IconButton,
  Button,
  MenuItem,
  Fade,
  Snackbar,
  Alert
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CloseIcon from '@mui/icons-material/Close';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import InfoIcon from '@mui/icons-material/Info';

// Array de contraseñas válidas (6 dígitos, más complejas)
const VALID_PASSWORDS = [
  'Lc@2t5', '7Kp#9q', 'E3$m5Z', 'Vx8&7J', 'T4!p9D',
  'Q2w#E4', 'Z7@x9R', 'M3$n8P', 'B5^k2S', 'H7*d3A',
  'J9!f5N', 'G4@v6Y', 'P2#c7U', 'F6$r3W', 'X5%b8K',
  'D3&z9L', 'S8*m4C', '2Tr!p5', 'N7@j3V', 'W4#g6Y'
];

// Crear un tema personalizado con una familia de tipografías consistente
const theme = createTheme({
  typography: {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    h5: {
      fontWeight: 700,
      fontSize: '1.5rem',
    },
    body1: {
      fontSize: '1rem',
    },
    body2: {
      fontSize: '0.875rem',
    },
    caption: {
      fontSize: '0.75rem',
    },
  },
  palette: {
    primary: {
      main: '#000000',
    },
    error: {
      main: '#000000',
    },
    text: {
      primary: '#000000',
      secondary: '#666666',
    },
  },
  components: {
    MuiTextField: {
      styleOverrides: {
        root: {
          width: '280px',
          '& .MuiOutlinedInput-root': {
            borderRadius: '10px',
            '& fieldset': {
              borderColor: '#ccc',
            },
            '&:hover fieldset': {
              borderColor: '#999',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#333',
            },
          },
          '& .MuiInputBase-input': {
            textAlign: 'left',
            padding: '12px 40px 12px 14px',
            fontSize: '1.25rem',
          },
          '& .MuiInputBase-input::placeholder': {
            fontSize: '1rem',
            opacity: 0.7,
          },
        },
      },
    },
  },
});

// Función para enviar logs a CloudWatch cuando está en producción
const sendLogToCloudWatch = async (eventType, data) => {
  // Solo enviar logs si estamos en producción (Amplify)
  const isProduction = process.env.NODE_ENV === 'production';
  const isAmplify = process.env.NEXT_PUBLIC_AMPLIFY_DEPLOYMENT === 'true';

  if (isProduction && isAmplify) {
    try {
      // Preparar los datos del log
      const logData = {
        timestamp: new Date().toISOString(),
        eventType,
        // Añadir un ID de sesión único para rastrear la sesión completa del usuario
        sessionId: localStorage.getItem('sessionId') || 'unknown-session',
        // Añadir datos específicos del evento
        data,
        // Información del navegador y dispositivo para debugging
        userAgent: navigator.userAgent,
        // Utilizar información de la URL actual
        path: window.location.pathname
      };

      // Enviar a CloudWatch a través de un endpoint específico
      // Este endpoint debe configurarse en Amplify
      await fetch('/api/log', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(logData),
      });
    } catch (error) {
      // Fallar silenciosamente para no interrumpir la UX
      console.error('Error enviando logs:', error);
    }
  } else {
    // En desarrollo, solo mostrar en consola
    console.log(`[LOG ${eventType}]`, data);
  }
};

export default function Home() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [cedula, setCedula] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [tokens, setTokens] = useState({ yoyo: null, stop: null });
  const [loadingTokens, setLoadingTokens] = useState(true);
  const [searchActive, setSearchActive] = useState(false);
  const [searchCompleted, setSearchCompleted] = useState(false);
  const inputRef = useRef(null);
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState('search');
  const [editedUser, setEditedUser] = useState(null);
  const [hasChangedPassword, setHasChangedPassword] = useState(false);
  const [hasChangedOtherFields, setHasChangedOtherFields] = useState(false);
  
  // Estado para el toast
  const [toast, setToast] = useState({
    visible: false,
    message: '',
    type: 'info',
    details: '',
  });
  const toastTimeoutRef = useRef(null);

  // Referencias para el temporizador de inactividad y eventos de actividad
  const inactivityTimeoutRef = useRef(null);
  const INACTIVITY_TIMEOUT = 10 * 60 * 1000; // 10 minutos en milisegundos

  // Generar un ID de sesión único al cargar la aplicación
  useEffect(() => {
    // Crear un ID de sesión único si no existe
    if (!localStorage.getItem('sessionId')) {
      const sessionId = 'session-' + Date.now() + '-' + Math.random().toString(36).substring(2, 10);
      localStorage.setItem('sessionId', sessionId);
    }
  }, []);

  // Función para resetear el temporizador de inactividad
  const resetInactivityTimer = () => {
    // Limpiar el temporizador existente
    if (inactivityTimeoutRef.current) {
      clearTimeout(inactivityTimeoutRef.current);
    }
    
    // Solo establecer un nuevo temporizador si el usuario está autenticado
    if (isAuthenticated) {
      inactivityTimeoutRef.current = setTimeout(() => {
        showToast('Saliendooo....', 'info');
        // Enviar log de cierre de sesión por inactividad
        sendLogToCloudWatch('SESSION_TIMEOUT', { reason: 'inactivity' });
        // Esperar un momento para que el usuario vea el toast antes de cerrar sesión
        setTimeout(() => {
          handleLogout();
        }, 1500);
      }, INACTIVITY_TIMEOUT);
    }
  };

  // Función para cerrar sesión
  const handleLogout = () => {
    // Enviar log de cierre de sesión
    sendLogToCloudWatch('USER_LOGOUT', { 
      method: 'manual', 
      timestamp: new Date().toISOString() 
    });
    
    setIsAuthenticated(false);
    localStorage.removeItem('isAuthenticated');
    // Limpiar el temporizador al cerrar sesión
    if (inactivityTimeoutRef.current) {
      clearTimeout(inactivityTimeoutRef.current);
      inactivityTimeoutRef.current = null;
    }
  };

  // Comprobar si el usuario estaba autenticado al cargar la página
  useEffect(() => {
    const storedAuth = localStorage.getItem('isAuthenticated');
    if (storedAuth === 'true') {
      setIsAuthenticated(true);
      // Registrar inicio de sesión mediante recarga
      sendLogToCloudWatch('SESSION_RESTORED', { 
        method: 'pageReload', 
        timestamp: new Date().toISOString() 
      });
    }
  }, []);

  // Configurar eventos de actividad para resetear el temporizador
  useEffect(() => {
    // Lista de eventos de usuario que consideramos como "actividad"
    const activityEvents = [
      'mousedown', 'mousemove', 'keypress', 
      'scroll', 'touchstart', 'click', 'keydown'
    ];
    
    // Manejador de eventos que resetea el temporizador
    const handleUserActivity = () => {
      resetInactivityTimer();
    };
    
    // Agregar listeners para todos los eventos de actividad
    activityEvents.forEach(eventName => {
      window.addEventListener(eventName, handleUserActivity);
    });
    
    // Iniciar el temporizador
    resetInactivityTimer();
    
    // Limpieza al desmontar
    return () => {
      // Eliminar todos los event listeners
      activityEvents.forEach(eventName => {
        window.removeEventListener(eventName, handleUserActivity);
      });
      
      // Limpiar el temporizador
      if (inactivityTimeoutRef.current) {
        clearTimeout(inactivityTimeoutRef.current);
      }
    };
  }, [isAuthenticated]); // Reconfigurar cuando cambie el estado de autenticación

  // Función para mostrar un toast
  const showToast = (message, type = 'info', details = '') => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }

    setToast({
      visible: true,
      message,
      type,
      details
    });

    toastTimeoutRef.current = setTimeout(() => {
      hideToast();
    }, 3000); // Reducido a 3 segundos para mejor UX
  };

  // Función para ocultar el toast
  const hideToast = () => {
    setToast(prev => ({ ...prev, visible: false }));
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = null;
    }
  };

  const handlePasswordSubmit = async (e) => {
    if (e) e.preventDefault();
    if (isLoading) return;
    setIsLoading(true);
    
    // Enviar log de intento de login
    sendLogToCloudWatch('LOGIN_ATTEMPT', { 
      timestamp: new Date().toISOString(),
      // No enviar la contraseña completa por seguridad
      passwordLength: password.length
    });
    
    await new Promise(resolve => setTimeout(resolve, 800));
    if (VALID_PASSWORDS.includes(password)) {
      // Enviar log de login exitoso
      sendLogToCloudWatch('LOGIN_SUCCESS', { 
        timestamp: new Date().toISOString()
      });
      
      showToast('Empecemos...', 'success');
      // Esperar que se muestre el toast antes de cambiar de página
      setTimeout(() => {
        setIsAuthenticated(true);
        // Guardar el estado de autenticación en localStorage
        localStorage.setItem('isAuthenticated', 'true');
        // Iniciar el temporizador de inactividad
        resetInactivityTimer();
      }, 300);
    } else {
      // Enviar log de login fallido
      sendLogToCloudWatch('LOGIN_FAILED', { 
        timestamp: new Date().toISOString(),
        reason: 'invalid_password'
      });
      
      showToast('Contraseña incorrecta :(', 'error');
    }
    setIsLoading(false);
    setPassword('');
  };

  // Obtener tokens al cargar la página
  useEffect(() => {
    const fetchTokens = async () => {
      try {
        setLoadingTokens(true);
        
        // Primero obtenemos el token de STOP
        const stopToken = await getValidStopToken();
        
        // Luego obtenemos el token de YOYO
        const yoyoToken = await getValidYoyoToken();
        
        setTokens({
          stop: stopToken,
          yoyo: yoyoToken
        });
        
        if (!stopToken || !yoyoToken) {
          setError('Error al obtener tokens de autenticación');
        }
      } catch (error) {
        console.error('Error al obtener tokens:', error);
        setError(`Error al obtener tokens: ${error.message}`);
      } finally {
        setLoadingTokens(false);
      }
    };

    fetchTokens();
  }, []);

  // Limpiar mensajes al cambiar la cédula
  useEffect(() => {
    if (cedula.length > 0) {
      setSearchActive(true);
      setMessage('');
      setError('');
    } else {
      setSearchActive(false);
    }
  }, [cedula]);

  const handleSearch = async (e) => {
    e.preventDefault();
    
    // Validar que la cédula sea un número y no esté vacía
    if (!cedula.trim()) {
      setError('Por favor ingrese un número de cédula');
      return;
    }
    
    if (!/^\d+$/.test(cedula)) {
      setError('La cédula debe contener solo números');
      return;
    }
    
    // Enviar log de búsqueda
    sendLogToCloudWatch('USER_SEARCH', { 
      cedula,
      timestamp: new Date().toISOString()
    });
    
    setLoading(true);
    setError('');
    setMessage('');
    setUser(null); // Reiniciar los datos del usuario
    
    try {
      // Primero buscamos en STOP (más probable que exista)
      const stopUser = await findStopUser(cedula);
      
      if (stopUser) {
        setUser({
          name: stopUser.name || 'Sin nombre',
          company: 'Stop',
          phone: stopUser.phone || 'Sin teléfono',
          password: 'xxxx',
          email: stopUser.email || '',
          role: stopUser.role || '',
          cc: stopUser.cc || '',
          cedula: cedula
        });
        setMessage(`Usuario con cédula ${cedula} encontrado en STOP`);
        console.log('Usuario STOP:', stopUser);
        
        // Enviar log del resultado de búsqueda
        sendLogToCloudWatch('SEARCH_RESULT', { 
          cedula,
          found: true,
          company: 'Stop',
          timestamp: new Date().toISOString()
        });
      } else {
        // Si no existe en STOP, buscamos en YOYO
        const yoyoUser = await findYoyoUser(cedula);
        
        if (yoyoUser) {
          setUser({
            name: yoyoUser.name || 'Sin nombre',
            company: 'Yoyo',
            phone: yoyoUser.phone || 'Sin teléfono',
            password: 'xxxx',
            email: yoyoUser.email || '',
            role: yoyoUser.role || '',
            cc: yoyoUser.cc || '',
            cedula: cedula
          });
          setMessage(`Usuario con cédula ${cedula} encontrado en YOYO`);
          console.log('Usuario YOYO:', yoyoUser);
          
          // Enviar log del resultado de búsqueda
          sendLogToCloudWatch('SEARCH_RESULT', { 
            cedula,
            found: true,
            company: 'Yoyo',
            timestamp: new Date().toISOString()
          });
        } else {
          setMessage(`Usuario con cédula ${cedula} no encontrado en ninguna empresa`);
          
          // Enviar log del resultado de búsqueda
          sendLogToCloudWatch('SEARCH_RESULT', { 
            cedula,
            found: false,
            timestamp: new Date().toISOString()
          });
        }
      }
    } catch (error) {
      console.error('Error al buscar usuario:', error);
      
      // Enviar log de error
      sendLogToCloudWatch('SEARCH_ERROR', { 
        cedula,
        error: error.message,
        timestamp: new Date().toISOString()
      });
      
      // Mostrar toast con mensaje de error
      if (error.message && error.message.includes('sede')) {
        showToast("0___0 no encontramos esa sede para YOYO o STOP. Creala!", "warning");
      } else {
        showToast(":/ ooop! algo pasó. Intenta más tarde.", "error", `Mensaje de error: ${error.message}`);
      }
    } finally {
      setLoading(false);
      setSearchActive(false);
      setSearchCompleted(true);
    }
  };

  // Función para manejar el click en el input después de una búsqueda
  const handleInputClick = () => {
    if (searchCompleted) {
      setCedula('');
      setMessage('');
      setError('');
      setSearchCompleted(false);
    }
  };

  // Función para manejar el focus en el input después de una búsqueda
  const handleInputFocus = () => {
    if (searchCompleted) {
      setCedula('');
      setMessage('');
      setError('');
      setSearchCompleted(false);
    }
  };

  // Función para iniciar la edición de un usuario
  const handleStartEdit = () => {
    setMode('edit');
    console.log('Iniciando edición de usuario:', { 
      usuario: user,
      tieneCedula: !!user.cedula,
      cedula: user.cedula,
      cedula_original: cedula 
    });
    setEditedUser({
      ...user,
      cedula: user.cedula || cedula, // Asegurar que la cédula esté incluida, sino usar la del campo de búsqueda
      password: 'xxxx' // Inicializar la contraseña como xxxx
    });
    setShowPassword(false);
    setHasChangedPassword(false);
    setHasChangedOtherFields(false);
  };

  // Función para iniciar la creación de un usuario
  const handleStartCreate = () => {
    setMode('create');
    setEditedUser({
      name: '',
      company: 'Stop', // Valor predeterminado
      phone: '',
      password: '',
      cc: '',        // Inicializar el código de tienda
      cedula: cedula, // Usar la cédula que se buscó
    });
    setShowPassword(true); // Mostrar campo de contraseña al crear
    setHasChangedPassword(false);
    setHasChangedOtherFields(false);
  };

  // Función para volver al modo búsqueda
  const handleCancel = () => {
    setMode('search');
    setEditedUser(null);
  };

  // Función para manejar cambios en los campos
  const handleFieldChange = (field, value) => {
    const updatedUser = { ...editedUser, [field]: value };
    setEditedUser(updatedUser);
    
    // Verificar si se cambió la contraseña
    if (field === 'password') {
      setHasChangedPassword(true);
    } else {
      // Verificar si se cambió algún otro campo
      if (mode === 'edit') {
        // Detectar si solo se cambió la sede
        if (field === 'cc' && updatedUser.cc !== user.cc) {
          setHasChangedOtherFields(true);
        } else {
          const hasOtherChanges = field === 'name' && updatedUser.name !== user.name ||
                                  field === 'company' && updatedUser.company !== user.company ||
                                  field === 'phone' && updatedUser.phone !== user.phone ||
                                  field === 'cc' && updatedUser.cc !== user.cc;
          setHasChangedOtherFields(hasOtherChanges);
        }
      }
    }
  };

  // Función para guardar los cambios del usuario
  const handleSaveUser = async () => {
    try {
      // Validaciones de campos
      const requiredFields = ['name', 'phone', 'cc', 'cedula'];
      // Para creación, la contraseña es requerida
      if (mode === 'create') {
        requiredFields.push('password');
      }
      
      const missingFields = requiredFields.filter(field => {
        return !editedUser[field] || editedUser[field].trim() === '';
      });
      
      if (missingFields.length > 0) {
        // Mostrar error si faltan campos
        showToast(":/ Todos los campos son obligatorios", "error");
        return;
      }
      
      // Validar que el código de tienda tenga exactamente 3 dígitos
      if (editedUser.cc.toString().length !== 3) {
        showToast("0___0 El código de tienda debe tener exactamente 3 dígitos", "warning");
        return;
      }
      
      // Mostrar feedback visual de carga
      setLoading(true);
      
      // Preparar datos para la API
      const userData = {
        name: editedUser.name,
        phone: editedUser.phone,
        cedula: editedUser.cedula,
        cc: editedUser.cc
      };
      
      // Solo añadir la contraseña si no es 'xxxx' y no está vacía
      if (mode === 'create' || (editedUser.password !== 'xxxx' && editedUser.password.trim() !== '')) {
        userData.password = editedUser.password;
        console.log('✅ Se enviará nueva contraseña:', userData.password);
      }

      // Enviar log de intento de guardado
      sendLogToCloudWatch('SAVE_USER_ATTEMPT', { 
        mode: mode,
        userData: {
          ...userData,
          password: userData.password ? '***REDACTED***' : 'NO CHANGE'
        },
        timestamp: new Date().toISOString()
      });
      
      if (mode === 'edit') {
        // Detectar si solo cambió el código de sede (cc)
        const onlyBranchChanged = 
          editedUser.name === user.name && 
          editedUser.phone === user.phone && 
          editedUser.company === user.company &&
          editedUser.cc !== user.cc &&
          editedUser.password === 'xxxx'; // No se cambió la contraseña
        
        if (onlyBranchChanged) {
          // Usar el método específico para actualizar solo la sede
          console.log('Actualizando solo la sede del usuario:', {
            cedula: editedUser.cedula,
            nuevaSede: editedUser.cc,
            empresa: editedUser.company
          });
          
          const response = await updateUserBranch(
            editedUser.cedula,
            editedUser.cc,
            editedUser.company
          );
          
          setUser({
            ...editedUser,
            password: 'xxxx'
          });
          
          setMessage(`Sede del usuario ${editedUser.name} actualizada correctamente`);
          showToast("10/10 Sede actualizada con éxito", "success");
          
          // Enviar log de edición exitosa
          sendLogToCloudWatch('USER_UPDATED', { 
            cedula: editedUser.cedula,
            company: editedUser.company,
            changedFields: {
              name: user.name !== editedUser.name,
              phone: user.phone !== editedUser.phone,
              cc: user.cc !== editedUser.cc,
              password: editedUser.password !== 'xxxx'
            },
            timestamp: new Date().toISOString()
          });
        } else {
          // Lógica para actualizar usuario existente (todos los campos)
          console.log('Guardando usuario editado:', userData);
          
          const response = await updateUser(userData, editedUser.company);
          
          setUser({
            ...editedUser,
            password: 'xxxx' // Restaurar la visualización de la contraseña
          });
          
          setMessage(`Usuario ${editedUser.name} actualizado correctamente`);
          showToast("10/10 Usuario actualizado con éxito", "success");
          
          // Enviar log de edición exitosa
          sendLogToCloudWatch('USER_UPDATED', { 
            cedula: editedUser.cedula,
            company: editedUser.company,
            changedFields: {
              name: user.name !== editedUser.name,
              phone: user.phone !== editedUser.phone,
              cc: user.cc !== editedUser.cc,
              password: editedUser.password !== 'xxxx'
            },
            timestamp: new Date().toISOString()
          });
        }
      } else {
        // Lógica para crear nuevo usuario
        console.log('Creando nuevo usuario:', userData);
        
        const response = await createUser(userData, editedUser.company);
        
        setUser({
          ...editedUser,
          password: 'xxxx' // Restaurar la visualización de la contraseña
        });
        
        setMessage(`Usuario ${editedUser.name} creado correctamente`);
        showToast("10/10 Usuario creado con éxito", "success");
        
        // Enviar log de creación exitosa
        sendLogToCloudWatch('USER_CREATED', { 
          cedula: editedUser.cedula,
          company: editedUser.company,
          timestamp: new Date().toISOString()
        });
      }
      
      setMode('search'); // Volver al modo de búsqueda
      setEditedUser(null);
    } catch (error) {
      console.error('Error al guardar/crear usuario:', error);
      
      // Enviar log de error
      sendLogToCloudWatch('SAVE_USER_ERROR', { 
        mode: mode,
        cedula: editedUser?.cedula,
        error: error.message,
        timestamp: new Date().toISOString()
      });
      
      // Mostrar toast con mensaje de error
      if (error.message && error.message.includes('tienda') || error.message.includes('código')) {
        showToast("0___0 no encontramos esa sede para YOYO o STOP. Creala!", "warning");
      } else if (error.message && error.message.includes('contraseña')) {
        showToast(":( no reconocemos esa contraseña", "error");
      } else {
        showToast(":/ ooop! algo pasó. Intenta más tarde.", "error", `Mensaje de error: ${error.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  // Función para manejar cuando se hace focus en el campo de contraseña
  const handlePasswordFocus = () => {
    setShowPassword(true);
    if (mode === 'edit' && editedUser.password === 'xxxx') {
      // Limpiar la contraseña al hacer focus
      handleFieldChange('password', '');
    }
  };

  // Componente de botón de ayuda compartido para ambas vistas
  const HelpButton = () => (
    <Box
      component="button"
      sx={{
        position: 'absolute',
        top: 16,
        right: 16,
        color: 'text.secondary',
        fontSize: '0.85rem',
        minWidth: 'unset',
        padding: '8px 12px',
        background: 'none',
        border: 'none',
        borderRadius: '4px',
        zIndex: 1000, // Asegurar que esté siempre por encima
        cursor: 'pointer',
        transition: 'all 0.2s',
        '&:hover': {
          background: 'rgba(0,0,0,0.05)',
          color: 'text.primary'
        }
      }}
    >
      ⓘ ayuda
    </Box>
  );

  if (!isAuthenticated) {
    return (
      <ThemeProvider theme={theme}>
        <Fade in={true} timeout={500}>
          <Box
            sx={{
              minHeight: '100vh',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              p: 3
            }}
          >
            {/* Usar el componente HelpButton en lugar de duplicar el código */}
            <HelpButton />

            {/* Logo único centrado */}
            <Box sx={{ 
              display: 'flex', 
              justifyContent: 'center', 
              mb: 3,
              width: '100%',
              maxWidth: 340,
              marginLeft: 'auto',
              marginRight: 'auto'
            }}>
              <img 
                src="/images/stop-yoyo-negro.png" 
                alt="Logos STOP YOYO" 
                style={{ 
                  width: '100%', 
                  height: 'auto', 
                  objectFit: 'contain',
                  maxHeight: '60px'
                }} 
              />
            </Box>

            {/* Input contraseña */}
            <form onSubmit={handlePasswordSubmit} style={{ width: '100%', maxWidth: 270 }} autoComplete="off">
              <Box sx={{ position: 'relative', width: '100%' }}>
                <TextField
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingrese contraseña"
                  type={showPassword ? 'text' : 'password'}
                  onFocus={() => setPassword('')}
                  fullWidth
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setShowPassword(!showPassword)}
                          edge="end"
                          tabIndex={-1}
                          size="small"
                        >
                          {showPassword ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    mb: 0.5,
                    background: '#fff',
                    borderRadius: '12px',
                    fontSize: '1.1rem'
                  }}
                  inputProps={{ style: { fontSize: '1.1rem' } }}
                />
              </Box>
              {/* Botón "→ ingresar" alineado a la derecha debajo del input */}
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  mt: 0.5,
                  mb: 1,
                  width: '100%',
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  userSelect: 'none',
                  fontSize: '0.85rem',
                  color: '#666',
                  opacity: isLoading ? 0.5 : 1,
                  fontWeight: 400,
                  position: 'relative',
                  right: '2px'
                }}
                onClick={!isLoading ? handlePasswordSubmit : undefined}
                tabIndex={0}
                role="button"
              >
                {isLoading ? <CircularProgress size={14} color="inherit" /> : '→ ingresar'}
              </Box>
            </form>

            {/* Mensaje de bienvenida */}
            <Box sx={{ textAlign: 'center', mt: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 0.2 }}>
                Bienvenido(a)
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Crea y edita los usuarios de la app web de LeanCore y Stop
              </Typography>
            </Box>

            {/* Toast - cambiar posición a arriba y estilo a blanco y negro */}
            <Snackbar
              open={toast.visible}
              autoHideDuration={3000}
              onClose={hideToast}
              anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            >
              <Alert 
                onClose={hideToast} 
                severity={toast.type}
                sx={{ 
                  width: '100%',
                  backgroundColor: 'white',
                  color: 'black',
                  border: '1px solid #e0e0e0',
                  borderRadius: '4px',
                  boxShadow: 'none',
                  '& .MuiAlert-icon': {
                    color: 'black'
                  }
                }}
              >
                {toast.message}
              </Alert>
            </Snackbar>
          </Box>
        </Fade>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <Fade in={true} timeout={500}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'flex-start',
            minHeight: '100vh',
            bgcolor: 'white',
            px: 2,
            pt: '15vh',
            position: 'relative', // Para posicionar el botón de ayuda
          }}
        >
          {/* Añadir el botón de ayuda también en la vista principal */}
          <HelpButton />
          
          {/* Botón para cerrar sesión */}
          <Box
            component="button"
            onClick={handleLogout}
            sx={{
              position: 'absolute',
              top: 16,
              left: 16,
              color: 'text.secondary',
              fontSize: '0.85rem',
              minWidth: 'unset',
              padding: '8px 12px',
              background: 'none',
              border: 'none',
              borderRadius: '4px',
              zIndex: 1000,
              cursor: 'pointer',
              transition: 'all 0.2s',
              '&:hover': {
                background: 'rgba(0,0,0,0.05)',
                color: 'text.primary'
              }
            }}
          >
            ← salir
          </Box>
          
          {loadingTokens ? (
            <Box sx={{ textAlign: 'center' }}>
              <CircularProgress size={28} sx={{ mb: 2, color: 'black' }} />
              <Typography variant="body2" color="text.secondary">
                Cargando...
              </Typography>
            </Box>
          ) : tokens.stop && tokens.yoyo ? (
            <Box sx={{ textAlign: 'center', width: '100%', maxWidth: '500px' }}>
              {/* Logos siempre visibles */}
              <Box 
                sx={{ 
                  display: 'flex', 
                  justifyContent: 'center', 
                  alignItems: 'center',
                  width: '50%',
                  maxWidth: '250px',
                  marginLeft: 'auto',
                  marginRight: 'auto',
                  marginBottom: '1.5rem',
                }}
              >
                <img 
                  src="/images/stop-yoyo-negro.png" 
                  alt="Logos STOP YOYO" 
                  style={{ 
                    width: '100%',
                    height: 'auto',
                  }} 
                />
              </Box>
              
              {/* Título para modo edición/creación */}
              {mode !== 'search' && (
                <Typography 
                  variant="h5" 
                  sx={{ 
                    fontWeight: 'bold', 
                    mb: 4,
                    textAlign: 'center'
                  }}
                >
                  {mode === 'edit' ? 'Editar usuario' : 'Crear usuario'}
                </Typography>
              )}
              
              {/* En modo búsqueda, mostrar el buscador */}
              {mode === 'search' && (
                <Box component="form" onSubmit={handleSearch} sx={{ mb: 2 }}>
                  <TextField
                    id="cedula"
                    placeholder="Ingrese cédula"
                    value={cedula}
                    onChange={(e) => setCedula(e.target.value.replace(/\D/g, ''))}
                    onKeyDown={(e) => e.key === 'Enter' && cedula.trim() && !loading && handleSearch(e)}
                    onClick={handleInputClick}
                    onFocus={handleInputFocus}
                    disabled={loading}
                    autoComplete="off"
                    autoFocus
                    inputRef={inputRef}
                    inputProps={{
                      inputMode: 'numeric',
                      pattern: '[0-9]*',
                      style: {
                        paddingLeft: '14px',
                        paddingRight: '14px',
                      }
                    }}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment 
                          position="end"
                          sx={{
                            position: 'absolute',
                            right: '14px',
                            paddingRight: 0,
                            marginRight: 0,
                          }}
                        >
                          <IconButton
                            edge="end"
                            onClick={handleSearch}
                            disabled={loading || !cedula.trim()}
                            sx={{
                              bgcolor: 'black',
                              color: 'white',
                              width: 28,
                              height: 28,
                              '&:hover': {
                                bgcolor: 'rgba(0, 0, 0, 0.9)',
                              },
                              '&.Mui-disabled': {
                                bgcolor: 'rgba(0, 0, 0, 0.3)',
                              },
                              borderRadius: '50%',
                              margin: 0,
                              padding: 0,
                            }}
                          >
                            {loading ? (
                              <CircularProgress size={14} sx={{ color: 'white' }} />
                            ) : (
                              <ArrowForwardIcon sx={{ fontSize: 16 }} />
                            )}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                    variant="outlined"
                  />
                </Box>
              )}
              
              {/* Mensajes solo en modo búsqueda */}
              {mode === 'search' && !message && !error && !searchActive && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  Solo para usuarios de la app web
                </Typography>
              )}
              
              {/* Error siempre visible */}
              {error && (
                <Typography 
                  variant="body2" 
                  sx={{ 
                    mt: 2, 
                    fontStyle: 'italic', 
                    color: 'text.primary',
                    textAlign: 'center'
                  }}
                >
                  {error}
                </Typography>
              )}
              
              {/* Detalles del usuario en modo búsqueda */}
              {mode === 'search' && message && !searchActive && (
                <Box sx={{ width: '100%', textAlign: 'left', mt: 2 }}>
                  {user ? (
                    // Si tenemos datos de usuario, mostrar sus detalles
                    <Box sx={{ width: '100%', pt: 2 }}>
                      <Box sx={{ mb: 3 }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                          Nombre
                        </Typography>
                        <Typography variant="body1" sx={{ borderBottom: '1px solid #ccc', pb: 0.5 }}>
                          {user.name}
                        </Typography>
                      </Box>
                      
                      <Box sx={{ mb: 3 }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                          Empresa
                        </Typography>
                        <Typography variant="body1" sx={{ borderBottom: '1px solid #ccc', pb: 0.5 }}>
                          {user.company}
                        </Typography>
                      </Box>
                      
                      <Box sx={{ mb: 3 }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                          Celular
                        </Typography>
                        <Typography variant="body1" sx={{ borderBottom: '1px solid #ccc', pb: 0.5 }}>
                          {user.phone}
                        </Typography>
                      </Box>
                      
                      <Box sx={{ mb: 3 }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                          Código Tienda
                        </Typography>
                        <Typography variant="body1" sx={{ borderBottom: '1px solid #ccc', pb: 0.5 }}>
                          {user.cc || 'Sin código'}
                        </Typography>
                      </Box>
                      
                      <Box sx={{ mb: 3 }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                          Contraseña
                        </Typography>
                        <Typography variant="body1" sx={{ borderBottom: '1px solid #ccc', pb: 0.5 }}>
                          {user.password}
                        </Typography>
                      </Box>
                      
                      <Box sx={{ textAlign: 'right', mt: 4 }}>
                        <Box 
                          component="button"
                          onClick={handleStartEdit}
                          sx={{ 
                            display: 'inline-block',
                            color: 'text.primary',
                            cursor: 'pointer',
                            padding: '8px 12px',
                            background: 'none',
                            border: 'none',
                            borderRadius: '4px',
                            fontSize: 'inherit',
                            fontFamily: 'inherit',
                            textAlign: 'center',
                            transition: 'all 0.2s',
                            '&:hover': {
                              background: 'rgba(0,0,0,0.05)'
                            }
                          }}
                        >
                          /editar
                        </Box>
                      </Box>
                    </Box>
                  ) : (
                    <Box sx={{ width: '100%', textAlign: 'center' }}>
                      <Typography 
                        variant="body2" 
                        color="text.primary"
                      >
                        {message}
                      </Typography>
                      
                      {message.includes('no encontrado') && (
                        <Box sx={{ mt: 3 }}>
                          <Box 
                            component="button"
                            onClick={handleStartCreate}
                            sx={{ 
                              display: 'inline-block',
                              color: 'text.primary',
                              cursor: 'pointer',
                              padding: '8px 12px',
                              background: 'none',
                              border: 'none',
                              borderRadius: '4px',
                              fontSize: 'inherit',
                              fontFamily: 'inherit',
                              textAlign: 'center',
                              transition: 'all 0.2s',
                              '&:hover': {
                                background: 'rgba(0,0,0,0.05)'
                              }
                            }}
                          >
                            +crear usuario
                          </Box>
                        </Box>
                      )}
                    </Box>
                  )}
                </Box>
              )}
              
              {/* Formulario de edición/creación */}
              {(mode === 'edit' || mode === 'create') && editedUser && (
                <Box 
                  component="form" 
                  sx={{ width: '100%', textAlign: 'left' }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!loading) {
                      handleSaveUser();
                    }
                  }}
                >
                  {/* Botón de submit oculto para permitir envío con Enter */}
                  <button type="submit" style={{ display: 'none' }} />

                  {/* Cédula (mostrada en ambos modos, pero no editable) */}
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                      Cédula
                    </Typography>
                    <Typography variant="body1" sx={{ borderBottom: '1px solid #ccc', pb: 0.5 }}>
                      {editedUser.cedula}
                    </Typography>
                  </Box>
                  
                  {/* Nombre */}
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                      Nombre
                    </Typography>
                    <input 
                      value={editedUser.name}
                      onChange={(e) => handleFieldChange('name', e.target.value)}
                      style={{ 
                        width: '100%', 
                        borderTop: 'none',
                        borderLeft: 'none',
                        borderRight: 'none',
                        borderBottom: '1px solid #ccc',
                        padding: '0 0 4px 0',
                        fontSize: '1rem',
                        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                        outline: 'none'
                      }}
                    />
                  </Box>
                  
                  {/* Empresa */}
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                      Empresa
                    </Typography>
                    <select
                      value={editedUser.company}
                      onChange={(e) => handleFieldChange('company', e.target.value)}
                      style={{ 
                        width: '100%', 
                        borderTop: 'none',
                        borderLeft: 'none',
                        borderRight: 'none',
                        borderBottom: '1px solid #ccc',
                        padding: '0 0 4px 0',
                        fontSize: '1rem',
                        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                        outline: 'none',
                        background: 'white',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="Stop">Stop</option>
                      <option value="Yoyo">Yoyo</option>
                    </select>
                  </Box>
                  
                  {/* Celular */}
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                      Celular
                    </Typography>
                    <Box sx={{ 
                      display: 'flex', 
                      alignItems: 'center',
                      borderBottom: '1px solid #ccc'
                    }}>
                      <Typography 
                        variant="body1" 
                        sx={{ 
                          color: 'text.secondary',
                          mr: 0.5,
                          py: '0 0 4px 0',
                        }}
                      >
                        +57
                      </Typography>
                      <input 
                        value={editedUser.phone.startsWith('+57') 
                          ? editedUser.phone.substring(3) // Si ya tiene +57, quitar ese prefijo
                          : editedUser.phone.startsWith('+') 
                            ? editedUser.phone.substring(1) // Si tiene otro prefijo, quitar el +
                            : editedUser.phone // Si no tiene prefijo, usar tal cual
                        }
                        onChange={(e) => {
                          // Solo permitimos números y validamos el input
                          const rawValue = e.target.value.replace(/[^\d]/g, ''); // Solo dígitos
                          handleFieldChange('phone', rawValue); // Guardamos sin el prefijo +57
                        }}
                        placeholder="Número sin prefijo"
                        style={{ 
                          flexGrow: 1,
                          border: 'none',
                          padding: '0 0 4px 0',
                          fontSize: '1rem',
                          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                          outline: 'none'
                        }}
                      />
                    </Box>
                    <Typography 
                      variant="caption" 
                      sx={{ 
                        color: 'text.secondary', 
                        display: 'block', 
                        mt: 0.5,
                        fontSize: '0.7rem'
                      }}
                    >
                      El prefijo +57 se añadirá automáticamente
                    </Typography>
                  </Box>
                  
                  {/* Código Tienda */}
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                      Código Tienda
                    </Typography>
                    <input 
                      value={editedUser.cc || ''}
                      onChange={(e) => handleFieldChange('cc', e.target.value)}
                      style={{ 
                        width: '100%', 
                        borderTop: 'none',
                        borderLeft: 'none',
                        borderRight: 'none',
                        borderBottom: '1px solid #ccc',
                        padding: '0 0 4px 0',
                        fontSize: '1rem',
                        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                        outline: 'none'
                      }}
                    />
                  </Box>
                  
                  {/* Contraseña */}
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                      Contraseña
                    </Typography>
                    <input 
                      type={showPassword || mode === 'create' ? 'text' : 'password'}
                      value={mode === 'edit' && !showPassword ? 'xxxx' : editedUser.password}
                      onChange={(e) => handleFieldChange('password', e.target.value)}
                      onFocus={handlePasswordFocus}
                      style={{ 
                        width: '100%', 
                        borderTop: 'none',
                        borderLeft: 'none',
                        borderRight: 'none',
                        borderBottom: '1px solid #ccc',
                        padding: '0 0 4px 0',
                        fontSize: '1rem',
                        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                        outline: 'none'
                      }}
                    />
                  </Box>
                  
                  {/* Botones de acción */}
                  <Box sx={{ textAlign: 'right', mt: 4, display: 'flex', justifyContent: 'flex-end', gap: 3 }}>
                    <Box 
                      component="button"
                      onClick={handleCancel}
                      sx={{ 
                        display: 'inline-block',
                        color: 'text.secondary',
                        cursor: 'pointer',
                        padding: '8px 12px',
                        background: 'none',
                        border: 'none',
                        borderRadius: '4px',
                        fontSize: 'inherit',
                        fontFamily: 'inherit',
                        textAlign: 'center',
                        transition: 'all 0.2s',
                        '&:hover': {
                          background: 'rgba(0,0,0,0.05)'
                        }
                      }}
                    >
                      cancelar
                    </Box>
                    
                    {mode === 'edit' ? (
                      <Box
                        component="button"
                        type="submit"
                        onClick={(e) => {
                          e.preventDefault();
                          if (!loading) {
                            handleSaveUser();
                          }
                        }}
                        sx={{ 
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: loading ? 'text.disabled' : 'text.primary',
                          cursor: loading ? 'default' : 'pointer',
                          padding: '8px 12px',
                          background: 'none',
                          border: 'none', 
                          borderRadius: '4px',
                          fontSize: 'inherit',
                          fontFamily: 'inherit',
                          textAlign: 'center',
                          transition: 'all 0.2s',
                          '&:hover': !loading ? {
                            background: 'rgba(0,0,0,0.05)'
                          } : {}
                        }}
                      >
                        {loading ? (
                          <>
                            <CircularProgress size={14} sx={{ mr: 1, color: 'text.disabled' }} />
                            guardando...
                          </>
                        ) : (
                          hasChangedPassword && !hasChangedOtherFields 
                            ? '* cambiar contraseña' 
                            : '↓ guardar'
                        )}
                      </Box>
                    ) : (
                      <Box
                        component="button"
                        type="submit"
                        onClick={(e) => {
                          e.preventDefault();
                          if (!loading) {
                            handleSaveUser();
                          }
                        }}
                        sx={{ 
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: loading ? 'text.disabled' : 'text.primary',
                          cursor: loading ? 'default' : 'pointer',
                          padding: '8px 12px',
                          background: 'none',
                          border: 'none',
                          borderRadius: '4px',
                          fontSize: 'inherit',
                          fontFamily: 'inherit',
                          textAlign: 'center',
                          transition: 'all 0.2s',
                          '&:hover': !loading ? {
                            background: 'rgba(0,0,0,0.05)'
                          } : {}
                        }}
                      >
                        {loading ? (
                          <>
                            <CircularProgress size={14} sx={{ mr: 1, color: 'text.disabled' }} />
                            creando...
                          </>
                        ) : (
                          '@ crear'
                        )}
                      </Box>
                    )}
                  </Box>
                </Box>
              )}
            </Box>
          ) : (
            <Typography 
              variant="body2" 
              sx={{ 
                textAlign: 'center', 
                fontStyle: 'italic'
              }}
            >
              {error || 'No se pudieron obtener los tokens de autenticación. Por favor recargue la página.'}
            </Typography>
          )}
        </Box>
      </Fade>
      
      {/* Toast que aparece en la parte superior */}
      <Snackbar
        open={toast.visible}
        autoHideDuration={3000}
        onClose={hideToast}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert 
          onClose={hideToast} 
          severity={toast.type}
          sx={{ 
            width: '100%',
            backgroundColor: 'white',
            color: 'black',
            border: '1px solid #e0e0e0',
            borderRadius: '4px',
            boxShadow: 'none',
            '& .MuiAlert-icon': {
              color: 'black'
            }
          }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </ThemeProvider>
  );
} 