import { NextResponse } from 'next/server';
import { query } from '../../../../utils/postgresClient';

/**
 * API route para obtener el esquema de una tabla en PostgreSQL
 * GET /api/postgres/table-schema?schema=fintech_f0f6b280_b6f8_4b2c_ba3c_0ead0c15590e&table=disbursed_loan
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const schema = searchParams.get('schema') || 'fintech_f0f6b280_b6f8_4b2c_ba3c_0ead0c15590e';
    const tableName = searchParams.get('table') || 'disbursed_loan';

    if (!tableName) {
      return NextResponse.json(
        { error: 'El parámetro table es requerido' },
        { status: 400 }
      );
    }

    console.log(`🔍 Obteniendo esquema de la tabla: ${schema}.${tableName}`);

    // Query para obtener información de las columnas
    const sqlQuery = `
      SELECT 
        column_name, 
        data_type,
        character_maximum_length,
        is_nullable,
        column_default
      FROM information_schema.columns
      WHERE table_schema = $1
        AND table_name = $2
      ORDER BY ordinal_position;
    `;

    const result = await query(sqlQuery, [schema, tableName]);

    if (result.rows.length === 0) {
      return NextResponse.json(
        { 
          success: false,
          error: `No se encontró la tabla ${schema}.${tableName}` 
        },
        { status: 404 }
      );
    }

    console.log(`✅ Esquema obtenido: ${result.rows.length} columnas encontradas`);

    return NextResponse.json({
      success: true,
      data: {
        schema: schema,
        table: tableName,
        columns: result.rows,
        totalColumns: result.rows.length
      }
    });

  } catch (error) {
    console.error('❌ Error obteniendo esquema de tabla:', error);
    return NextResponse.json(
      { 
        success: false,
        error: `Error consultando base de datos: ${error.message}` 
      },
      { status: 500 }
    );
  }
}


