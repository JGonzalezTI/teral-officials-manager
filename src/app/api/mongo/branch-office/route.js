import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';

const MONGO_URI = process.env.MONGO_URI;
const DB_NAME = 'middleware';
const COLLECTION = 'branch_office_resource';

/**
 * API route para obtener financial_entity_id por internal_code
 * GET /api/mongo/branch-office?internal_code=867
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const internalCode = searchParams.get('internal_code');

    if (!internalCode) {
      return NextResponse.json(
        { error: 'internal_code es requerido' },
        { status: 400 }
      );
    }

    if (!MONGO_URI) {
      console.error('❌ MONGO_URI no está configurada');
      return NextResponse.json(
        { error: 'Configuración de MongoDB no encontrada' },
        { status: 500 }
      );
    }

    console.log(`🔍 Buscando branch_office con internal_code: ${internalCode}`);

    const client = new MongoClient(MONGO_URI);
    
    try {
      await client.connect();
      console.log('🔗 Conectado a MongoDB');
      
      const db = client.db(DB_NAME);
      const collection = db.collection(COLLECTION);
      
      const result = await collection.findOne({ internal_code: internalCode });
      
      if (result) {
        console.log(`✅ Encontrado branch_office:`, {
          name: result.name,
          financial_entity_id: result.financial_entity_id,
          internal_code: result.internal_code
        });
        
        return NextResponse.json({
          success: true,
          data: {
            financial_entity_id: result.financial_entity_id,
            name: result.name,
            internal_code: result.internal_code,
            branch_office_id: result.branch_office_id
          }
        });
      } else {
        console.log(`❌ No se encontró branch_office con internal_code: ${internalCode}`);
        return NextResponse.json(
          { 
            success: false, 
            error: `No se encontró branch_office con código: ${internalCode}` 
          },
          { status: 404 }
        );
      }
      
    } finally {
      await client.close();
      console.log('🔒 Conexión a MongoDB cerrada');
    }

  } catch (error) {
    console.error('❌ Error consultando MongoDB:', error);
    return NextResponse.json(
      { 
        success: false,
        error: `Error consultando base de datos: ${error.message}` 
      },
      { status: 500 }
    );
  }
}

/**
 * API route para verificar conexión a MongoDB
 * GET /api/mongo/branch-office/test
 */
export async function POST(request) {
  try {
    if (!MONGO_URI) {
      return NextResponse.json(
        { success: false, error: 'MONGO_URI no está configurada' },
        { status: 500 }
      );
    }

    const client = new MongoClient(MONGO_URI);
    
    try {
      await client.connect();
      console.log('✅ Conexión a MongoDB exitosa');
      return NextResponse.json({ success: true, message: 'Conexión exitosa' });
    } catch (error) {
      console.error('❌ Error conectando a MongoDB:', error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    } finally {
      await client.close();
    }

  } catch (error) {
    console.error('❌ Error en test de conexión:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
