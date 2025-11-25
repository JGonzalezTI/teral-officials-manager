import { NextResponse } from 'next/server';
import { query } from '../../../../utils/postgresClient';
import { getCollection } from '../../../../utils/mongoClient';

const BRANCH_OFFICE_COLLECTION = 'branch_office_resource';

/**
 * Obtiene todos los financial_entity_id disponibles en PostgreSQL
 * buscando todos los schemas que empiezan con "fintech_"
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
    
    // Convertir nombres de schema a financial_entity_id (reemplazar guiones bajos por guiones)
    const financialEntityIds = result.rows.map(row => {
      // Remover el prefijo "fintech_" y convertir guiones bajos a guiones
      return row.schema_name.replace(/^fintech_/, '').replace(/_/g, '-');
    });
    
    console.log(`📋 Encontrados ${financialEntityIds.length} financial_entity_id en PostgreSQL`);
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
    SELECT 
      id,
      branch_office,
      amount,
      principal,
      interest_rate,
      term,
      status,
      financial_entity_id,
      user_id,
      loan_product_name,
      disbursement_date,
      created_by
    FROM ${quotedSchemaName}.disbursed_loan
    WHERE id ~* $1
    LIMIT 1;
  `;
  
  try {
    const loanResult = await query(loanQuery, [escapedLoanId]);
    return loanResult.rows.length > 0 ? loanResult.rows[0] : null;
  } catch (error) {
    // Si el schema no existe o hay otro error, retornar null
    console.log(`⚠️ Error buscando en schema ${schemaName}:`, error.message);
    return null;
  }
}

/**
 * Busca pagos en un schema específico
 */
async function searchPaymentsInSchema(schemaName, escapedLoanId) {
  const quotedSchemaName = `"${schemaName}"`;
  
  const paymentsQuery = `
    SELECT 
      id,
      date,
      amount,
      loan_id,
      user_id,
      user_name,
      financial_entity_id,
      loan_product_name,
      payment_type,
      branch_office,
      full_payment,
      created_by
    FROM ${quotedSchemaName}.payment
    WHERE loan_id ~* $1
    ORDER BY date DESC;
  `;
  
  try {
    const paymentsResult = await query(paymentsQuery, [escapedLoanId]);
    return paymentsResult.rows;
  } catch (error) {
    console.log(`⚠️ Error buscando pagos en schema ${schemaName}:`, error.message);
    return [];
  }
}

/**
 * Busca pagos en todos los schemas disponibles
 */
async function searchPaymentsInAllSchemas(escapedLoanId) {
  const allFinancialEntityIds = await getAllFinancialEntityIds();
  let allPayments = [];
  
  for (const feId of allFinancialEntityIds) {
    const schemaName = `fintech_${feId.replace(/-/g, '_')}`;
    const payments = await searchPaymentsInSchema(schemaName, escapedLoanId);
    
    if (payments.length > 0) {
      console.log(`📊 Encontrados ${payments.length} pagos en schema ${schemaName}`);
      allPayments = allPayments.concat(payments);
    }
  }
  
  return allPayments;
}

/**
 * API route para obtener información de un crédito (loan) y su sede en PostgreSQL
 * GET /api/postgres/loan-info?loan_id=123456&financial_entity_id=f0f6b280-b6f8-4b2c-ba3c-0ead0c15590e
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const loanId = searchParams.get('loan_id');
    const financialEntityId = searchParams.get('financial_entity_id');

    if (!loanId) {
      return NextResponse.json(
        { error: 'loan_id es requerido' },
        { status: 400 }
      );
    }

    if (!financialEntityId) {
      return NextResponse.json(
        { error: 'financial_entity_id es requerido para determinar el schema' },
        { status: 400 }
      );
    }

    // Escapar caracteres especiales de regex en el loanId
    // Los caracteres especiales en regex de PostgreSQL son: . * + ? ^ $ { } [ ] ( ) | \
    const escapedLoanId = loanId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    
    // Construir el nombre del schema inicial: fintech_{financial_entity_id}
    // Reemplazar guiones por guiones bajos ya que PostgreSQL usa guiones bajos en los nombres de schema
    const initialSchemaName = `fintech_${financialEntityId.replace(/-/g, '_')}`;
    
    console.log(`🔍 Buscando loan con ID: ${loanId} en schema inicial: ${initialSchemaName} (usando expresión regular)`);

    // Intentar buscar primero en el schema sugerido
    let loan = await searchLoanInSchema(initialSchemaName, escapedLoanId);
    let foundSchemaName = initialSchemaName;
    let foundFinancialEntityId = financialEntityId;

    // Si no se encuentra en el schema inicial, buscar en todos los schemas disponibles
    if (!loan) {
      console.log(`⚠️ No se encontró loan en schema inicial ${initialSchemaName}, buscando en otros schemas...`);
      
      const allFinancialEntityIds = await getAllFinancialEntityIds();
      
      // Buscar en cada schema hasta encontrar el loan
      for (const feId of allFinancialEntityIds) {
        if (feId === financialEntityId) continue; // Ya lo intentamos
        
        const schemaName = `fintech_${feId.replace(/-/g, '_')}`;
        console.log(`🔍 Buscando en schema alternativo: ${schemaName}`);
        
        loan = await searchLoanInSchema(schemaName, escapedLoanId);
        
        if (loan) {
          foundSchemaName = schemaName;
          foundFinancialEntityId = feId;
          console.log(`✅ Loan encontrado en schema alternativo: ${schemaName}`);
          break;
        }
      }
    }

    if (!loan) {
      console.log(`❌ No se encontró loan con ID: ${loanId} en ningún schema`);
      return NextResponse.json(
        { error: 'Loan no encontrado en SQL' },
        { status: 404 }
      );
    }

    console.log(`✅ Loan encontrado en SQL (schema: ${foundSchemaName}), branch_office: ${loan.branch_office}`);

    // Consultar MongoDB para obtener información completa de la sede del loan
    let loanBranchOfficeInfo = null;
    if (loan.branch_office) {
      try {
        const branchOfficeCollection = await getCollection(BRANCH_OFFICE_COLLECTION);
        const branchOffice = await branchOfficeCollection.findOne({
          branch_office_id: loan.branch_office
        });
        
        if (branchOffice) {
          loanBranchOfficeInfo = {
            _id: branchOffice._id,
            name: branchOffice.name,
            internal_code: branchOffice.internal_code,
            branch_office_id: branchOffice.branch_office_id,
            financial_entity_id: branchOffice.financial_entity_id,
            code: branchOffice.code
          };
          console.log(`✅ Branch office del loan encontrado en MongoDB:`, {
            name: branchOffice.name,
            internal_code: branchOffice.internal_code
          });
        } else {
          console.log(`⚠️ No se encontró branch_office en MongoDB con branch_office_id: ${loan.branch_office}`);
        }
      } catch (mongoError) {
        console.error('❌ Error consultando MongoDB para branch_office del loan:', mongoError);
      }
    }

    // Buscar los pagos del loan en TODOS los schemas disponibles
    // (porque los pagos pueden estar en diferentes schemas después de traslados)
    const payments = await searchPaymentsInAllSchemas(escapedLoanId);

    console.log(`📊 Encontrados ${payments.length} pagos en SQL para el loan (buscados en todos los schemas)`);

    // Consultar MongoDB para obtener información completa de las sedes de los pagos
    let paymentsWithBranchOfficeInfo = [];
    if (payments.length > 0) {
      try {
        const branchOfficeCollection = await getCollection(BRANCH_OFFICE_COLLECTION);
        
        paymentsWithBranchOfficeInfo = await Promise.all(
          payments.map(async (payment) => {
            let paymentBranchOfficeInfo = null;
            
            if (payment.branch_office) {
              const branchOffice = await branchOfficeCollection.findOne({
                branch_office_id: payment.branch_office
              });
              
              if (branchOffice) {
                paymentBranchOfficeInfo = {
                  _id: branchOffice._id,
                  name: branchOffice.name,
                  internal_code: branchOffice.internal_code,
                  branch_office_id: branchOffice.branch_office_id,
                  financial_entity_id: branchOffice.financial_entity_id,
                  code: branchOffice.code
                };
              }
            }
            
            return {
              ...payment,
              branch_office_info: paymentBranchOfficeInfo
            };
          })
        );
        
        console.log(`✅ Información de sedes de pagos obtenida de MongoDB`);
      } catch (mongoError) {
        console.error('❌ Error consultando MongoDB para branch_office de pagos:', mongoError);
        // Si falla, retornar los pagos sin información de sede
        paymentsWithBranchOfficeInfo = payments.map(payment => ({
          ...payment,
          branch_office_info: null
        }));
      }
    }

    // Retornar información completa
    return NextResponse.json({
      success: true,
      data: {
        loan: {
          id: loan.id,
          branch_office: loan.branch_office,
          amount: loan.amount,
          principal: loan.principal,
          interest_rate: loan.interest_rate,
          term: loan.term,
          status: loan.status,
          financial_entity_id: loan.financial_entity_id,
          user_id: loan.user_id,
          loan_product_name: loan.loan_product_name,
          disbursement_date: loan.disbursement_date,
          created_by: loan.created_by
        },
        branch_office: loanBranchOfficeInfo,
        payments: paymentsWithBranchOfficeInfo.map(payment => ({
          id: payment.id,
          date: payment.date,
          amount: payment.amount,
          loan_id: payment.loan_id,
          user_id: payment.user_id,
          user_name: payment.user_name,
          financial_entity_id: payment.financial_entity_id,
          loan_product_name: payment.loan_product_name,
          payment_type: payment.payment_type,
          branch_office: payment.branch_office,
          branch_office_info: payment.branch_office_info,
          full_payment: payment.full_payment,
          created_by: payment.created_by
        })),
        schema: foundSchemaName,
        found_financial_entity_id: foundFinancialEntityId,
        searched_financial_entity_id: financialEntityId,
        found_in_different_schema: foundFinancialEntityId !== financialEntityId
      }
    });

  } catch (error) {
    console.error('❌ Error obteniendo información del loan en SQL:', error);
    return NextResponse.json(
      { 
        success: false,
        error: `Error consultando base de datos: ${error.message}` 
      },
      { status: 500 }
    );
  }
}

