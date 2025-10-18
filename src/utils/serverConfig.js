/**
 * 🔒 CONFIGURACIÓN SEGURA DEL SERVIDOR
 * 
 * Este archivo proporciona acceso seguro a las variables de entorno
 * configuradas en next.config.js usando serverRuntimeConfig
 */

import getConfig from 'next/config';

// Obtener configuración del servidor (solo disponible en el servidor)
const { serverRuntimeConfig, publicRuntimeConfig } = getConfig() || {};

/**
 * 🔒 Obtiene la configuración de autenticación del servidor
 * Solo disponible en el servidor (API routes, getServerSideProps, etc.)
 */
export const getAuthConfig = () => {
  if (typeof window !== 'undefined') {
    throw new Error('🚨 getAuthConfig() solo puede ser usado en el servidor');
  }
  
  if (!serverRuntimeConfig?.authConfig) {
    throw new Error('🚨 Configuración de autenticación no encontrada en serverRuntimeConfig');
  }
  
  return serverRuntimeConfig.authConfig;
};

/**
 * 🔒 Obtiene las credenciales de super admin del servidor
 * Solo disponible en el servidor (API routes, getServerSideProps, etc.)
 */
export const getSuperAdminCredentials = () => {
  if (typeof window !== 'undefined') {
    throw new Error('🚨 getSuperAdminCredentials() solo puede ser usado en el servidor');
  }
  
  if (!serverRuntimeConfig?.superAdminCredentials) {
    throw new Error('🚨 Credenciales de super admin no encontradas en serverRuntimeConfig');
  }
  
  const { clientId, clientSecret } = serverRuntimeConfig.superAdminCredentials;
  
  if (!clientId || !clientSecret) {
    throw new Error('🚨 Credenciales de super admin incompletas');
  }
  
  return { clientId, clientSecret };
};

/**
 * 🔒 Obtiene las credenciales de un proveedor específico
 * Solo disponible en el servidor (API routes, getServerSideProps, etc.)
 * @param {string} provider - 'stop' o 'yoyo'
 */
export const getProviderCredentials = (provider) => {
  if (typeof window !== 'undefined') {
    throw new Error('🚨 getProviderCredentials() solo puede ser usado en el servidor');
  }
  
  if (!['stop', 'yoyo'].includes(provider)) {
    throw new Error(`🚨 Proveedor inválido: ${provider}. Debe ser 'stop' o 'yoyo'`);
  }
  
  if (!serverRuntimeConfig?.providerCredentials?.[provider]) {
    throw new Error(`🚨 Credenciales del proveedor ${provider} no encontradas en serverRuntimeConfig`);
  }
  
  const { clientId, clientSecret } = serverRuntimeConfig.providerCredentials[provider];
  
  if (!clientId || !clientSecret) {
    throw new Error(`🚨 Credenciales del proveedor ${provider} incompletas`);
  }
  
  return { clientId, clientSecret };
};

/**
 * ✅ Obtiene configuración pública (disponible en cliente y servidor)
 * Esta función es segura para usar en cualquier lugar
 */
export const getPublicConfig = () => {
  return publicRuntimeConfig || {};
};

/**
 * 🔒 Valida que estamos en el servidor
 * Función de utilidad para verificar el contexto de ejecución
 */
export const isServer = () => {
  return typeof window === 'undefined';
};

/**
 * 🔒 Wrapper seguro para funciones que solo deben ejecutarse en el servidor
 * @param {Function} serverFunction - Función que solo debe ejecutarse en el servidor
 * @param {string} functionName - Nombre de la función para mensajes de error
 */
export const serverOnly = (serverFunction, functionName = 'función') => {
  return (...args) => {
    if (!isServer()) {
      throw new Error(`🚨 ${functionName} solo puede ser ejecutada en el servidor`);
    }
    return serverFunction(...args);
  };
};

// Ejemplo de uso con serverOnly wrapper
export const getSecureAuthConfig = serverOnly(getAuthConfig, 'getSecureAuthConfig');
export const getSecureSuperAdminCredentials = serverOnly(getSuperAdminCredentials, 'getSecureSuperAdminCredentials');
export const getSecureProviderCredentials = serverOnly(getProviderCredentials, 'getSecureProviderCredentials');