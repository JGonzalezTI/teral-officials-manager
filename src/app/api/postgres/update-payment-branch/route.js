import { NextResponse } from 'next/server';
import { query } from '../../../../utils/postgresClient';
import { getCollection } from '../../../../utils/mongoClient';

const BRANCH_OFFICE_COLLECTION = 'branch_office_resource';

/**
 * Obtiene todos los financial_entity_id disponibles en PostgreSQL
 */
async function getAllFinancialEntityIds() {
  try {
    const schemasQuery = `
      SELECT schema_name 
      FROM information_schema.schemata 
      WHERE schema_name LIKE 'fintech_%'
      ORDER BY schema_name;
    `;
    
    const result = await query(schemasQuery);
    
    const financialEntityIds = result.rows.map(row => {
      return row.schema_name.replace(/^fintech_/, '').replace(/_/g, '-');
    });
    
    return financialEntityIds;
  } catch (error) {
    console.error('❌ Error obteniendo financial_entity_id de PostgreSQL:', error);
    return [];
  }
}

/**
 * Busca un payment en un schema específico
 */
async function searchPaymentInSchema(schemaName, escapedPaymentId) {
  const quotedSchemaName = `"${schemaName}"`;
  
  const paymentQuery = `
    SELECT * 
    FROM ${quotedSchemaName}.payment
    WHERE id ~* $1
    LIMIT 1;
  `;
  
  try {
    const paymentResult = await query(paymentQuery, [escapedPaymentId]);
    return paymentResult.rows.length > 0 ? paymentResult.rows[0] : null;
  } catch (error) {
    console.log(`⚠️ Error buscando payment en schema ${schemaName}:`, error.message);
    return null;
  }
}

/**
 * API route para actualizar el branch_office de un payment en PostgreSQL
 * POST /api/postgres/update-payment-branch
 * Body: { payment_id: string, branch_office_id: string, financial_entity_id: string }
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { payment_id, branch_office_id, financial_entity_id } = body;

    if (!payment_id) {
      return NextResponse.json(
        { error: 'payment_id es requerido' },
        { status: 400 }
      );
    }

    if (!branch_office_id) {
      return NextResponse.json(
        { error: 'branch_office_id es requerido' },
        { status: 400 }
      );
    }

    if (!financial_entity_id) {
      return NextResponse.json(
        { error: 'financial_entity_id es requerido para determinar el schema' },
        { status: 400 }
      );
    }

    console.log(`🔄 Actualizando branch_office del payment ${payment_id} a ${branch_office_id} en SQL`);

    // Obtener el financial_entity_id del nuevo branch_office desde MongoDB
    const branchOfficeCollection = await getCollection(BRANCH_OFFICE_COLLECTION);
    const newBranchOffice = await branchOfficeCollection.findOne({
      branch_office_id: branch_office_id
    });

    if (!newBranchOffice) {
      return NextResponse.json(
        { error: `Branch office con ID ${branch_office_id} no encontrado en MongoDB` },
        { status: 404 }
      );
    }

    const newFinancialEntityId = newBranchOffice.financial_entity_id;
    const newSchemaName = `fintech_${newFinancialEntityId.replace(/-/g, '_')}`;
    const currentSchemaName = `fintech_${financial_entity_id.replace(/-/g, '_')}`;

    // Escapar caracteres especiales de regex en el paymentId
    const escapedPaymentId = payment_id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Buscar el payment en todos los schemas disponibles (puede estar en cualquier schema)
    let paymentData = null;
    let foundSchemaName = currentSchemaName;
    let foundFinancialEntityId = financial_entity_id;

    // Primero intentar en el schema sugerido
    paymentData = await searchPaymentInSchema(currentSchemaName, escapedPaymentId);

    // Si no se encuentra, buscar en todos los schemas
    if (!paymentData) {
      console.log(`⚠️ Payment no encontrado en schema ${currentSchemaName}, buscando en otros schemas...`);
      
      const allFinancialEntityIds = await getAllFinancialEntityIds();
      
      for (const feId of allFinancialEntityIds) {
        if (feId === financial_entity_id) continue; // Ya lo intentamos
        
        const schemaName = `fintech_${feId.replace(/-/g, '_')}`;
        paymentData = await searchPaymentInSchema(schemaName, escapedPaymentId);
        
        if (paymentData) {
          foundSchemaName = schemaName;
          foundFinancialEntityId = feId;
          console.log(`✅ Payment encontrado en schema alternativo: ${schemaName}`);
          break;
        }
      }
    }

    if (!paymentData) {
      return NextResponse.json(
        { error: `Payment con ID ${payment_id} no encontrado en ningún schema` },
        { status: 404 }
      );
    }

    // Verificar si el financial_entity_id del nuevo branch_office es diferente al del payment actual
    // Si es diferente, necesita traslado
    const needsTransfer = newFinancialEntityId !== foundFinancialEntityId;

    if (needsTransfer) {
      console.log(`🔄 Trasladando payment de schema ${foundSchemaName} a ${newSchemaName}`);

      // Insertar en el nuevo schema
      const newQuotedSchema = `"${newSchemaName}"`;
      
      // Construir el INSERT con los campos principales del payment, actualizando branch_office y financial_entity_id
      const insertQuery = `
        INSERT INTO ${newQuotedSchema}.payment (
          id, date, amount, loan_id, user_id, user_name, financial_entity_id,
          loan_product_name, payment_type, payment_support, payment_support_description,
          transactions, loan_db_version, full_payment, user_nid, created_by, branch_office
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17
        )
        ON CONFLICT (id) DO UPDATE SET
          branch_office = EXCLUDED.branch_office,
          financial_entity_id = EXCLUDED.financial_entity_id;
      `;

      const values = [
        paymentData.id,
        paymentData.date,
        paymentData.amount,
        paymentData.loan_id,
        paymentData.user_id,
        paymentData.user_name,
        newFinancialEntityId, // Actualizar financial_entity_id
        paymentData.loan_product_name,
        paymentData.payment_type,
        paymentData.payment_support,
        paymentData.payment_support_description,
        paymentData.transactions ? JSON.stringify(paymentData.transactions) : null,
        paymentData.loan_db_version,
        paymentData.full_payment,
        paymentData.user_nid,
        paymentData.created_by,
        branch_office_id // Actualizar branch_office
      ];

      await query(insertQuery, values);

      // Eliminar del schema anterior (donde se encontró)
      const foundQuotedSchema = `"${foundSchemaName}"`;
      const deleteQuery = `
        DELETE FROM ${foundQuotedSchema}.payment
        WHERE id ~* $1;
      `;

      await query(deleteQuery, [escapedPaymentId]);

      console.log(`✅ Payment trasladado exitosamente de ${currentSchemaName} a ${newSchemaName}`);

      return NextResponse.json({
        success: true,
        message: 'Payment trasladado exitosamente a nuevo schema',
        data: {
          payment_id,
          branch_office_id,
          previous_schema: foundSchemaName,
          new_schema: newSchemaName,
          previous_financial_entity_id: foundFinancialEntityId,
          new_financial_entity_id: newFinancialEntityId,
          transferred: true
        }
      });
    } else {
      // Mismo financial_entity_id, solo actualizar branch_office
      // paymentData ya fue encontrado arriba
      const currentPayment = paymentData;
      const quotedSchemaName = `"${foundSchemaName}"`;

      // Si ya tiene el mismo branch_office, retornar sin cambios
      if (currentPayment.branch_office === branch_office_id) {
        return NextResponse.json({
          success: true,
          message: 'El payment ya tenía este branch_office asignado',
          data: { payment_id, branch_office_id, schema: currentSchemaName }
        });
      }

      // Actualizar el payment
      const updateQuery = `
        UPDATE ${quotedSchemaName}.payment
        SET branch_office = $1
        WHERE id ~* $2;
      `;

      const updateResult = await query(updateQuery, [branch_office_id, escapedPaymentId]);

      if (updateResult.rowCount === 0) {
        return NextResponse.json(
          { error: 'No se pudo actualizar el payment' },
          { status: 500 }
        );
      }

      console.log(`✅ Branch office del payment actualizado exitosamente en SQL`);

      return NextResponse.json({
        success: true,
        message: 'Branch office del payment actualizado exitosamente en SQL',
        data: {
          payment_id,
          branch_office_id,
          previous_branch_office: currentPayment.branch_office,
          schema: currentSchemaName,
          transferred: false
        }
      });
    }

  } catch (error) {
    console.error('❌ Error actualizando branch_office del payment en SQL:', error);
    return NextResponse.json(
      { 
        success: false,
        error: `Error actualizando branch_office: ${error.message}` 
      },
      { status: 500 }
    );
  }
}

