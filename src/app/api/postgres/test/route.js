import { NextResponse } from 'next/server';
import { getPostgressClient, query, testConnection } from '../../../../utils/postgresClient';

/**
 * API route para verificar conexión a PostgreSQL
 * POST /api/postgres/test
 */
export async function POST(request) {
  try {
    // Probar la conexión y obtener información
    const result = await query('SELECT NOW() as current_time, version() as postgres_version');
    
    console.log('✅ Conexión a PostgreSQL exitosa');
    console.log('📊 Información de PostgreSQL:', {
      currentTime: result.rows[0]?.current_time,
      version: result.rows[0]?.postgres_version?.split(' ')[0] + ' ' + result.rows[0]?.postgres_version?.split(' ')[1]
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Conexión exitosa',
      data: {
        currentTime: result.rows[0]?.current_time,
        version: result.rows[0]?.postgres_version
      }
    });
  } catch (error) {
    console.error('❌ Error conectando a PostgreSQL:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error.message,
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}

/**
 * API route para obtener información de la base de datos
 * GET /api/postgres/test
 */
export async function GET(request) {
  try {
    // Obtener información de la base de datos
    const dbInfo = await query(`
      SELECT 
        current_database() as database_name,
        current_user as current_user,
        version() as version,
        NOW() as server_time
    `);

    console.log('✅ Información de PostgreSQL obtenida');

    return NextResponse.json({
      success: true,
      data: {
        database: dbInfo.rows[0]
      }
    });
  } catch (error) {
    console.error('❌ Error obteniendo información de PostgreSQL:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error.message 
      },
      { status: 500 }
    );
  }
}

