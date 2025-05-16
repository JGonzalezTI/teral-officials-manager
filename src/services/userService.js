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
    console.log('🔍 Iniciando actualización de sucursal para usuario:', { idNumber, branchOffice, company });
    
    let token;
    let financialEntityId;

    if (company === 'YOYO' || company === 'Yoyo') {
      console.log('📡 Obteniendo token para YOYO...');
      token = await getValidYoyoToken();
      financialEntityId = YOYO_CONFIG.FINANCIAL_ENTITY_ID;
      console.log('🔑 Token YOYO obtenido, longitud:', token?.length || 0);
    } else {
      console.log('📡 Obteniendo token para STOP...');
      token = await getValidStopToken();
      financialEntityId = STOP_CONFIG.FINANCIAL_ENTITY_ID;
      console.log('🔑 Token STOP obtenido, longitud:', token?.length || 0);
    }

    // Preparamos el payload según el formato que funciona en Postman
    const apiData = {
      financial_entity_id: financialEntityId,
      cedula: idNumber,
      cc: branchOffice // Enviar tal cual, sin formatear
    };
    
    const apiUrl = `${API_ENDPOINTS.API_BASE_URL}${API_ENDPOINTS.UPDATE_BRANCH}`;
    console.log('📤 Enviando solicitud de actualización de sucursal:', {
      url: apiUrl,
      method: 'POST',
      data: apiData
    });

    try {
      const response = await axios.post(
        apiUrl,
        apiData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      console.log('✅ Sucursal actualizada exitosamente:', {
        status: response.status,
        statusText: response.statusText,
        data: response.data
      });

      return response.data;
    } catch (axiosError) {
      console.error('❌ Error de axios al actualizar sucursal:', {
        message: axiosError.message,
        status: axiosError.response?.status,
        data: axiosError.response?.data
      });
      
      throw axiosError;
    }
  } catch (error) {
    console.error('❌ Error general al actualizar la sede del usuario:', error.message);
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
      console.log('📡 Obteniendo token para YOYO...');
      token = await getValidYoyoToken();
      financialEntityId = YOYO_CONFIG.FINANCIAL_ENTITY_ID;
      console.log('🔑 Token YOYO obtenido, longitud:', token?.length || 0);
      console.log('🏢 YOYO Financial Entity ID:', financialEntityId);
    } else {
      console.log('📡 Obteniendo token para STOP...');
      token = await getValidStopToken();
      financialEntityId = STOP_CONFIG.FINANCIAL_ENTITY_ID;
      console.log('🔑 Token STOP obtenido, longitud:', token?.length || 0);
      console.log('🏢 STOP Financial Entity ID:', financialEntityId);
    }

    if (!token) {
      throw new Error(`No se pudo obtener un token válido para ${company}`);
    }

    // Asegurar que el teléfono tenga el prefijo +57
    let formattedPhone = userData.phone;
    if (!formattedPhone.startsWith('+57')) {
      // Si ya tiene un + al inicio, reemplazarlo
      if (formattedPhone.startsWith('+')) {
        formattedPhone = '+57' + formattedPhone.substring(1);
      } else {
        // Si no tiene ningún prefijo, agregar +57
        formattedPhone = '+57' + formattedPhone;
      }
    }
    
    console.log('📱 Número de teléfono formateado:', {
      original: userData.phone,
      formatted: formattedPhone
    });

    // Preparar datos para la API - Usando EXACTAMENTE la estructura que funciona en Postman
    // IMPORTANTE: enviar branch_office como string sin formatear (no usar padStart)
    const apiData = {
      financial_entity_id: financialEntityId,
      name: userData.name,
      phone: formattedPhone, // Usar el teléfono formateado con +57
      cedula: userData.cedula,
      role: 'analyst',
      branch_office: userData.cc, // Enviar tal cual, sin padStart
      password: userData.password
    };

    // Mostrar exactamente lo que estamos enviando
    const apiUrl = `${API_ENDPOINTS.API_BASE_URL}${API_ENDPOINTS.CREATE_USER}`;
    console.log('📤 Enviando solicitud de creación:', {
      url: apiUrl,
      method: 'POST',
      headers: {
        Authorization: 'Bearer ****',
        'Content-Type': 'application/json'
      }
    });
    
    console.log('📦 Payload exacto:', JSON.stringify(apiData, null, 2));

    try {
      const response = await axios.post(
        apiUrl,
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
        statusText: response.statusText,
        data: response.data
      });

      return response.data;
    } catch (axiosError) {
      // Extraer más información de la respuesta de error
      const errorResponse = axiosError.response || {};
      
      console.error('❌ Error de axios al crear usuario:', {
        message: axiosError.message,
        status: errorResponse.status,
        statusText: errorResponse.statusText,
        data: errorResponse.data,
        headers: errorResponse.headers,
        config: {
          url: axiosError.config?.url,
          method: axiosError.config?.method,
          data: axiosError.config?.data, // Mostrar los datos enviados
          headers: {
            ...axiosError.config?.headers,
            Authorization: 'Bearer ****' // Ocultar token real
          }
        }
      });
      
      // Recomendación basada en el error
      if (errorResponse.status === 400) {
        console.error('⚠️ Posible problema con el formato de los datos enviados. Verifica la estructura requerida por el API.');
      } else if (errorResponse.status === 401 || errorResponse.status === 403) {
        console.error('⚠️ Posible problema con la autenticación o autorización. Verifica el token y los permisos.');
      }
      
      throw axiosError;
    }
  } catch (error) {
    console.error('❌ Error general al crear usuario:', error.message);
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
    const requiredFields = ['name', 'phone', 'cedula', 'cc'];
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
      console.log('📡 Obteniendo token para YOYO...');
      token = await getValidYoyoToken();
      financialEntityId = YOYO_CONFIG.FINANCIAL_ENTITY_ID;
      console.log('🔑 Token YOYO obtenido, longitud:', token?.length || 0);
      console.log('🏢 YOYO Financial Entity ID:', financialEntityId);
    } else {
      console.log('📡 Obteniendo token para STOP...');
      token = await getValidStopToken();
      financialEntityId = STOP_CONFIG.FINANCIAL_ENTITY_ID;
      console.log('🔑 Token STOP obtenido, longitud:', token?.length || 0);
      console.log('🏢 STOP Financial Entity ID:', financialEntityId);
    }

    if (!token) {
      throw new Error(`No se pudo obtener un token válido para ${company}`);
    }

    // Asegurar que el teléfono tenga el prefijo +57
    let formattedPhone = userData.phone;
    if (!formattedPhone.startsWith('+57')) {
      // Si ya tiene un + al inicio, reemplazarlo
      if (formattedPhone.startsWith('+')) {
        formattedPhone = '+57' + formattedPhone.substring(1);
      } else {
        // Si no tiene ningún prefijo, agregar +57
        formattedPhone = '+57' + formattedPhone;
      }
    }
    
    console.log('📱 Número de teléfono formateado:', {
      original: userData.phone,
      formatted: formattedPhone
    });

    // Verificar si es un cambio de contraseña
    const isPasswordChange = !!userData.password;

    // Si es un cambio de contraseña, el formato necesita ser diferente
    if (isPasswordChange) {
      // Para cambio de contraseña, usar este formato
      const apiData = {
        email: `${userData.cedula}@stopyoyo.com.co`,
        password: userData.password
      };

      // URL exacta para el cambio de contraseña
      const passwordChangeUrl = 'https://api.fintech-middleware.leancore.co/change-custom-password';

      console.log('🔐 Enviando solicitud de cambio de contraseña:', {
        url: passwordChangeUrl,
        method: 'POST',
        email: apiData.email,
        password: '****',
        empresa: company
      });

      try {
        const response = await axios.post(
          passwordChangeUrl,
          apiData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            timeout: 10000
          }
        );

        // Verificar respuesta - debe ser { "ok": true }
        if (!response.data || response.data.ok !== true) {
          console.error('❌ Respuesta inesperada al cambiar contraseña:', response.data);
          throw new Error('Respuesta inesperada al cambiar contraseña');
        }

        console.log('✅ Contraseña actualizada exitosamente:', {
          status: response.status,
          statusText: response.statusText,
          data: response.data
        });

        // Actualizar datos de usuario normalmente como segunda operación
        await updateUserData(userData, token, financialEntityId, formattedPhone);

        return response.data;
      } catch (passwordError) {
        console.error('❌ Error al actualizar contraseña:', {
          message: passwordError.message,
          status: passwordError.response?.status,
          data: passwordError.response?.data,
          url: passwordChangeUrl
        });
        throw new Error(`Error al cambiar contraseña: ${passwordError.message}`);
      }
    } else {
      // Si no es cambio de contraseña, solo actualizar datos de usuario
      return await updateUserData(userData, token, financialEntityId, formattedPhone);
    }
  } catch (error) {
    console.error('❌ Error general al actualizar usuario:', error.message);
    throw error;
  }
};

// Función auxiliar para actualizar datos del usuario
const updateUserData = async (userData, token, financialEntityId, formattedPhone) => {
  const apiData = {
    financial_entity_id: financialEntityId,
    name: userData.name,
    phone: formattedPhone, // Usar el teléfono formateado con +57
    cedula: userData.cedula,
    role: 'analyst',
    branch_office: userData.cc // Enviar tal cual, sin padStart
  };

  const apiUrl = `${API_ENDPOINTS.API_BASE_URL}${API_ENDPOINTS.UPDATE_USER}`;
  console.log('📤 Enviando solicitud de actualización de datos:', {
    url: apiUrl,
    method: 'POST',
    headers: {
      Authorization: 'Bearer ****',
      'Content-Type': 'application/json'
    }
  });
  
  console.log('📦 Payload exacto:', JSON.stringify(apiData, null, 2));

  try {
    const response = await axios.post(
      apiUrl,
      apiData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        timeout: 10000 // 10 segundos de timeout
      }
    );

    console.log('✅ Datos de usuario actualizados exitosamente:', {
      status: response.status,
      statusText: response.statusText,
      data: response.data
    });

    return response.data;
  } catch (axiosError) {
    console.error('❌ Error al actualizar datos de usuario:', {
      message: axiosError.message,
      status: axiosError.response?.status,
      data: axiosError.response?.data
    });
    throw axiosError;
  }
}; 