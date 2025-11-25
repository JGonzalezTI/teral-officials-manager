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
 * Busca un loan en un schema específico
 */
async function searchLoanInSchema(schemaName, escapedLoanId) {
  const quotedSchemaName = `"${schemaName}"`;
  
  const loanQuery = `
    SELECT * 
    FROM ${quotedSchemaName}.disbursed_loan
    WHERE id ~* $1
    LIMIT 1;
  `;
  
  try {
    const loanResult = await query(loanQuery, [escapedLoanId]);
    return loanResult.rows.length > 0 ? loanResult.rows[0] : null;
  } catch (error) {
    console.log(`⚠️ Error buscando loan en schema ${schemaName}:`, error.message);
    return null;
  }
}

/**
 * API route para actualizar el branch_office de un loan en PostgreSQL
 * POST /api/postgres/update-loan-branch
 * Body: { loan_id: string, branch_office_id: string, financial_entity_id: string }
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { loan_id, branch_office_id, financial_entity_id } = body;

    if (!loan_id) {
      return NextResponse.json(
        { error: 'loan_id es requerido' },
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

    console.log(`🔄 Actualizando branch_office del loan ${loan_id} a ${branch_office_id} en SQL`);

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

    // Escapar caracteres especiales de regex en el loanId
    const escapedLoanId = loan_id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Buscar el loan en todos los schemas disponibles (puede estar en cualquier schema)
    let loanData = null;
    let foundSchemaName = currentSchemaName;
    let foundFinancialEntityId = financial_entity_id;

    // Primero intentar en el schema sugerido
    loanData = await searchLoanInSchema(currentSchemaName, escapedLoanId);

    // Si no se encuentra, buscar en todos los schemas
    if (!loanData) {
      console.log(`⚠️ Loan no encontrado en schema ${currentSchemaName}, buscando en otros schemas...`);
      
      const allFinancialEntityIds = await getAllFinancialEntityIds();
      
      for (const feId of allFinancialEntityIds) {
        if (feId === financial_entity_id) continue; // Ya lo intentamos
        
        const schemaName = `fintech_${feId.replace(/-/g, '_')}`;
        loanData = await searchLoanInSchema(schemaName, escapedLoanId);
        
        if (loanData) {
          foundSchemaName = schemaName;
          foundFinancialEntityId = feId;
          console.log(`✅ Loan encontrado en schema alternativo: ${schemaName}`);
          break;
        }
      }
    }

    if (!loanData) {
      return NextResponse.json(
        { error: `Loan con ID ${loan_id} no encontrado en ningún schema` },
        { status: 404 }
      );
    }

    // Verificar si el financial_entity_id del nuevo branch_office es diferente al del loan actual
    // Si es diferente, necesita traslado
    const needsTransfer = newFinancialEntityId !== foundFinancialEntityId;

    if (needsTransfer) {
      console.log(`🔄 Trasladando loan de schema ${foundSchemaName} a ${newSchemaName}`);

      // Insertar en el nuevo schema
      const newQuotedSchema = `"${newSchemaName}"`;
      
      // Construir el INSERT con los campos principales del loan, actualizando branch_office y financial_entity_id
      const insertQuery = `
        INSERT INTO ${newQuotedSchema}.disbursed_loan (
          id, user_id, financial_entity_id, loan_product_name, promissory_note_number,
          loan_type, amount, principal, interest_rate, interest_rate_basis, term,
          initial_term, payment_amount, payment_frequency, period, assignment_date,
          disbursement_date, cut_off_date, limit_arrear_days, payment_date,
          limit_payment_date, grace_period, grace_period_interest_payment,
          interest_free_period, disbursed, billing_interval_type, arrear_interest_rate,
          arrear_interest_rate_basis, arrear_max_interest_rate, tax_rate, status,
          user_nid, created_by, branch_office, guarantee, additional_data, pending_payments
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18,
          $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31, $32, $33, $34,
          $35, $36, $37
        )
        ON CONFLICT (id) DO UPDATE SET
          branch_office = EXCLUDED.branch_office,
          financial_entity_id = EXCLUDED.financial_entity_id;
      `;

      const values = [
        loanData.id,
        loanData.user_id,
        newFinancialEntityId, // Actualizar financial_entity_id
        loanData.loan_product_name,
        loanData.promissory_note_number,
        loanData.loan_type,
        loanData.amount,
        loanData.principal,
        loanData.interest_rate,
        loanData.interest_rate_basis,
        loanData.term,
        loanData.initial_term,
        loanData.payment_amount,
        loanData.payment_frequency,
        loanData.period,
        loanData.assignment_date,
        loanData.disbursement_date,
        loanData.cut_off_date,
        loanData.limit_arrear_days,
        loanData.payment_date,
        loanData.limit_payment_date,
        loanData.grace_period,
        loanData.grace_period_interest_payment,
        loanData.interest_free_period,
        loanData.disbursed,
        loanData.billing_interval_type,
        loanData.arrear_interest_rate,
        loanData.arrear_interest_rate_basis,
        loanData.arrear_max_interest_rate,
        loanData.tax_rate,
        loanData.status,
        loanData.user_nid,
        loanData.created_by,
        branch_office_id, // Actualizar branch_office
        loanData.guarantee ? JSON.stringify(loanData.guarantee) : null,
        loanData.additional_data ? JSON.stringify(loanData.additional_data) : null,
        loanData.pending_payments
      ];

      await query(insertQuery, values);

      // Eliminar del schema anterior (donde se encontró)
      const foundQuotedSchema = `"${foundSchemaName}"`;
      const deleteQuery = `
        DELETE FROM ${foundQuotedSchema}.disbursed_loan
        WHERE id ~* $1;
      `;

      await query(deleteQuery, [escapedLoanId]);

      console.log(`✅ Loan trasladado exitosamente de ${currentSchemaName} a ${newSchemaName}`);

      return NextResponse.json({
        success: true,
        message: 'Loan trasladado exitosamente a nuevo schema',
        data: {
          loan_id,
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
      // loanData ya fue encontrado arriba
      const currentLoan = loanData;
      const quotedSchemaName = `"${foundSchemaName}"`;

      // Si ya tiene el mismo branch_office, retornar sin cambios
      if (currentLoan.branch_office === branch_office_id) {
        return NextResponse.json({
          success: true,
          message: 'El loan ya tenía este branch_office asignado',
          data: { loan_id, branch_office_id, schema: currentSchemaName }
        });
      }

      // Actualizar el loan
      const updateQuery = `
        UPDATE ${quotedSchemaName}.disbursed_loan
        SET branch_office = $1
        WHERE id ~* $2;
      `;

      const updateResult = await query(updateQuery, [branch_office_id, escapedLoanId]);

      if (updateResult.rowCount === 0) {
        return NextResponse.json(
          { error: 'No se pudo actualizar el loan' },
          { status: 500 }
        );
      }

      console.log(`✅ Branch office del loan actualizado exitosamente en SQL`);

      return NextResponse.json({
        success: true,
        message: 'Branch office del loan actualizado exitosamente en SQL',
        data: {
          loan_id,
          branch_office_id,
          previous_branch_office: currentLoan.branch_office,
          schema: currentSchemaName,
          transferred: false
        }
      });
    }

  } catch (error) {
    console.error('❌ Error actualizando branch_office del loan en SQL:', error);
    return NextResponse.json(
      { 
        success: false,
        error: `Error actualizando branch_office: ${error.message}` 
      },
      { status: 500 }
    );
  }
}

