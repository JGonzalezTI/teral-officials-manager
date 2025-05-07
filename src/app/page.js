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
  MenuItem
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CloseIcon from '@mui/icons-material/Close';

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

export default function Home() {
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
  const [mode, setMode] = useState('search'); // 'search', 'edit', 'create'
  const [editedUser, setEditedUser] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [hasChangedPassword, setHasChangedPassword] = useState(false);
  const [hasChangedOtherFields, setHasChangedOtherFields] = useState(false);
  // Estado para el toast
  const [toast, setToast] = useState({
    visible: false,
    message: '',
    type: 'info', // 'info', 'error', 'warning', 'success'
    details: '', // Para mensajes de error adicionales
  });
  const toastTimeoutRef = useRef(null);

  // Función para mostrar un toast
  const showToast = (message, type = 'info', details = '') => {
    // Limpiar cualquier timeout existente
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }

    setToast({
      visible: true,
      message,
      type,
      details
    });

    // Configurar un timeout para ocultar el toast después de 15 segundos
    toastTimeoutRef.current = setTimeout(() => {
      hideToast();
    }, 15000);
  };

  // Función para ocultar el toast
  const hideToast = () => {
    setToast(prev => ({ ...prev, visible: false }));
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = null;
    }
  };

  // Limpiar el timeout cuando el componente se desmonte
  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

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
        } else {
          setMessage(`Usuario con cédula ${cedula} no encontrado en ninguna empresa`);
        }
      }
    } catch (error) {
      console.error('Error al buscar usuario:', error);
      setError(`Error al buscar usuario: ${error.message}`);
      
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
      const requiredFields = ['name', 'phone', 'cc', 'password', 'cedula'];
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
        cedula: editedUser.cedula, // Usar la cédula del editedUser (ya no es necesario extraerla del user original)
        cc: editedUser.cc,
        password: editedUser.password === 'xxxx' ? '' : editedUser.password // Si no se cambió la contraseña, no enviarla
      };
      
      // Validar si se está intentando editar un usuario sin cambiar la contraseña
      if (mode === 'edit' && userData.password === '') {
        showToast(":/ Debes establecer una nueva contraseña", "error");
        setLoading(false);
        return;
      }
      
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
      }
      
      setMode('search'); // Volver al modo de búsqueda
      setEditedUser(null);
    } catch (error) {
      console.error('Error al guardar/crear usuario:', error);
      setError(`Error: ${error.message}`);
      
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

  return (
    <ThemeProvider theme={theme}>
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
        }}
      >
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
                      <Typography 
                        variant="body2" 
                        sx={{ 
                          display: 'inline-block',
                          color: 'text.primary',
                          cursor: 'pointer'
                        }}
                        onClick={handleStartEdit}
                      >
                        /editar
                      </Typography>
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
                        <Typography 
                          variant="body2" 
                          sx={{ 
                            display: 'inline-block',
                            color: 'text.primary',
                            cursor: 'pointer'
                          }}
                          onClick={handleStartCreate}
                        >
                          +crear usuario
                        </Typography>
                      </Box>
                    )}
                  </Box>
                )}
              </Box>
            )}
            
            {/* Formulario de edición/creación */}
            {(mode === 'edit' || mode === 'create') && editedUser && (
              <Box sx={{ width: '100%', textAlign: 'left' }}>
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
                  <input 
                    value={editedUser.phone}
                    onChange={(e) => handleFieldChange('phone', e.target.value)}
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
                  <Typography 
                    variant="body2" 
                    sx={{ 
                      display: 'inline-block',
                      color: 'text.secondary',
                      cursor: 'pointer'
                    }}
                    onClick={handleCancel}
                  >
                    cancelar
                  </Typography>
                  
                  {mode === 'edit' ? (
                    <Typography
                      variant="body2" 
                      sx={{ 
                        display: 'inline-block',
                        color: loading ? 'text.disabled' : 'text.primary',
                        cursor: loading ? 'default' : 'pointer',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                      onClick={!loading ? handleSaveUser : undefined}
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
                    </Typography>
                  ) : (
                    <Typography
                      variant="body2" 
                      sx={{ 
                        display: 'inline-block',
                        color: loading ? 'text.disabled' : 'text.primary',
                        cursor: loading ? 'default' : 'pointer',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                      onClick={!loading ? handleSaveUser : undefined}
                    >
                      {loading ? (
                        <>
                          <CircularProgress size={14} sx={{ mr: 1, color: 'text.disabled' }} />
                          creando...
                        </>
                      ) : (
                        '@ crear'
                      )}
                    </Typography>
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
      
      {/* Botón provisional para mostrar toast de éxito */}
      <Box 
        sx={{ 
          position: 'fixed', 
          bottom: '10px', 
          right: '10px',
          zIndex: 9000
        }}
      >
        <Typography
          variant="body2"
          onClick={() => toast.visible ? hideToast() : showToast("10/10 Creaste el usuario con éxito", "success")}
          sx={{
            cursor: 'pointer',
            fontSize: '0.8rem',
            color: '#666',
            padding: '8px 12px',
            border: '1px solid #ccc',
            borderRadius: '4px',
            backgroundColor: 'white',
            '&:hover': {
              backgroundColor: '#f5f5f5'
            }
          }}
        >
          {toast.visible ? 'Cerrar toast' : 'Mostrar toast de éxito'}
        </Typography>
      </Box>
      
      {/* Toast Notification */}
      {toast.visible && (
        <Box
          sx={{
            position: 'fixed',
            top: '20px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 9999,
            backgroundColor: 'white',
            borderRadius: '4px',
            boxShadow: 'none',
            minWidth: '250px',
            maxWidth: '90%',
            padding: '16px',
            border: '1px solid #e0e0e0',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
            <Typography 
              variant="body1" 
              sx={{ 
                fontWeight: 'normal',
                color: 'black'
              }}
            >
              {toast.message}
            </Typography>
            <IconButton 
              size="small" 
              onClick={hideToast}
              sx={{ 
                padding: 0, 
                marginLeft: 1,
                marginTop: '-4px',
                '&:hover': { backgroundColor: 'transparent' } 
              }}
            >
              <CloseIcon sx={{ fontSize: 18, color: '#999' }} />
            </IconButton>
          </Box>
          
          {toast.details && (
            <Typography 
              variant="body2" 
              sx={{ 
                color: '#666',
                fontSize: '0.8rem',
                mt: 1
              }}
            >
              {toast.details}
            </Typography>
          )}
        </Box>
      )}
    </ThemeProvider>
  );
} 