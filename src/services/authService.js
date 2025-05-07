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
 * Obtiene un token de autenticación para el servicio YOYO
 * @returns {Promise<string>} El token de acceso
 */
export const getYoyoToken = async () => {
  try {
    // Verificar que tenemos las credenciales
    if (!YOYO_CONFIG.CLIENT_ID || !YOYO_CONFIG.CLIENT_SECRET) {
      console.error('⚠️ ERROR: Credenciales de YOYO no configuradas', YOYO_CONFIG);
      throw new Error('Credenciales de YOYO no configuradas en variables de entorno');
    }

    const url = `${API_ENDPOINTS.AUTH_BASE_URL}${API_ENDPOINTS.AUTH_TOKEN_PATH}`;
    console.log('🔐 Intentando obtener token YOYO con URL:', url);
    
    // Generar token Base64 dinámicamente
    const base64Token = generateBase64Token(YOYO_CONFIG.CLIENT_ID, YOYO_CONFIG.CLIENT_SECRET);
    console.log('🔑 Token Base64 generado:', base64Token ? 'OK' : 'ERROR');
    
    // Usar exactamente el mismo formato que en curl (que sabemos que funciona)
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${base64Token}`
      },
      body: 'grant_type=client_credentials'
    });
    
    if (!response.ok) {
      const errorData = await response.text();
      console.error('❌ Error en la respuesta:', {
        status: response.status,
        statusText: response.statusText,
        data: errorData,
        headers: Object.fromEntries([...response.headers.entries()])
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
 * @returns {Promise<string>} El token de acceso
 */
export const getStopToken = async () => {
  try {
    // Verificar que tenemos las credenciales
    if (!STOP_CONFIG.CLIENT_ID || !STOP_CONFIG.CLIENT_SECRET) {
      console.error('⚠️ ERROR: Credenciales de STOP no configuradas', STOP_CONFIG);
      throw new Error('Credenciales de STOP no configuradas en variables de entorno');
    }

    const url = `${API_ENDPOINTS.AUTH_BASE_URL}${API_ENDPOINTS.AUTH_TOKEN_PATH}`;
    console.log('🔐 Intentando obtener token STOP con URL:', url);
    
    // Generar token Base64 dinámicamente
    const base64Token = generateBase64Token(STOP_CONFIG.CLIENT_ID, STOP_CONFIG.CLIENT_SECRET);
    console.log('🔑 STOP config:', {
      clientId: STOP_CONFIG.CLIENT_ID ? 'OK' : 'ERROR',
      base64Token: base64Token ? 'OK' : 'ERROR'
    });
    
    // Usar exactamente el mismo formato que en curl (que sabemos que funciona)
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${base64Token}`
      },
      body: 'grant_type=client_credentials'
    });
    
    if (!response.ok) {
      const errorData = await response.text();
      console.error('❌ Error en la respuesta:', {
        status: response.status,
        statusText: response.statusText,
        data: errorData,
        headers: Object.fromEntries([...response.headers.entries()])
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
 * Verifica si se necesita renovar el token de YOYO
 * @returns {boolean} True si se necesita renovar
 */
export const needsYoyoTokenRenewal = () => {
  const expiration = localStorage.getItem('yoyoTokenExpiration');
  // Renovar si no hay token o si faltan menos de 5 minutos para que expire
  return !expiration || parseInt(expiration) - Date.now() < 5 * 60 * 1000;
};

/**
 * Verifica si se necesita renovar el token de STOP
 * @returns {boolean} True si se necesita renovar
 */
export const needsStopTokenRenewal = () => {
  const expiration = localStorage.getItem('stopTokenExpiration');
  // Renovar si no hay token o si faltan menos de 5 minutos para que expire
  return !expiration || parseInt(expiration) - Date.now() < 5 * 60 * 1000;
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