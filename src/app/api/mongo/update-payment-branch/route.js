import { NextResponse } from 'next/server';
import { getCollection } from '../../../../utils/mongoClient';

const PAYMENT_COLLECTION = 'payment';
const BRANCH_OFFICE_COLLECTION = 'branch_office_resource';

/**
 * API route para actualizar el branch_office de un payment en MongoDB
 * POST /api/mongo/update-payment-branch
 * Body: { payment_id: string, branch_office_id: string }
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { payment_id, branch_office_id } = body;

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

    console.log(`🔄 Actualizando branch_office del payment ${payment_id} a ${branch_office_id}`);

    // Verificar que el branch_office existe
    const branchOfficeCollection = await getCollection(BRANCH_OFFICE_COLLECTION);
    const branchOffice = await branchOfficeCollection.findOne({
      branch_office_id: branch_office_id
    });

    if (!branchOffice) {
      return NextResponse.json(
        { error: `Branch office con ID ${branch_office_id} no encontrado` },
        { status: 404 }
      );
    }

    // Verificar que el payment existe
    const paymentCollection = await getCollection(PAYMENT_COLLECTION);
    const payment = await paymentCollection.findOne({ _id: payment_id });

    if (!payment) {
      return NextResponse.json(
        { error: `Payment con ID ${payment_id} no encontrado` },
        { status: 404 }
      );
    }

    // Verificar que el branch_office pertenece a la misma financial_entity_id que el payment
    // Obtener el financial_entity_id del payment desde su branch_office actual (si existe)
    let paymentFinancialEntityId = null;
    if (payment.branch_office) {
      const currentBranchOffice = await branchOfficeCollection.findOne({
        branch_office_id: payment.branch_office
      });
      if (currentBranchOffice) {
        paymentFinancialEntityId = currentBranchOffice.financial_entity_id;
      }
    }

    // Si el payment tiene un branch_office actual y el nuevo pertenece a una fintech diferente,
    // solo actualizamos el branch_office (el traslado en SQL se maneja en la API de PostgreSQL)
    // En MongoDB, solo cambiamos el branch_office sin restricciones de fintech

    // Actualizar el payment con branch_office y financial_entity_id
    const updateResult = await paymentCollection.updateOne(
      { _id: payment_id },
      { 
        $set: { 
          branch_office: branch_office_id,
          financial_entity_id: branchOffice.financial_entity_id
        } 
      }
    );

    if (updateResult.matchedCount === 0) {
      return NextResponse.json(
        { error: 'Payment no encontrado para actualizar' },
        { status: 404 }
      );
    }

    if (updateResult.modifiedCount === 0) {
      return NextResponse.json(
        { 
          success: true, 
          message: 'El payment ya tenía este branch_office asignado',
          data: { payment_id, branch_office_id }
        },
        { status: 200 }
      );
    }

    console.log(`✅ Branch office del payment actualizado exitosamente`);

    return NextResponse.json({
      success: true,
      message: 'Branch office del payment actualizado exitosamente',
      data: {
        payment_id,
        branch_office_id,
        branch_office_name: branchOffice.name,
        branch_office_internal_code: branchOffice.internal_code
      }
    });

  } catch (error) {
    console.error('❌ Error actualizando branch_office del payment:', error);
    return NextResponse.json(
      { 
        success: false,
        error: `Error actualizando branch_office: ${error.message}` 
      },
      { status: 500 }
    );
  }
}

