import axios from 'axios';

/**
 * Obtiene el financial_entity_id desde MongoDB usando el internal_code
 * @param {string} internalCode - Código interno de la tienda
 * @returns {Promise<string|null>} - financial_entity_id o null si no se encuentra
 */
export const getFinancialEntityByInternalCode = async (internalCode) => {
  try {
    console.log(`🔍 Consultando API para internal_code: ${internalCode}`);
    
    const response = await axios.get(`/api/mongo/branch-office?internal_code=${encodeURIComponent(internalCode)}`);
    
    if (response.data.success) {
      console.log(`✅ Financial entity ID obtenido:`, response.data.data);
      return response.data.data.financial_entity_id;
    } else {
      console.log(`❌ No se encontró branch_office:`, response.data.error);
      return null;
    }
    
  } catch (error) {
    console.error('❌ Error consultando API MongoDB:', error);
    
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;
      
      if (status === 404) {
        console.log(`❌ No se encontró branch_office con código: ${internalCode}`);
        return null;
      }
      
      throw new Error(`Error del servidor (${status}): ${data.error || 'Error desconocido'}`);
    } else if (error.request) {
      throw new Error('Error de conexión con el servidor MongoDB');
    } else {
      throw new Error(`Error consultando MongoDB: ${error.message}`);
    }
  }
};

/**
 * Verifica la conexión a MongoDB
 * @returns {Promise<boolean>} - true si la conexión es exitosa
 */
export const testMongoConnection = async () => {
  try {
    console.log('🔍 Probando conexión a MongoDB...');
    
    const response = await axios.post('/api/mongo/branch-office');
    
    if (response.data.success) {
      console.log('✅ Conexión a MongoDB exitosa');
      return true;
    } else {
      console.error('❌ Error en conexión MongoDB:', response.data.error);
      return false;
    }
    
  } catch (error) {
    console.error('❌ Error probando conexión MongoDB:', error);
    return false;
  }
};
