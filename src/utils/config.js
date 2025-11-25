/**
 * Configuración del sistema de gestión de funcionarios
 */

// URLs de la API
export const API_CONFIG = {
  // URL base de la API (puede ser configurada via variable de entorno)
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.fintech-middleware.leancore.co',
  
  // Endpoints disponibles
  endpoints: {
    createOfficial: '/add-app-official-account',
    updatePassword: '/change-custom-password',
    deleteOfficial: '/delete-app-official-account', // Preparado para cuando esté disponible
    listOfficials: '/list-app-officials', // Preparado para cuando esté disponible
    updateOfficial: '/update-app-official-account' // Preparado para cuando esté disponible
  },
  
  // Timeout para las peticiones (en milisegundos)
  timeout: 10000
};

// Configuración de autenticación OAuth2
export const AUTH_CONFIG = {
  // URL base del servidor de autenticación (SOLO variables privadas del servidor)
  baseURL: process.env.AUTH_URL || 'https://auth.leancore.co',
  
  // Endpoints de autenticación
  endpoints: {
    token: '/oauth2/token'
  },
  
  // Credenciales OAuth2 (SOLO variables privadas del servidor - NUNCA NEXT_PUBLIC)
  credentials: {
    clientId: process.env.USER_SUP_ADMIN || 'your_client_id',
    clientSecret: process.env.KEY_SUP_ADMIN || 'your_client_secret'
  },
  
  // Timeout para peticiones de autenticación
  timeout: 10000
};

// IDs de las entidades financieras
export const FINANCIAL_ENTITIES = {
  STOP: 'f0f6b280-b6f8-4b2c-ba3c-0ead0c15590e',
  YOYO: '713bf1d6-9e5d-4b48-b211-7bc5ec736130'
};

// Configuración de la aplicación
export const APP_CONFIG = {
  // Duración de la sesión en milisegundos (24 horas)
  sessionDuration: 24 * 60 * 60 * 1000,
  
  // Tiempo de inactividad antes de cerrar sesión (30 minutos)
  inactivityTimeout: 30 * 60 * 1000,
  
  // Intervalo para verificar la sesión (1 minuto)
  sessionCheckInterval: 60 * 1000,
  
  // Configuración de notificaciones
  notifications: {
    defaultDuration: 6000, // 6 segundos
    successDuration: 4000, // 4 segundos
    errorDuration: 8000, // 8 segundos
  },
  
  // Configuración de paginación
  pagination: {
    defaultPageSize: 10,
    pageSizeOptions: [5, 10, 25, 50]
  },
  
  // Configuración de validaciones
  validation: {
    name: {
      minLength: 2,
      maxLength: 100
    },
    cedula: {
      minLength: 6,
      maxLength: 12
    },
    phone: {
      length: 10 // Sin contar el +57
    },
    branchOffice: {
      length: 3
    },
    password: {
      minLength: 6,
      maxLength: 50
    }
  }
};

// Configuración de la convención de emails
export const EMAIL_CONFIG = {
  domain: '@stopyoyo.com.co',
  
  /**
   * Genera un email basado en la cédula
   * @param {string} cedula - Número de cédula (puede incluir sufijos _0 o _1)
   * @returns {string} - Email generado
   */
  generateEmail: (cedula) => {
    if (!cedula) return '';
    // Mantener el sufijo si existe (_0 o _1) ya que es parte de la identidad del funcionario
    const cleanCedula = cedula.replace(/[^0-9_]/g, '');
    return `${cleanCedula}@stopyoyo.com.co`;
  }
};

// Configuración de formato de teléfonos
export const PHONE_CONFIG = {
  defaultCountryCode: '+57',
  
  /**
   * Formatea un número de teléfono
   * @param {string} phone - Número de teléfono
   * @returns {string} - Teléfono formateado
   */
  formatPhone: (phone) => {
    if (!phone) return '';
    
    // Remover espacios y caracteres especiales
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    
    // Si ya tiene +57, devolverlo tal como está
    if (cleanPhone.startsWith('+57')) {
      return cleanPhone;
    }
    
    // Si tiene + pero no +57, reemplazar
    if (cleanPhone.startsWith('+')) {
      return '+57' + cleanPhone.substring(1);
    }
    
    // Si no tiene prefijo, agregar +57
    return '+57' + cleanPhone;
  },
  
  /**
   * Formatea un teléfono para mostrar
   * @param {string} phone - Teléfono a formatear
   * @returns {string} - Teléfono formateado para mostrar
   */
  formatPhoneForDisplay: (phone) => {
    if (!phone) return '';
    
    const cleanPhone = phone.replace(/\D/g, '');
    
    if (cleanPhone.startsWith('57') && cleanPhone.length === 12) {
      // Formato: +57 (XXX) XXX-XXXX
      const areaCode = cleanPhone.substring(2, 5);
      const firstPart = cleanPhone.substring(5, 8);
      const secondPart = cleanPhone.substring(8);
      return `+57 (${areaCode}) ${firstPart}-${secondPart}`;
    }
    
    return phone;
  }
};

// Configuración de roles y permisos
export const ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  ANALYST: 'analyst'
};

export const PERMISSIONS = {
  READ: 'read',
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  MANAGE_USERS: 'manage_users'
};

// Configuración de empresas
export const COMPANIES = {
  STOP: {
    id: '713bf1d6-9e5d-4b48-b211-7bc5ec736130',
    name: 'STOP',
    displayName: 'STOP',
    color: '#dc004e'
  },
  YOYO: {
    id: 'f0f6b280-b6f8-4b2c-ba3c-0ead0c15590e',
    name: 'YOYO',
    displayName: 'YOYO',
    color: '#000000'
  }
};

// Mensajes de error comunes
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Error de conexión. Verifica tu conexión a internet.',
  UNAUTHORIZED: 'Error de autenticación. Verifica tus credenciales.',
  FORBIDDEN: 'No tienes permisos para realizar esta acción.',
  NOT_FOUND: 'No se encontró el recurso solicitado.',
  VALIDATION_ERROR: 'Los datos enviados no son válidos.',
  SERVER_ERROR: 'Error interno del servidor. Intenta más tarde.',
  TIMEOUT_ERROR: 'La operación tardó demasiado. Intenta nuevamente.',
  UNKNOWN_ERROR: 'Error desconocido. Contacta al administrador.'
};

// Mensajes de éxito comunes
export const SUCCESS_MESSAGES = {
  CREATED: 'Funcionario creado exitosamente',
  UPDATED: 'Funcionario actualizado exitosamente',
  DELETED: 'Funcionario eliminado exitosamente',
  PASSWORD_UPDATED: 'Contraseña actualizada exitosamente',
  LOGIN_SUCCESS: 'Inicio de sesión exitoso',
  LOGOUT_SUCCESS: 'Sesión cerrada exitosamente'
};