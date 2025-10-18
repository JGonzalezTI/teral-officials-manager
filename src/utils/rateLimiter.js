/**
 * 🛡️ Sistema de Rate Limiting para proteger APIs
 * Previene ataques de fuerza bruta y abuso de endpoints
 */

// Almacén en memoria para tracking de peticiones
const requestStore = new Map();

/**
 * Configuración de rate limiting por endpoint
 */
const RATE_LIMITS = {
  '/api/auth/token': {
    windowMs: 15 * 60 * 1000, // 15 minutos
    maxRequests: 5, // máximo 5 peticiones por ventana
    message: 'Demasiadas peticiones de autenticación. Intenta en 15 minutos.'
  },
  default: {
    windowMs: 60 * 1000, // 1 minuto
    maxRequests: 100, // máximo 100 peticiones por minuto
    message: 'Demasiadas peticiones. Intenta más tarde.'
  }
};

/**
 * 🔒 Aplica rate limiting basado en IP y endpoint
 * @param {Request} request - Request object
 * @param {string} endpoint - Endpoint path
 * @returns {Object} { allowed: boolean, remaining: number, resetTime: number }
 */
export const applyRateLimit = (request, endpoint) => {
  // Obtener IP del cliente
  const clientIP = getClientIP(request);
  
  // Obtener configuración para el endpoint
  const config = RATE_LIMITS[endpoint] || RATE_LIMITS.default;
  
  // Crear clave única para IP + endpoint
  const key = `${clientIP}:${endpoint}`;
  
  // Obtener datos actuales
  const now = Date.now();
  const windowStart = now - config.windowMs;
  
  // Limpiar entradas expiradas
  cleanExpiredEntries(windowStart);
  
  // Obtener o crear registro para esta clave
  let record = requestStore.get(key) || {
    requests: [],
    firstRequest: now
  };
  
  // Filtrar peticiones dentro de la ventana de tiempo
  record.requests = record.requests.filter(timestamp => timestamp > windowStart);
  
  // Verificar si se excede el límite
  if (record.requests.length >= config.maxRequests) {
    const oldestRequest = Math.min(...record.requests);
    const resetTime = oldestRequest + config.windowMs;
    
    console.warn('🚨 RATE LIMIT: Límite excedido', {
      clientIP,
      endpoint,
      requests: record.requests.length,
      maxRequests: config.maxRequests,
      resetTime: new Date(resetTime).toISOString()
    });
    
    return {
      allowed: false,
      remaining: 0,
      resetTime,
      message: config.message
    };
  }
  
  // Agregar petición actual
  record.requests.push(now);
  requestStore.set(key, record);
  
  const remaining = config.maxRequests - record.requests.length;
  const resetTime = record.firstRequest + config.windowMs;
  
  console.log('✅ RATE LIMIT: Petición permitida', {
    clientIP,
    endpoint,
    remaining,
    resetTime: new Date(resetTime).toISOString()
  });
  
  return {
    allowed: true,
    remaining,
    resetTime,
    message: null
  };
};

/**
 * 🔍 Obtiene la IP del cliente de forma segura
 * @param {Request} request - Request object
 * @returns {string} IP del cliente
 */
const getClientIP = (request) => {
  // Intentar obtener IP de headers comunes
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  const cfConnectingIP = request.headers.get('cf-connecting-ip');
  
  if (forwarded) {
    // x-forwarded-for puede contener múltiples IPs
    return forwarded.split(',')[0].trim();
  }
  
  if (realIP) {
    return realIP;
  }
  
  if (cfConnectingIP) {
    return cfConnectingIP;
  }
  
  // Fallback para desarrollo local
  return 'localhost';
};

/**
 * 🧹 Limpia entradas expiradas del almacén
 * @param {number} windowStart - Timestamp del inicio de la ventana
 */
const cleanExpiredEntries = (windowStart) => {
  for (const [key, record] of requestStore.entries()) {
    // Filtrar peticiones dentro de la ventana
    record.requests = record.requests.filter(timestamp => timestamp > windowStart);
    
    // Si no hay peticiones recientes, eliminar el registro
    if (record.requests.length === 0) {
      requestStore.delete(key);
    } else {
      requestStore.set(key, record);
    }
  }
};

/**
 * 📊 Obtiene estadísticas del rate limiter
 * @returns {Object} Estadísticas actuales
 */
export const getRateLimitStats = () => {
  const now = Date.now();
  const stats = {
    totalKeys: requestStore.size,
    activeConnections: 0,
    totalRequests: 0
  };
  
  for (const [key, record] of requestStore.entries()) {
    stats.totalRequests += record.requests.length;
    if (record.requests.some(timestamp => now - timestamp < 60000)) {
      stats.activeConnections++;
    }
  }
  
  return stats;
};

/**
 * 🔄 Resetea el rate limiter (útil para testing)
 */
export const resetRateLimit = () => {
  requestStore.clear();
  console.log('🔄 Rate limiter reseteado');
};