import { Client } from 'pg';

/**
 * Utilidad para gestionar conexiones a PostgreSQL
 */

// Obtener la URI de PostgreSQL desde variables de entorno
const POSTGRES_URI = process.env.POSTGRES_URI;

/**
 * Obtiene una conexión a PostgreSQL
 * @returns {Promise<Client>} - Cliente de PostgreSQL
 */
export async function getPostgressClient() {
  // Validar que tenemos la configuración necesaria
  if (!POSTGRES_URI) {
    throw new Error('POSTGRES_URI no está configurada. Configure la variable de entorno POSTGRES_URI');
  }

  // Crear cliente con configuración básica
  const client = new Client({
    connectionString: POSTGRES_URI,
    ssl: {
      rejectUnauthorized: false // Permitir certificados auto-firmados
    }
  });

  // Intentar conectar
  try {
    await client.connect();
    console.log('✅ Conexión a PostgreSQL establecida exitosamente');
    return client;
  } catch (error) {
    console.error('❌ Error al conectar con PostgreSQL:', error);
    
    // Si el error es por falta de SSL, intentar con SSL explícito
    if ((error.code === '28000' || error.message.includes('pg_hba.conf') || error.message.includes('no encryption')) 
        && !POSTGRES_URI.includes('sslmode=')) {
      
      console.log('🔄 Intentando reconectar con SSL...');
      
      // Crear nuevo cliente con SSL
      const sslClient = new Client({
        connectionString: POSTGRES_URI,
        ssl: {
          rejectUnauthorized: false
        }
      });
      
      try {
        await sslClient.connect();
        console.log('✅ Conexión a PostgreSQL establecida exitosamente con SSL');
        return sslClient;
      } catch (sslError) {
        throw sslError;
      }
    }
    
    throw error;
  }
}

/**
 * Ejecuta una query en PostgreSQL
 * @param {string} queryText - Query SQL a ejecutar
 * @param {Array} params - Parámetros para la query (opcional)
 * @returns {Promise<Object>} - Resultado de la query
 */
export async function query(queryText, params = []) {
  const client = await getPostgressClient();
  try {
    const result = await client.query(queryText, params);
    await client.end();
    return result;
  } catch (error) {
    await client.end();
    console.error('❌ Error ejecutando query PostgreSQL:', error);
    throw error;
  }
}

/**
 * Prueba la conexión a PostgreSQL
 * @returns {Promise<Object>} - Resultado de la prueba
 */
export async function testConnection() {
  const client = await getPostgressClient();
  try {
    const res = await client.query('SELECT NOW()');
    console.log('✅ Prueba de conexión exitosa:', res.rows);
    await client.end();
    return res.rows;
  } catch (error) {
    await client.end();
    console.error('❌ Error en prueba de conexión:', error);
    throw error;
  }
}
