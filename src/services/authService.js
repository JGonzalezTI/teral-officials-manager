import axios from 'axios';

/**
 * Servicio de autenticación OAuth2 para obtener tokens de acceso
 */

// Configuración de autenticación (usando API route interna)
const AUTH_CONFIG = {
  baseURL: '/api/auth', // API route interna
  endpoints: {
    token: '/token'
  },
  timeout: 10000
};

// Debug: Log de configuración
console.log('🔧 AUTH_CONFIG:', {
  baseURL: AUTH_CONFIG.baseURL,
  endpoint: AUTH_CONFIG.endpoints.token,
  timeout: AUTH_CONFIG.timeout
});

// Cache de tokens para evitar llamadas innecesarias
let tokenCache = {
  token: null,
  expiresAt: null,
  isRefreshing: false
};

/**
 * Obtiene un token de acceso válido
 * @returns {Promise<string>} - Token de acceso
 */
export const getValidToken = async () => {
  try {
    // Verificar si tenemos un token válido en cache
    if (tokenCache.token && tokenCache.expiresAt && Date.now() < tokenCache.expiresAt) {
      console.log('✅ Usando token en cache');
      return tokenCache.token;
    }

    // Si ya estamos refrescando, esperar a que termine
    if (tokenCache.isRefreshing) {
      console.log('⏳ Esperando refresco de token...');
      return await waitForTokenRefresh();
    }

    // Marcar como refrescando
    tokenCache.isRefreshing = true;

    console.log('🔑 Obteniendo nuevo token OAuth2...');
    
    const url = `${AUTH_CONFIG.baseURL}${AUTH_CONFIG.endpoints.token}`;
    
    console.log('🌐 URL de petición:', url);
    console.log('📝 Usando API route interna (credenciales seguras en el servidor)');
    
    // Usar API route interna que maneja las credenciales en el servidor
    const response = await axios.post(url, {}, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: AUTH_CONFIG.timeout
    });
    
    console.log('📥 Respuesta del servidor:', {
      status: response.status,
      statusText: response.statusText,
      data: response.data
    });

    if (!response.data || !response.data.access_token) {
      throw new Error('Respuesta de token inválida: no se recibió access_token');
    }

    const { access_token, expires_in, token_type } = response.data;

    // Calcular tiempo de expiración (con margen de 5 minutos)
    const expiresInMs = (expires_in - 300) * 1000; // Restar 5 minutos de margen
    const expiresAt = Date.now() + expiresInMs;

    // Actualizar cache
    tokenCache = {
      token: access_token,
      expiresAt,
      isRefreshing: false
    };

    console.log('✅ Token OAuth2 obtenido exitosamente:', {
      tokenType: token_type,
      expiresIn: expires_in,
      expiresAt: new Date(expiresAt).toISOString()
    });

    return access_token;

  } catch (error) {
    // Marcar como no refrescando en caso de error
    tokenCache.isRefreshing = false;
    
    console.error('❌ Error obteniendo token OAuth2:', error);
    console.error('🔍 Detalles del error:', {
      message: error.message,
      code: error.code,
      response: error.response ? {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data
      } : 'No response',
      request: error.request ? {
        url: error.config?.url,
        method: error.config?.method,
        data: error.config?.data
      } : 'No request'
    });
    
    let errorMessage = 'Error desconocido al obtener token';
    
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;
      
      switch (status) {
        case 400:
          errorMessage = 'Credenciales OAuth2 inválidas. Verifica client_id y client_secret.';
          break;
        case 401:
          errorMessage = 'Credenciales OAuth2 incorrectas.';
          break;
        case 403:
          errorMessage = 'Acceso denegado. Verifica los permisos de las credenciales.';
          break;
        case 429:
          errorMessage = 'Límite de solicitudes excedido. Intenta más tarde.';
          break;
        case 500:
          errorMessage = 'Error interno del servidor de autenticación.';
          break;
        default:
          errorMessage = `Error del servidor de autenticación (${status}): ${data?.error || data?.message || 'Error desconocido'}`;
      }
    } else if (error.request) {
      errorMessage = 'Error de conexión con el servidor de autenticación. Verifica tu conexión a internet.';
    } else {
      errorMessage = error.message;
    }

    throw new Error(errorMessage);
  }
};

/**
 * Espera a que termine el refresco de token
 * @returns {Promise<string>} - Token de acceso
 */
const waitForTokenRefresh = async () => {
  const maxWaitTime = 30000; // 30 segundos máximo
  const checkInterval = 100; // Verificar cada 100ms
  let waitTime = 0;

  while (tokenCache.isRefreshing && waitTime < maxWaitTime) {
    await new Promise(resolve => setTimeout(resolve, checkInterval));
    waitTime += checkInterval;
  }

  if (tokenCache.isRefreshing) {
    throw new Error('Timeout esperando refresco de token');
  }

  if (tokenCache.token && tokenCache.expiresAt && Date.now() < tokenCache.expiresAt) {
    return tokenCache.token;
  }

  throw new Error('Token no disponible después del refresco');
};

/**
 * Limpia el cache de tokens
 */
export const clearTokenCache = () => {
  tokenCache = {
    token: null,
    expiresAt: null,
    isRefreshing: false
  };
  console.log('🗑️ Cache de tokens limpiado');
};

/**
 * Verifica si hay un token válido en cache
 * @returns {boolean} - True si hay un token válido
 */
export const hasValidToken = () => {
  return tokenCache.token && tokenCache.expiresAt && Date.now() < tokenCache.expiresAt;
};

/**
 * Obtiene información del token actual
 * @returns {Object} - Información del token
 */
export const getTokenInfo = () => {
  if (!tokenCache.token) {
    return { hasToken: false };
  }

  const isExpired = tokenCache.expiresAt && Date.now() >= tokenCache.expiresAt;
  const timeUntilExpiry = tokenCache.expiresAt ? Math.max(0, tokenCache.expiresAt - Date.now()) : null;

  return {
    hasToken: true,
    isExpired,
    expiresAt: tokenCache.expiresAt ? new Date(tokenCache.expiresAt).toISOString() : null,
    timeUntilExpiryMs: timeUntilExpiry,
    timeUntilExpiryMinutes: timeUntilExpiry ? Math.floor(timeUntilExpiry / (60 * 1000)) : null
  };
};

/**
 * Hace una petición autenticada con token automático
 * @param {Object} requestConfig - Configuración de la petición axios
 * @returns {Promise<Object>} - Respuesta de la petición
 */
export const makeAuthenticatedRequest = async (requestConfig) => {
  try {
    const token = await getValidToken();
    
    const config = {
      ...requestConfig,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...requestConfig.headers
      }
    };

    console.log('📤 Haciendo petición autenticada:', {
      method: config.method || 'GET',
      url: config.url,
      hasToken: !!token
    });

    const response = await axios(config);
    
    console.log('✅ Petición autenticada exitosa:', {
      status: response.status,
      url: config.url
    });

    return response;

  } catch (error) {
    console.error('❌ Error en petición autenticada:', error);
    
    // Si el error es 401, limpiar cache y reintentar una vez
    if (error.response && error.response.status === 401) {
      console.log('🔄 Token expirado, limpiando cache y reintentando...');
      clearTokenCache();
      
      try {
        const newToken = await getValidToken();
        const retryConfig = {
          ...requestConfig,
          headers: {
            'Authorization': `Bearer ${newToken}`,
            'Content-Type': 'application/json',
            ...requestConfig.headers
          }
        };
        
        return await axios(retryConfig);
      } catch (retryError) {
        console.error('❌ Error en reintento de petición autenticada:', retryError);
        throw retryError;
      }
    }
    
    throw error;
  }
};

// Exportar configuración para uso en otros servicios
export { AUTH_CONFIG };