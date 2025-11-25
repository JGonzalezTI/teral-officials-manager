import { NextResponse } from 'next/server';
import { getCollection } from '../../../../utils/mongoClient';

const LOAN_COLLECTION = 'loan';
const BRANCH_OFFICE_COLLECTION = 'branch_office_resource';
const PAYMENT_COLLECTION = 'payment';

/**
 * API route para obtener información de un crédito (loan) y su sede
 * GET /api/mongo/loan-info?loan_id=123456
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const loanId = searchParams.get('loan_id');

    if (!loanId) {
      return NextResponse.json(
        { error: 'loan_id es requerido' },
        { status: 400 }
      );
    }

    console.log(`🔍 Buscando loan con ID: ${loanId}`);

    // Obtener el loan
    const loanCollection = await getCollection(LOAN_COLLECTION);
    const loan = await loanCollection.findOne({ _id: new RegExp(loanId) });

    if (!loan) {
      console.log(`❌ No se encontró loan con ID: ${loanId}`);
      return NextResponse.json(
        { error: 'Loan no encontrado' },
        { status: 404 }
      );
    }

    console.log(`✅ Loan encontrado, branch_office: ${loan.branch_office}`);

    // Obtener los pagos del loan
    const paymentCollection = await getCollection(PAYMENT_COLLECTION);
    const payments = await paymentCollection.find({ loan_id: loan._id }).toArray();
    
    console.log(`📊 Encontrados ${payments.length} pagos para el loan`);

    // Función helper para obtener información de sede de un pago
    const branchOfficeCollection = await getCollection(BRANCH_OFFICE_COLLECTION);
    const getPaymentsWithBranchOffice = async (paymentsList) => {
      return await Promise.all(
        paymentsList.map(async (payment) => {
          let paymentBranchOffice = null;
          
          if (payment.branch_office) {
            const pagoBranchOffice = await branchOfficeCollection.findOne({
              branch_office_id: payment.branch_office
            });
            
            if (pagoBranchOffice) {
              paymentBranchOffice = {
                _id: pagoBranchOffice._id,
                name: pagoBranchOffice.name,
                internal_code: pagoBranchOffice.internal_code,
                branch_office_id: pagoBranchOffice.branch_office_id,
                financial_entity_id: pagoBranchOffice.financial_entity_id,
                code: pagoBranchOffice.code
              };
            }
          }

          return {
            _id: payment._id,
            date: payment.date,
            amount: payment.amount,
            loan_id: payment.loan_id,
            user_id: payment.user_id,
            user_name: payment.user_name,
            financial_entity_id: payment.financial_entity_id,
            loan_product_name: payment.loan_product_name,
            payment_type: payment.payment_type,
            branch_office: payment.branch_office,
            branch_office_info: paymentBranchOffice,
            full_payment: payment.full_payment,
            created_by: payment.created_by,
            transactions: payment.transactions || []
          };
        })
      );
    };

    // Obtener información de sede para todos los pagos
    const paymentsWithBranchOffice = await getPaymentsWithBranchOffice(payments);

    // Si no tiene branch_office, retornar solo el loan y pagos
    if (!loan.branch_office) {
      return NextResponse.json({
        success: true,
        data: {
          loan: {
            ...loan,
            amount: loan.amount
          },
          branch_office: null,
          payments: paymentsWithBranchOffice,
          message: 'El loan no tiene branch_office asignado'
        }
      });
    }

    // Buscar la sede en branch_office_resource usando branch_office_id
    const branchOffice = await branchOfficeCollection.findOne({ 
      branch_office_id: loan.branch_office 
    });

    if (!branchOffice) {
      console.log(`⚠️ No se encontró branch_office con branch_office_id: ${loan.branch_office}`);
      
      return NextResponse.json({
        success: true,
        data: {
          loan: {
            ...loan,
            amount: loan.amount
          },
          branch_office: null,
          payments: paymentsWithBranchOffice,
          message: `El loan tiene branch_office_id (${loan.branch_office}) pero no se encontró en branch_office_resource`
        }
      });
    }

    console.log(`✅ Branch office encontrado:`, {
      name: branchOffice.name,
      internal_code: branchOffice.internal_code,
      branch_office_id: branchOffice.branch_office_id
    });

    // Retornar información completa
    return NextResponse.json({
      success: true,
      data: {
        loan: {
          _id: loan._id,
          branch_office: loan.branch_office,
          amount: loan.amount,
          // Incluir otros campos del loan que puedan ser útiles
          principal_amount: loan.principal_amount,
          interest_rate: loan.interest_rate,
          term: loan.term,
          created_at: loan.created_at,
          updated_at: loan.updated_at,
          // Incluir todos los campos del loan para tener información completa
          ...loan
        },
        branch_office: {
          _id: branchOffice._id,
          name: branchOffice.name,
          internal_code: branchOffice.internal_code,
          branch_office_id: branchOffice.branch_office_id,
          financial_entity_id: branchOffice.financial_entity_id,
          code: branchOffice.code
        },
        payments: paymentsWithBranchOffice
      }
    });

  } catch (error) {
    console.error('❌ Error obteniendo información del loan:', error);
    return NextResponse.json(
      { 
        success: false,
        error: `Error consultando base de datos: ${error.message}` 
      },
      { status: 500 }
    );
  }
}