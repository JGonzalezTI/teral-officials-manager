/**
 * 🔍 Sistema de Logging de Seguridad
 * Monitorea y registra eventos de seguridad críticos
 */

/**
 * Niveles de severidad para eventos de seguridad
 */
const SECURITY_LEVELS = {
  INFO: 'INFO',
  WARNING: 'WARNING', 
  CRITICAL: 'CRITICAL',
  EMERGENCY: 'EMERGENCY'
};

/**
 * Tipos de eventos de seguridad
 */
const EVENT_TYPES = {
  AUTH_SUCCESS: 'AUTH_SUCCESS',
  AUTH_FAILURE: 'AUTH_FAILURE',
  RATE_LIMIT_HIT: 'RATE_LIMIT_HIT',
  INVALID_API_KEY: 'INVALID_API_KEY',
  INVALID_ORIGIN: 'INVALID_ORIGIN',
  SUSPICIOUS_ACTIVITY: 'SUSPICIOUS_ACTIVITY',
  CONFIG_ERROR: 'CONFIG_ERROR'
};

/**
 * 📝 Registra un evento de seguridad
 * @param {string} level - Nivel de severidad
 * @param {string} eventType - Tipo de evento
 * @param {Object} details - Detalles del evento
 * @param {Request} request - Request object (opcional)
 */
export const logSecurityEvent = (level, eventType, details, request = null) => {
  const timestamp = new Date().toISOString();
  const clientInfo = request ? extractClientInfo(request) : {};
  
  const logEntry = {
    timestamp,
    level,
    eventType,
    ...clientInfo,
    ...details,
    environment: process.env.NODE_ENV || 'development'
  };
  
  // Formatear mensaje para consola
  const message = formatLogMessage(logEntry);
  
  // Log según el nivel de severidad
  switch (level) {
    case SECURITY_LEVELS.INFO:
      console.log(`🔍 ${message}`);
      break;
    case SECURITY_LEVELS.WARNING:
      console.warn(`⚠️ ${message}`);
      break;
    case SECURITY_LEVELS.CRITICAL:
      console.error(`🚨 ${message}`);
      break;
    case SECURITY_LEVELS.EMERGENCY:
      console.error(`🆘 ${message}`);
      // En producción, aquí se enviaría alerta inmediata
      break;
    default:
      console.log(`📋 ${message}`);
  }
  
  // En producción, aquí se enviaría a sistema de logging externo
  // como Datadog, Splunk, ELK Stack, etc.
  if (process.env.NODE_ENV === 'production') {
    // sendToExternalLogger(logEntry);
  }
  
  return logEntry;
};

/**
 * 🔍 Extrae información del cliente de la petición
 * @param {Request} request - Request object
 * @returns {Object} Información del cliente
 */
const extractClientInfo = (request) => {
  return {
    clientIP: getClientIP(request),
    userAgent: request.headers.get('user-agent') || 'Unknown',
    origin: request.headers.get('origin') || 'Unknown',
    referer: request.headers.get('referer') || 'Unknown',
    method: request.method,
    url: request.url
  };
};

/**
 * 🌐 Obtiene la IP del cliente
 * @param {Request} request - Request object
 * @returns {string} IP del cliente
 */
const getClientIP = (request) => {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  const cfConnectingIP = request.headers.get('cf-connecting-ip');
  
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  
  if (realIP) {
    return realIP;
  }
  
  if (cfConnectingIP) {
    return cfConnectingIP;
  }
  
  return 'localhost';
};

/**
 * 📝 Formatea el mensaje de log
 * @param {Object} logEntry - Entrada de log
 * @returns {string} Mensaje formateado
 */
const formatLogMessage = (logEntry) => {
  const { timestamp, level, eventType, clientIP, userAgent, ...details } = logEntry;
  
  let message = `[${level}] ${eventType} - IP: ${clientIP}`;
  
  if (details.provider) {
    message += ` - Provider: ${details.provider}`;
  }
  
  if (details.endpoint) {
    message += ` - Endpoint: ${details.endpoint}`;
  }
  
  if (details.message) {
    message += ` - ${details.message}`;
  }
  
  return message;
};

/**
 * 🎯 Funciones específicas para eventos comunes
 */

export const logAuthSuccess = (request, provider) => {
  return logSecurityEvent(
    SECURITY_LEVELS.INFO,
    EVENT_TYPES.AUTH_SUCCESS,
    {
      provider,
      endpoint: '/api/auth/token',
      message: 'Token generado exitosamente'
    },
    request
  );
};

export const logAuthFailure = (request, reason, provider = null) => {
  return logSecurityEvent(
    SECURITY_LEVELS.WARNING,
    EVENT_TYPES.AUTH_FAILURE,
    {
      provider,
      endpoint: '/api/auth/token',
      reason,
      message: `Fallo de autenticación: ${reason}`
    },
    request
  );
};

export const logRateLimitHit = (request, endpoint, remaining = 0) => {
  return logSecurityEvent(
    SECURITY_LEVELS.WARNING,
    EVENT_TYPES.RATE_LIMIT_HIT,
    {
      endpoint,
      remaining,
      message: `Rate limit excedido para ${endpoint}`
    },
    request
  );
};

export const logInvalidApiKey = (request) => {
  return logSecurityEvent(
    SECURITY_LEVELS.CRITICAL,
    EVENT_TYPES.INVALID_API_KEY,
    {
      endpoint: '/api/auth/token',
      message: 'Intento de acceso con API Key inválida'
    },
    request
  );
};

export const logInvalidOrigin = (request, origin) => {
  return logSecurityEvent(
    SECURITY_LEVELS.CRITICAL,
    EVENT_TYPES.INVALID_ORIGIN,
    {
      endpoint: '/api/auth/token',
      invalidOrigin: origin,
      message: `Acceso desde origen no permitido: ${origin}`
    },
    request
  );
};

export const logSuspiciousActivity = (request, details) => {
  return logSecurityEvent(
    SECURITY_LEVELS.CRITICAL,
    EVENT_TYPES.SUSPICIOUS_ACTIVITY,
    {
      ...details,
      message: 'Actividad sospechosa detectada'
    },
    request
  );
};

export const logConfigError = (error, context) => {
  return logSecurityEvent(
    SECURITY_LEVELS.EMERGENCY,
    EVENT_TYPES.CONFIG_ERROR,
    {
      error: error.message,
      context,
      message: `Error crítico de configuración: ${error.message}`
    }
  );
};

// Exportar constantes para uso externo
export { SECURITY_LEVELS, EVENT_TYPES };