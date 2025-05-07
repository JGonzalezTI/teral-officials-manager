// Función para verificar y obtener variables de entorno requeridas
const getRequiredEnvVar = (name) => {
  const value = process.env[name];
  if (!value) {
    console.error(`❌ Variable de entorno requerida no encontrada: ${name}`);
  }
  return value || '';
};

// Función para verificar variables de entorno en el cliente
const checkEnvVars = () => {
  if (typeof window !== 'undefined') {
    // Solo ejecutar en el lado del cliente
    const missingVars = [];
    
    // Verificar YOYO
    if (!process.env.NEXT_PUBLIC_YOYO_CLIENT_ID) missingVars.push('NEXT_PUBLIC_YOYO_CLIENT_ID');
    if (!process.env.NEXT_PUBLIC_YOYO_CLIENT_SECRET) missingVars.push('NEXT_PUBLIC_YOYO_CLIENT_SECRET');
    if (!process.env.NEXT_PUBLIC_YOYO_FINANCIAL_ENTITY_ID) missingVars.push('NEXT_PUBLIC_YOYO_FINANCIAL_ENTITY_ID');
    
    // Verificar STOP
    if (!process.env.NEXT_PUBLIC_STOP_CLIENT_ID) missingVars.push('NEXT_PUBLIC_STOP_CLIENT_ID');
    if (!process.env.NEXT_PUBLIC_STOP_CLIENT_SECRET) missingVars.push('NEXT_PUBLIC_STOP_CLIENT_SECRET');
    if (!process.env.NEXT_PUBLIC_STOP_FINANCIAL_ENTITY_ID) missingVars.push('NEXT_PUBLIC_STOP_FINANCIAL_ENTITY_ID');
    
    // Verificar endpoints
    if (!process.env.NEXT_PUBLIC_AUTH_BASE_URL) missingVars.push('NEXT_PUBLIC_AUTH_BASE_URL');
    
    if (missingVars.length > 0) {
      console.error('❌ Variables de entorno faltantes:', missingVars.join(', '));
    }
  }
};

// Ejecutar la verificación
checkEnvVars();

// Configuración para YOYO
export const YOYO_CONFIG = {
  CLIENT_ID: process.env.NEXT_PUBLIC_YOYO_CLIENT_ID || '',
  CLIENT_SECRET: process.env.NEXT_PUBLIC_YOYO_CLIENT_SECRET || '',
  FINANCIAL_ENTITY_ID: process.env.NEXT_PUBLIC_YOYO_FINANCIAL_ENTITY_ID || '',
};

// Configuración para STOP
export const STOP_CONFIG = {
  CLIENT_ID: process.env.NEXT_PUBLIC_STOP_CLIENT_ID || '',
  CLIENT_SECRET: process.env.NEXT_PUBLIC_STOP_CLIENT_SECRET || '',
  FINANCIAL_ENTITY_ID: process.env.NEXT_PUBLIC_STOP_FINANCIAL_ENTITY_ID || '',
};

// URLs de API
export const API_ENDPOINTS = {
  // URL para autenticación
  AUTH_BASE_URL: process.env.NEXT_PUBLIC_AUTH_BASE_URL || 'https://auth.leancore.co',
  AUTH_TOKEN_PATH: process.env.NEXT_PUBLIC_AUTH_TOKEN_PATH || '/oauth2/token',
  
  // URL para operaciones de usuario
  API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.leancore.co',
  FIND_USER: process.env.NEXT_PUBLIC_FIND_USER_ENDPOINT || '/find-app-account',
  UPDATE_BRANCH: process.env.NEXT_PUBLIC_UPDATE_BRANCH_ENDPOINT || '/update-branch-for-app-account',
  CREATE_USER: process.env.NEXT_PUBLIC_CREATE_USER_ENDPOINT || '/add-app-official-account',
  UPDATE_USER: process.env.NEXT_PUBLIC_UPDATE_USER_ENDPOINT || '/update-app-official-account',
}; 