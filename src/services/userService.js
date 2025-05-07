import axios from 'axios';
import { API_ENDPOINTS, YOYO_CONFIG, STOP_CONFIG } from '../utils/config';
import { getValidYoyoToken, getValidStopToken } from './authService';

/**
 * Busca un usuario por su cédula en el servicio YOYO
 * @param {string} idNumber - Número de cédula
 * @returns {Promise<Object>} - Datos del usuario
 */
export const findYoyoUser = async (idNumber) => {
  try {
    // Validación de entrada
    if (!idNumber) {
      console.error('❌ Error: Número de cédula no proporcionado');
      throw new Error('Número de cédula requerido para la búsqueda');
    }
    
    console.log('🔍 Iniciando búsqueda de usuario YOYO con cédula:', idNumber);
    
    const token = await getValidYoyoToken();
    if (!token) {
      console.error('❌ No se pudo obtener un token válido para YOYO');
      throw new Error('Fallo de autenticación: No se pudo obtener token YOYO');
    }
    
    const url = `${API_ENDPOINTS.API_BASE_URL}${API_ENDPOINTS.FIND_USER}`;
    const data = {
      financial_entity_id: YOYO_CONFIG.FINANCIAL_ENTITY_ID,
      cedula: idNumber
    };
    
    console.log('🔍 Buscando usuario YOYO:', {
      url,
      data,
      tokenValid: !!token
    });
    
    try {
      const response = await axios.post(
        url,
        data,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000 // 10 segundos de timeout
        }
      );

      console.log('✅ Usuario YOYO encontrado:', {
        status: response.status,
        dataReceived: !!response.data
      });
      
      // Validar que el centro de costo (cc) tenga 3 dígitos
      if (response.data && (!response.data.cc || response.data.cc.toString().length !== 3)) {
        console.log('⚠️ Usuario YOYO encontrado pero con centro de costo inválido:', {
          cc: response.data.cc,
          idNumber
        });
        return null; // Consideramos que no existe en YOYO si el cc no tiene 3 dígitos
      }
      
      return response.data;
    } catch (axiosError) {
      // Mejorar el manejo de errores
      if (axiosError.code === 'ECONNREFUSED' || axiosError.code === 'ENOTFOUND' || axiosError.message.includes('Network Error')) {
        console.error('🌐 Error de conexión:', {
          message: axiosError.message,
          code: axiosError.code,
          url: url
        });
        throw new Error(`Error de conexión con el servidor: ${axiosError.message}. Verifica la URL configurada (${url}) y la conexión a internet.`);
      }
      
      // Si el error es 404, significa que el usuario no existe
      if (axiosError.response && axiosError.response.status === 404) {
        console.log('ℹ️ Usuario YOYO no encontrado con cédula:', idNumber);
        return null;
      }
      
      // Loguear el error completo para depuración
      console.error('❌ Error al buscar usuario YOYO:', {
        message: axiosError.message,
        status: axiosError.response?.status,
        data: axiosError.response?.data,
        url
      });
      
      throw axiosError;
    }
  } catch (error) {
    console.error('❌ Error general en findYoyoUser:', error);
    throw error;
  }
};

/**
 * Busca un usuario por su cédula en el servicio STOP
 * @param {string} idNumber - Número de cédula
 * @returns {Promise<Object>} - Datos del usuario
 */
export const findStopUser = async (idNumber) => {
  try {
    // Validación de entrada
    if (!idNumber) {
      console.error('❌ Error: Número de cédula no proporcionado');
      throw new Error('Número de cédula requerido para la búsqueda');
    }
    
    console.log('🔍 Iniciando búsqueda de usuario STOP con cédula:', idNumber);
    
    const token = await getValidStopToken();
    if (!token) {
      console.error('❌ No se pudo obtener un token válido para STOP');
      throw new Error('Fallo de autenticación: No se pudo obtener token STOP');
    }
    
    const url = `${API_ENDPOINTS.API_BASE_URL}${API_ENDPOINTS.FIND_USER}`;
    const data = {
      financial_entity_id: STOP_CONFIG.FINANCIAL_ENTITY_ID,
      cedula: idNumber
    };
    
    console.log('🔍 Buscando usuario STOP:', {
      url,
      data,
      tokenValid: !!token
    });
    
    try {
      const response = await axios.post(
        url,
        data,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000 // 10 segundos de timeout
        }
      );

      console.log('✅ Usuario STOP encontrado:', {
        status: response.status,
        dataReceived: !!response.data
      });
      
      // Validar que el centro de costo (cc) tenga 3 dígitos
      if (response.data && (!response.data.cc || response.data.cc.toString().length !== 3)) {
        console.log('⚠️ Usuario STOP encontrado pero con centro de costo inválido:', {
          cc: response.data.cc,
          idNumber
        });
        return null; // Consideramos que no existe en STOP si el cc no tiene 3 dígitos
      }
      
      return response.data;
    } catch (axiosError) {
      // Mejorar el manejo de errores
      if (axiosError.code === 'ECONNREFUSED' || axiosError.code === 'ENOTFOUND' || axiosError.message.includes('Network Error')) {
        console.error('🌐 Error de conexión:', {
          message: axiosError.message,
          code: axiosError.code,
          url: url
        });
        throw new Error(`Error de conexión con el servidor: ${axiosError.message}. Verifica la URL configurada (${url}) y la conexión a internet.`);
      }
      
      // Si el error es 404, significa que el usuario no existe
      if (axiosError.response && axiosError.response.status === 404) {
        console.log('ℹ️ Usuario STOP no encontrado con cédula:', idNumber);
        return null;
      }
      
      // Loguear el error completo para depuración
      console.error('❌ Error al buscar usuario STOP:', {
        message: axiosError.message,
        status: axiosError.response?.status,
        data: axiosError.response?.data,
        url
      });
      
      throw axiosError;
    }
  } catch (error) {
    console.error('❌ Error general en findStopUser:', error);
    throw error;
  }
};

/**
 * Actualiza la sede (branch office) de un usuario
 * @param {string} idNumber - Número de cédula
 * @param {string} branchOffice - Nuevo código de sucursal (CC)
 * @param {string} company - Compañía ('YOYO' o 'STOP')
 * @returns {Promise<Object>} - Respuesta de la actualización
 */
export const updateUserBranch = async (idNumber, branchOffice, company) => {
  try {
    let token;
    let financialEntityId;

    if (company === 'YOYO') {
      token = await getValidYoyoToken();
      financialEntityId = YOYO_CONFIG.FINANCIAL_ENTITY_ID;
    } else {
      token = await getValidStopToken();
      financialEntityId = STOP_CONFIG.FINANCIAL_ENTITY_ID;
    }

    const response = await axios.post(
      `${API_ENDPOINTS.API_BASE_URL}${API_ENDPOINTS.UPDATE_BRANCH}`,
      {
        financial_entity_id: financialEntityId,
        cedula: idNumber,
        cc: branchOffice.padStart(4, '0') // Asegura que tenga 4 dígitos
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    return response.data;
  } catch (error) {
    console.error(`Error al actualizar la sede del usuario:`, error);
    throw error;
  }
};

/**
 * Crea un nuevo usuario
 * @param {Object} userData - Datos del usuario
 * @param {string} userData.name - Nombre del usuario
 * @param {string} userData.phone - Teléfono del usuario
 * @param {string} userData.cedula - Cédula del usuario
 * @param {string} userData.cc - Código de la tienda (centro de costo)
 * @param {string} userData.password - Contraseña del usuario
 * @param {string} company - Compañía ('Yoyo' o 'Stop')
 * @returns {Promise<Object>} - Respuesta de la creación
 */
export const createUser = async (userData, company) => {
  try {
    console.log('🔍 Iniciando creación de usuario:', { userData, company });
    
    // Validar que todos los campos requeridos estén presentes
    const requiredFields = ['name', 'phone', 'cedula', 'cc', 'password'];
    const missingFields = requiredFields.filter(field => !userData[field]);
    
    if (missingFields.length > 0) {
      const errorMsg = `Campos requeridos faltantes: ${missingFields.join(', ')}`;
      console.error('❌ Error de validación:', errorMsg);
      throw new Error(errorMsg);
    }

    // Validar que el cc tenga exactamente 3 dígitos
    if (!userData.cc || userData.cc.toString().length !== 3) {
      const errorMsg = 'El código de tienda debe tener exactamente 3 dígitos';
      console.error('❌ Error de validación:', errorMsg);
      throw new Error(errorMsg);
    }
    
    let token;
    let financialEntityId;

    if (company === 'Yoyo') {
      token = await getValidYoyoToken();
      financialEntityId = YOYO_CONFIG.FINANCIAL_ENTITY_ID;
    } else {
      token = await getValidStopToken();
      financialEntityId = STOP_CONFIG.FINANCIAL_ENTITY_ID;
    }

    if (!token) {
      throw new Error(`No se pudo obtener un token válido para ${company}`);
    }

    // Preparar datos para la API
    const apiData = {
      financial_entity_id: financialEntityId,
      name: userData.name,
      phone: userData.phone,
      cedula: userData.cedula,
      role: 'premium/ecosystem_fintech:analyst', // Rol por defecto
      branch_office: userData.cc.padStart(4, '0'), // Asegurar que tenga 4 dígitos, igual que en updateUserBranch
      password: userData.password
    };

    console.log('📤 Enviando solicitud de creación:', {
      endpoint: `${API_ENDPOINTS.API_BASE_URL}${API_ENDPOINTS.CREATE_USER}`,
      data: { ...apiData, password: '***OCULTA***' }
    });

    const response = await axios.post(
      `${API_ENDPOINTS.API_BASE_URL}${API_ENDPOINTS.CREATE_USER}`,
      apiData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        timeout: 10000 // 10 segundos de timeout
      }
    );

    console.log('✅ Usuario creado exitosamente:', {
      status: response.status,
      data: response.data
    });

    return response.data;
  } catch (error) {
    console.error('❌ Error al crear usuario:', error);
    throw error;
  }
};

/**
 * Actualiza un usuario existente
 * @param {Object} userData - Datos actualizados del usuario
 * @param {string} userData.name - Nombre del usuario
 * @param {string} userData.phone - Teléfono del usuario
 * @param {string} userData.cedula - Cédula del usuario
 * @param {string} userData.cc - Código de la tienda (centro de costo)
 * @param {string} userData.password - Contraseña del usuario
 * @param {string} company - Compañía ('Yoyo' o 'Stop')
 * @returns {Promise<Object>} - Respuesta de la actualización
 */
export const updateUser = async (userData, company) => {
  try {
    console.log('🔍 Iniciando actualización de usuario:', { userData, company });
    
    // Validar que todos los campos requeridos estén presentes
    const requiredFields = ['name', 'phone', 'cedula', 'cc', 'password'];
    const missingFields = requiredFields.filter(field => !userData[field]);
    
    if (missingFields.length > 0) {
      const errorMsg = `Campos requeridos faltantes: ${missingFields.join(', ')}`;
      console.error('❌ Error de validación:', errorMsg);
      throw new Error(errorMsg);
    }

    // Validar que el cc tenga exactamente 3 dígitos
    if (!userData.cc || userData.cc.toString().length !== 3) {
      const errorMsg = 'El código de tienda debe tener exactamente 3 dígitos';
      console.error('❌ Error de validación:', errorMsg);
      throw new Error(errorMsg);
    }
    
    let token;
    let financialEntityId;

    if (company === 'Yoyo') {
      token = await getValidYoyoToken();
      financialEntityId = YOYO_CONFIG.FINANCIAL_ENTITY_ID;
    } else {
      token = await getValidStopToken();
      financialEntityId = STOP_CONFIG.FINANCIAL_ENTITY_ID;
    }

    if (!token) {
      throw new Error(`No se pudo obtener un token válido para ${company}`);
    }

    // Preparar datos para la API
    const apiData = {
      financial_entity_id: financialEntityId,
      name: userData.name,
      phone: userData.phone,
      cedula: userData.cedula,
      role: 'premium/ecosystem_fintech:analyst', // Rol por defecto
      branch_office: userData.cc.padStart(4, '0'), // Asegurar que tenga 4 dígitos, igual que en updateUserBranch
      password: userData.password
    };

    console.log('📤 Enviando solicitud de actualización:', {
      endpoint: `${API_ENDPOINTS.API_BASE_URL}${API_ENDPOINTS.UPDATE_USER}`,
      data: { ...apiData, password: '***OCULTA***' }
    });

    const response = await axios.post(
      `${API_ENDPOINTS.API_BASE_URL}${API_ENDPOINTS.UPDATE_USER}`,
      apiData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        timeout: 10000 // 10 segundos de timeout
      }
    );

    console.log('✅ Usuario actualizado exitosamente:', {
      status: response.status,
      data: response.data
    });

    return response.data;
  } catch (error) {
    console.error('❌ Error al actualizar usuario:', error);
    throw error;
  }
}; 