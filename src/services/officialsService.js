import axios from 'axios';
import { makeAuthenticatedRequest } from './authService';

// Configuración de la API
const API_CONFIG = {
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.fintech-middleware.leancore.co',
  endpoints: {
    createOfficial: '/add-app-official-account',
    updatePassword: '/change-custom-password',
    // Endpoint para eliminar (preparado para cuando esté disponible)
    deleteOfficial: '/delete-app-official-account',
    // Endpoint para listar funcionarios (preparado para cuando esté disponible)
    listOfficials: '/list-app-officials'
  },
  timeout: 10000
};

// IDs de las entidades financieras
const FINANCIAL_ENTITIES = {
  STOP: 'f0f6b280-b6f8-4b2c-ba3c-0ead0c15590e',
  YOYO: '713bf1d6-9e5d-4b48-b211-7bc5ec736130'
};

/**
 * Genera el email automáticamente basado en la cédula
 * @param {string} cedula - Número de cédula
 * @returns {string} - Email formateado
 */
const generateEmail = (cedula) => {
  return `${cedula}@stopyoyo.com.co`;
};

/**
 * Valida que el código de tienda tenga exactamente 3 dígitos
 * @param {string|number} branchOffice - Código de tienda
 * @returns {boolean} - True si es válido
 */
const validateBranchOffice = (branchOffice) => {
  return branchOffice && branchOffice.toString().length === 3;
};

/**
 * Formatea el teléfono agregando el prefijo +57 si no lo tiene
 * @param {string} phone - Número de teléfono
 * @returns {string} - Teléfono formateado
 */
const formatPhone = (phone) => {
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
};

/**
 * Crea un nuevo funcionario
 * @param {Object} officialData - Datos del funcionario
 * @param {string} officialData.name - Nombre completo
 * @param {string} officialData.phone - Teléfono
 * @param {string} officialData.cedula - Cédula
 * @param {string} officialData.branchOffice - Código de tienda (3 dígitos)
 * @param {string} officialData.password - Contraseña
 * @param {string} officialData.financial_entity_id - ID de entidad financiera (obtenido desde MongoDB)
 * @returns {Promise<Object>} - Respuesta de la API
 */
export const createOfficial = async (officialData) => {
  try {
    console.log('🔍 Iniciando creación de funcionario:', officialData);

    // Validaciones
    const requiredFields = ['name', 'phone', 'cedula', 'branchOffice', 'password', 'financial_entity_id'];
    const missingFields = requiredFields.filter(field => !officialData[field]);
    
    console.log('📋 Campos requeridos:', requiredFields);
    console.log('❌ Campos faltantes:', missingFields);
    
    if (missingFields.length > 0) {
      throw new Error(`Campos requeridos faltantes: ${missingFields.join(', ')}`);
    }

    // Validar que financial_entity_id esté presente (obtenido desde MongoDB)
    if (!officialData.financial_entity_id) {
      throw new Error('financial_entity_id es requerido (obtenido desde MongoDB)');
    }

    // Preparar datos para la API
    const payload = {
      financial_entity_id: officialData.financial_entity_id, // Obtenido desde MongoDB
      name: officialData.name.trim(),
      phone: formatPhone(officialData.phone),
      cedula: officialData.cedula.trim(),
      role: 'analyst',
      branch_office: officialData.branchOffice.toString(),
      password: officialData.password
    };

    console.log('📤 Enviando solicitud de creación:', {
      url: `${API_CONFIG.baseURL}${API_CONFIG.endpoints.createOfficial}`,
      payload: { ...payload, password: '***REDACTED***' }
    });

    const response = await makeAuthenticatedRequest({
      method: 'POST',
      url: `${API_CONFIG.baseURL}${API_CONFIG.endpoints.createOfficial}`,
      data: payload,
      timeout: API_CONFIG.timeout
    });

    console.log('✅ Funcionario creado exitosamente:', {
      status: response.status,
      data: response.data
    });

    return {
      success: true,
      data: response.data,
      email: generateEmail(officialData.cedula) // Devolver el email generado
    };

  } catch (error) {
    console.error('❌ Error al crear funcionario:', error);
    
    let errorMessage = 'Error desconocido al crear funcionario';
    
    if (error.response) {
      // Error de respuesta de la API
      const status = error.response.status;
      const data = error.response.data;
      
      switch (status) {
        case 400:
          errorMessage = 'Datos inválidos. Verifica que todos los campos estén correctos.';
          break;
        case 401:
          errorMessage = 'Error de autenticación. Verifica las credenciales.';
          break;
        case 409:
          errorMessage = 'Ya existe un funcionario con esta cédula.';
          break;
        case 422:
          errorMessage = data?.message || 'Error de validación en los datos enviados.';
          break;
        default:
          errorMessage = `Error del servidor (${status}): ${data?.message || 'Error desconocido'}`;
      }
    } else if (error.request) {
      // Error de conexión
      errorMessage = 'Error de conexión. Verifica tu conexión a internet.';
    } else {
      // Error de validación o lógica
      errorMessage = error.message;
    }

    throw new Error(errorMessage);
  }
};

/**
 * Actualiza la contraseña de un funcionario
 * @param {string} cedula - Cédula del funcionario
 * @param {string} newPassword - Nueva contraseña
 * @returns {Promise<Object>} - Respuesta de la API
 */
export const updateOfficialPassword = async (cedula, newPassword) => {
  try {
    console.log('🔍 Iniciando actualización de contraseña para cédula:', cedula);

    if (!cedula || !newPassword) {
      throw new Error('Cédula y nueva contraseña son requeridas');
    }

    const email = generateEmail(cedula);
    const payload = {
      email,
      password: newPassword
    };

    console.log('📤 Enviando solicitud de actualización de contraseña:', {
      url: `${API_CONFIG.baseURL}${API_CONFIG.endpoints.updatePassword}`,
      email,
      password: '***REDACTED***'
    });

    const response = await makeAuthenticatedRequest({
      method: 'POST',
      url: `${API_CONFIG.baseURL}${API_CONFIG.endpoints.updatePassword}`,
      data: payload,
      timeout: API_CONFIG.timeout
    });

    console.log('✅ Contraseña actualizada exitosamente:', {
      status: response.status,
      data: response.data
    });

    return {
      success: true,
      data: response.data
    };

  } catch (error) {
    console.error('❌ Error al actualizar contraseña:', error);
    
    let errorMessage = 'Error desconocido al actualizar contraseña';
    
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;
      
      switch (status) {
        case 400:
          errorMessage = 'Datos inválidos. Verifica la cédula y la nueva contraseña.';
          break;
        case 401:
          errorMessage = 'Error de autenticación.';
          break;
        case 404:
          errorMessage = 'No se encontró el funcionario con esa cédula.';
          break;
        default:
          errorMessage = `Error del servidor (${status}): ${data?.message || 'Error desconocido'}`;
      }
    } else if (error.request) {
      errorMessage = 'Error de conexión. Verifica tu conexión a internet.';
    } else {
      errorMessage = error.message;
    }

    throw new Error(errorMessage);
  }
};

/**
 * Elimina un funcionario (preparado para cuando esté disponible el endpoint)
 * @param {string} cedula - Cédula del funcionario a eliminar
 * @param {string} company - Empresa del funcionario
 * @returns {Promise<Object>} - Respuesta de la API
 */
export const deleteOfficial = async (cedula, company) => {
  try {
    console.log('🔍 Iniciando eliminación de funcionario:', { cedula, company });

    if (!cedula || !company) {
      throw new Error('Cédula y empresa son requeridas para eliminar');
    }

    const payload = {
      financial_entity_id: company.toUpperCase() === 'STOP' 
        ? FINANCIAL_ENTITIES.STOP 
        : FINANCIAL_ENTITIES.YOYO,
      cedula: cedula.trim()
    };

    console.log('📤 Enviando solicitud de eliminación:', {
      url: `${API_CONFIG.baseURL}${API_CONFIG.endpoints.deleteOfficial}`,
      payload
    });

    const response = await makeAuthenticatedRequest({
      method: 'DELETE',
      url: `${API_CONFIG.baseURL}${API_CONFIG.endpoints.deleteOfficial}`,
      data: payload,
      timeout: API_CONFIG.timeout
    });

    console.log('✅ Funcionario eliminado exitosamente:', {
      status: response.status,
      data: response.data
    });

    return {
      success: true,
      data: response.data
    };

  } catch (error) {
    console.error('❌ Error al eliminar funcionario:', error);
    
    let errorMessage = 'Error desconocido al eliminar funcionario';
    
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;
      
      switch (status) {
        case 400:
          errorMessage = 'Datos inválidos para eliminar.';
          break;
        case 401:
          errorMessage = 'Error de autenticación.';
          break;
        case 404:
          errorMessage = 'No se encontró el funcionario para eliminar.';
          break;
        default:
          errorMessage = `Error del servidor (${status}): ${data?.message || 'Error desconocido'}`;
      }
    } else if (error.request) {
      errorMessage = 'Error de conexión. Verifica tu conexión a internet.';
    } else {
      errorMessage = error.message;
    }

    throw new Error(errorMessage);
  }
};

/**
 * Lista todos los funcionarios (preparado para cuando esté disponible el endpoint)
 * @param {string} company - Empresa ('STOP' o 'YOYO')
 * @returns {Promise<Array>} - Lista de funcionarios
 */
export const listOfficials = async (company = null) => {
  try {
    console.log('🔍 Listando funcionarios para empresa:', company);

    const payload = {};
    if (company) {
      payload.financial_entity_id = company.toUpperCase() === 'STOP' 
        ? FINANCIAL_ENTITIES.STOP 
        : FINANCIAL_ENTITIES.YOYO;
    }

    console.log('📤 Enviando solicitud de listado:', {
      url: `${API_CONFIG.baseURL}${API_CONFIG.endpoints.listOfficials}`,
      payload
    });

    const response = await makeAuthenticatedRequest({
      method: 'POST',
      url: `${API_CONFIG.baseURL}${API_CONFIG.endpoints.listOfficials}`,
      data: payload,
      timeout: API_CONFIG.timeout
    });

    console.log('✅ Funcionarios listados exitosamente:', {
      status: response.status,
      count: response.data?.length || 0
    });

    return {
      success: true,
      data: response.data || []
    };

  } catch (error) {
    console.error('❌ Error al listar funcionarios:', error);
    
    let errorMessage = 'Error desconocido al listar funcionarios';
    
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;
      
      switch (status) {
        case 400:
          errorMessage = 'Parámetros inválidos para listar.';
          break;
        case 401:
          errorMessage = 'Error de autenticación.';
          break;
        default:
          errorMessage = `Error del servidor (${status}): ${data?.message || 'Error desconocido'}`;
      }
    } else if (error.request) {
      errorMessage = 'Error de conexión. Verifica tu conexión a internet.';
    } else {
      errorMessage = error.message;
    }

    throw new Error(errorMessage);
  }
};

// Exportar funciones auxiliares para uso en otros componentes
export { generateEmail, validateBranchOffice, formatPhone };
