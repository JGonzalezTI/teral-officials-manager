import axios from 'axios';
import { API_ENDPOINTS, YOYO_CONFIG, STOP_CONFIG } from '../utils/config';

/**
 * Genera un token Basic Auth en formato Base64
 * @param {string} clientId - ID del cliente
 * @param {string} clientSecret - Secreto del cliente
 * @returns {string} Token en formato Base64
 */
const generateBase64Token = (clientId, clientSecret) => {
  if (!clientId || !clientSecret) {
    console.error('⚠️ ERROR: clientId o clientSecret faltantes', { clientId, clientSecret });
    return '';
  }

  // En el navegador
  if (typeof window !== 'undefined') {
    return window.btoa(`${clientId}:${clientSecret}`);
  }
  // En el servidor (Node.js)
  else {
    return Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  }
};

/**
 * Determina si el token de YOYO necesita ser renovado
 * @returns {boolean} true si el token no existe o está expirado
 */
export const needsYoyoTokenRenewal = () => {
  const token = localStorage.getItem('yoyoToken');
  const expiration = localStorage.getItem('yoyoTokenExpiration');
  
  if (!token || !expiration) return true;
  
  // Renovar si queda menos de 5 minutos de validez
  return parseInt(expiration) - Date.now() < 5 * 60 * 1000;
};

/**
 * Determina si el token de STOP necesita ser renovado
 * @returns {boolean} true si el token no existe o está expirado
 */
export const needsStopTokenRenewal = () => {
  const token = localStorage.getItem('stopToken');
  const expiration = localStorage.getItem('stopTokenExpiration');
  
  if (!token || !expiration) return true;
  
  // Renovar si queda menos de 5 minutos de validez
  return parseInt(expiration) - Date.now() < 5 * 60 * 1000;
};

/**
 * Obtiene un token de autenticación para el servicio YOYO
 * usando el endpoint seguro del servidor
 * @returns {Promise<string>} El token de acceso
 */
export const getYoyoToken = async () => {
  try {
    console.log('🔐 Intentando obtener token YOYO a través del servidor');
    
    // Usar el nuevo endpoint del servidor para obtener el token
    const response = await fetch('/api/auth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ provider: 'yoyo' })
    });
    
    if (!response.ok) {
      const errorData = await response.text();
      console.error('❌ Error en la respuesta:', {
        status: response.status,
        statusText: response.statusText,
        data: errorData
      });
      throw new Error(`Error ${response.status}: ${errorData}`);
    }
    
    const data = await response.json();
    console.log('✅ Respuesta exitosa de token YOYO:', {
      status: response.status,
      tokenReceived: !!data.access_token,
      expiresIn: data.expires_in
    });

    if (data && data.access_token) {
      // Guardar el token en localStorage
      localStorage.setItem('yoyoToken', data.access_token);
      localStorage.setItem('yoyoTokenExpiration', Date.now() + (data.expires_in * 1000));
      return data.access_token;
    }
    
    throw new Error('No se recibió un token válido de YOYO');
  } catch (error) {
    console.error('❌ Error al obtener token YOYO:', error);
    throw error;
  }
};

/**
 * Obtiene un token de autenticación para el servicio STOP
 * usando el endpoint seguro del servidor
 * @returns {Promise<string>} El token de acceso
 */
export const getStopToken = async () => {
  try {
    console.log('🔐 Intentando obtener token STOP a través del servidor');
    
    // Usar el nuevo endpoint del servidor para obtener el token
    const response = await fetch('/api/auth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ provider: 'stop' })
    });
    
    if (!response.ok) {
      const errorData = await response.text();
      console.error('❌ Error en la respuesta:', {
        status: response.status,
        statusText: response.statusText,
        data: errorData
      });
      throw new Error(`Error ${response.status}: ${errorData}`);
    }
    
    const data = await response.json();
    console.log('✅ Respuesta exitosa de token STOP:', {
      status: response.status,
      tokenReceived: !!data.access_token,
      expiresIn: data.expires_in
    });

    if (data && data.access_token) {
      // Guardar el token en localStorage
      localStorage.setItem('stopToken', data.access_token);
      localStorage.setItem('stopTokenExpiration', Date.now() + (data.expires_in * 1000));
      return data.access_token;
    }
    
    throw new Error('No se recibió un token válido de STOP');
  } catch (error) {
    console.error('❌ Error al obtener token STOP:', error);
    throw error;
  }
};

/**
 * Obtiene un token válido para YOYO, renovándolo si es necesario
 * @returns {Promise<string>} El token de acceso
 */
export const getValidYoyoToken = async () => {
  if (needsYoyoTokenRenewal()) {
    return getYoyoToken();
  }
  return localStorage.getItem('yoyoToken');
};

/**
 * Obtiene un token válido para STOP, renovándolo si es necesario
 * @returns {Promise<string>} El token de acceso
 */
export const getValidStopToken = async () => {
  if (needsStopTokenRenewal()) {
    return getStopToken();
  }
  return localStorage.getItem('stopToken');
}; 