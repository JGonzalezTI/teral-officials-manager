/**
 * Utilidades de validación para el sistema de gestión de funcionarios
 */

/**
 * Valida que el nombre sea válido
 * @param {string} name - Nombre a validar
 * @returns {Object} - { isValid: boolean, message: string }
 */
export const validateName = (name) => {
  if (!name || !name.trim()) {
    return { isValid: false, message: 'El nombre es requerido' };
  }
  
  if (name.trim().length < 2) {
    return { isValid: false, message: 'El nombre debe tener al menos 2 caracteres' };
  }
  
  if (name.trim().length > 100) {
    return { isValid: false, message: 'El nombre no puede exceder 100 caracteres' };
  }
  
  // Validar que solo contenga letras, espacios y algunos caracteres especiales
  // Incluye todas las letras con tildes, diéresis y caracteres especiales del español
  const nameRegex = /^[a-zA-ZáéíóúÁÉÍÓÚàèìòùÀÈÌÒÙäëïöüÄËÏÖÜâêîôûÂÊÎÔÛñÑçÇ\s\-\.']+$/;
  if (!nameRegex.test(name.trim())) {
    return { isValid: false, message: 'El nombre contiene caracteres inválidos' };
  }
  
  return { isValid: true, message: '' };
};

/**
 * Valida que la cédula sea válida
 * @param {string} cedula - Cédula a validar (puede incluir sufijos _0 o _1 para funcionarios con acceso a múltiples marcas)
 * @returns {Object} - { isValid: boolean, message: string }
 */
export const validateCedula = (cedula) => {
  if (!cedula || !cedula.trim()) {
    return { isValid: false, message: 'La cédula es requerida' };
  }
  
  // Permitir números y guión bajo (para sufijos _0, _1)
  const cleanCedula = cedula.trim();
  
  // Validar formato: números con posible sufijo _0 o _1
  if (!/^\d+(_[0-9])?$/.test(cleanCedula)) {
    return { isValid: false, message: 'La cédula debe contener solo números (opcionalmente con sufijo _0 o _1)' };
  }
  
  // Extraer la parte numérica (sin el sufijo) para validar longitud
  const numericPart = cleanCedula.split('_')[0];
  
  if (numericPart.length < 6) {
    return { isValid: false, message: 'La cédula debe tener al menos 6 dígitos' };
  }
  
  if (numericPart.length > 12) {
    return { isValid: false, message: 'La cédula no puede exceder 12 dígitos' };
  }
  
  return { isValid: true, message: '', cleanValue: cleanCedula };
};

/**
 * Valida que el teléfono sea válido
 * @param {string} phone - Teléfono a validar
 * @returns {Object} - { isValid: boolean, message: string, formattedValue: string }
 */
export const validatePhone = (phone) => {
  if (!phone || !phone.trim()) {
    return { isValid: false, message: 'El teléfono es requerido' };
  }
  
  // Remover espacios, guiones y paréntesis
  const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
  
  // Si ya tiene +57, mantenerlo tal como está
  if (cleanPhone.startsWith('+57')) {
    const numberPart = cleanPhone.substring(3);
    if (numberPart.length > 0 && /^\d+$/.test(numberPart)) {
      return { 
        isValid: true, 
        message: '', 
        formattedValue: cleanPhone 
      };
    }
  }
  
  // Si no tiene prefijo, asumir que es número colombiano y agregar +57
  if (/^\d+$/.test(cleanPhone) && cleanPhone.length > 0) {
    return { 
      isValid: true, 
      message: '', 
      formattedValue: '+57' + cleanPhone 
    };
  }
  
  return { 
    isValid: false, 
    message: 'El teléfono debe contener solo números' 
  };
};

/**
 * Valida que el código de tienda sea válido
 * @param {string|number} branchOffice - Código de tienda a validar
 * @returns {Object} - { isValid: boolean, message: string }
 */
export const validateBranchOffice = (branchOffice) => {
  if (!branchOffice) {
    return { isValid: false, message: 'El código de tienda es requerido' };
  }
  
  const cleanCode = branchOffice.toString().replace(/\D/g, '');
  
  if (cleanCode.length !== 3) {
    return { isValid: false, message: 'El código de tienda debe tener exactamente 3 dígitos' };
  }
  
  if (!/^\d{3}$/.test(cleanCode)) {
    return { isValid: false, message: 'El código de tienda solo puede contener números' };
  }
  
  return { isValid: true, message: '', cleanValue: cleanCode };
};

/**
 * Valida que la contraseña sea válida
 * @param {string} password - Contraseña a validar
 * @returns {Object} - { isValid: boolean, message: string }
 */
export const validatePassword = (password) => {
  if (!password || !password.trim()) {
    return { isValid: false, message: 'La contraseña es requerida' };
  }
  
  if (password.length < 6) {
    return { isValid: false, message: 'La contraseña debe tener al menos 6 caracteres' };
  }
  
  if (password.length > 50) {
    return { isValid: false, message: 'La contraseña no puede exceder 50 caracteres' };
  }
  
  // Validar que tenga al menos una letra y un número
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  
  if (!hasLetter) {
    return { isValid: false, message: 'La contraseña debe contener al menos una letra' };
  }
  
  if (!hasNumber) {
    return { isValid: false, message: 'La contraseña debe contener al menos un número' };
  }
  
  return { isValid: true, message: '' };
};

/**
 * Valida que la empresa sea válida (ahora opcional)
 * @param {string} company - Empresa a validar
 * @returns {Object} - { isValid: boolean, message: string }
 */
export const validateCompany = (company) => {
  // Empresa ahora es opcional, se obtiene automáticamente desde MongoDB
  if (!company || !company.trim()) {
    return { isValid: true, message: '', cleanValue: '' };
  }
  
  const validCompanies = ['STOP', 'YOYO'];
  const upperCompany = company.toUpperCase().trim();
  
  if (!validCompanies.includes(upperCompany)) {
    return { isValid: false, message: 'La empresa debe ser STOP o YOYO' };
  }
  
  return { isValid: true, message: '', cleanValue: upperCompany };
};

/**
 * Valida que el código de tienda sea válido (ahora obligatorio)
 * @param {string|number} codigoTienda - Código de tienda a validar
 * @returns {Object} - { isValid: boolean, message: string }
 */
export const validateCodigoTienda = (codigoTienda) => {
  if (!codigoTienda) {
    return { isValid: false, message: 'El código de tienda es requerido' };
  }
  
  const cleanCode = codigoTienda.toString().trim();
  
  if (cleanCode.length === 0) {
    return { isValid: false, message: 'El código de tienda no puede estar vacío' };
  }
  
  return { isValid: true, message: '', cleanValue: cleanCode };
};

/**
 * Valida todos los campos de un funcionario
 * @param {Object} officialData - Datos del funcionario a validar
 * @returns {Object} - { isValid: boolean, errors: Object, cleanData: Object }
 */
export const validateOfficialData = (officialData) => {
  const errors = {};
  const cleanData = {};
  let isValid = true;
  
  // Validar nombre
  const nameValidation = validateName(officialData.name);
  if (!nameValidation.isValid) {
    errors.name = nameValidation.message;
    isValid = false;
  } else {
    cleanData.name = officialData.name.trim();
  }
  
  // Validar cédula
  const cedulaValidation = validateCedula(officialData.cedula);
  if (!cedulaValidation.isValid) {
    errors.cedula = cedulaValidation.message;
    isValid = false;
  } else {
    cleanData.cedula = cedulaValidation.cleanValue;
  }
  
  // Validar teléfono
  const phoneValidation = validatePhone(officialData.phone);
  if (!phoneValidation.isValid) {
    errors.phone = phoneValidation.message;
    isValid = false;
  } else {
    cleanData.phone = phoneValidation.formattedValue;
  }
  
  // Validar código de tienda (obligatorio)
  const codigoTiendaValidation = validateCodigoTienda(officialData.codigo_tienda);
  if (!codigoTiendaValidation.isValid) {
    errors.codigo_tienda = codigoTiendaValidation.message;
    isValid = false;
  } else {
    cleanData.codigo_tienda = codigoTiendaValidation.cleanValue;
    // Mapear codigo_tienda a branchOffice para compatibilidad con el API
    cleanData.branchOffice = codigoTiendaValidation.cleanValue;
  }
  
  // Validar contraseña
  const passwordValidation = validatePassword(officialData.password);
  if (!passwordValidation.isValid) {
    errors.password = passwordValidation.message;
    isValid = false;
  } else {
    cleanData.password = officialData.password;
  }
  
  // Validar empresa (ahora opcional)
  const companyValidation = validateCompany(officialData.company);
  if (!companyValidation.isValid) {
    errors.company = companyValidation.message;
    isValid = false;
  } else {
    cleanData.company = companyValidation.cleanValue;
  }
  
  return {
    isValid,
    errors,
    cleanData
  };
};

/**
 * Valida solo la contraseña para actualización
 * @param {string} password - Contraseña a validar
 * @returns {Object} - { isValid: boolean, message: string }
 */
export const validatePasswordUpdate = (password) => {
  return validatePassword(password);
};

/**
 * Formatea un número de teléfono para mostrar
 * @param {string} phone - Teléfono a formatear
 * @returns {string} - Teléfono formateado
 */
export const formatPhoneForDisplay = (phone) => {
  if (!phone) return '';
  
  const cleanPhone = phone.replace(/\D/g, '');
  
  if (cleanPhone.startsWith('57') && cleanPhone.length === 12) {
    // Formato: +57 (XXX) XXX-XXXX
    const areaCode = cleanPhone.substring(2, 5);
    const firstPart = cleanPhone.substring(5, 8);
    const secondPart = cleanPhone.substring(8);
    return `+57 (${areaCode}) ${firstPart}-${secondPart}`;
  }
  
  return phone;
};

/**
 * Formatea una cédula para mostrar
 * @param {string} cedula - Cédula a formatear (puede incluir sufijos _0 o _1)
 * @returns {string} - Cédula formateada
 */
export const formatCedulaForDisplay = (cedula) => {
  if (!cedula) return '';
  
  // Mantener el sufijo si existe (_0 o _1)
  const parts = cedula.split('_');
  const numericPart = parts[0].replace(/\D/g, '');
  const suffix = parts[1] ? `_${parts[1]}` : '';
  
  // Formatear con puntos cada 3 dígitos desde el final
  const formatted = numericPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  
  return formatted + suffix;
};
