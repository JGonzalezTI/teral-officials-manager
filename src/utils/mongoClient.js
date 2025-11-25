import { MongoClient } from 'mongodb';

/**
 * Utilidad para gestionar el pool de conexiones a MongoDB
 * Reutiliza conexiones para evitar abrir/cerrar conexiones innecesariamente
 */

// Pool de conexión global
let client = null;
let clientPromise = null;

const MONGO_URI = process.env.MONGO_URI;
const DB_NAME = 'middleware';

/**
 * Obtiene o crea una instancia del cliente de MongoDB
 * @returns {Promise<MongoClient>} - Cliente de MongoDB
 */
export async function getMongoClient() {
  if (!MONGO_URI) {
    throw new Error('MONGO_URI no está configurada');
  }

  // En desarrollo, reutilizar la misma instancia si ya existe
  if (process.env.NODE_ENV === 'development') {
    if (!client) {
      client = new MongoClient(MONGO_URI, {
        maxPoolSize: 10,
        minPoolSize: 2,
        maxIdleTimeMS: 30000,
      });
      clientPromise = client.connect();
    }
    
    // Si la conexión está cerrada, reconectar
    if (!client.topology || !client.topology.isConnected()) {
      clientPromise = client.connect();
    }
    
    return clientPromise;
  }

  // En producción, usar el patrón de singleton para evitar crear múltiples conexiones
  if (!clientPromise) {
    client = new MongoClient(MONGO_URI, {
      maxPoolSize: 10,
      minPoolSize: 2,
      maxIdleTimeMS: 30000,
    });
    clientPromise = client.connect();
  }

  return clientPromise;
}

/**
 * Obtiene la base de datos configurada
 * @returns {Promise<Db>} - Instancia de la base de datos
 */
export async function getDatabase() {
  const client = await getMongoClient();
  return client.db(DB_NAME);
}

/**
 * Obtiene una colección específica
 * @param {string} collectionName - Nombre de la colección
 * @returns {Promise<Collection>} - Instancia de la colección
 */
export async function getCollection(collectionName) {
  const db = await getDatabase();
  return db.collection(collectionName);
}

/**
 * Cierra la conexión a MongoDB
 * Usar con cuidado, solo cuando sea absolutamente necesario
 */
export async function closeConnection() {
  if (client) {
    await client.close();
    client = null;
    clientPromise = null;
    console.log('🔒 Conexión a MongoDB cerrada');
  }
}

