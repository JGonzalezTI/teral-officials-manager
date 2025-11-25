import { NextResponse } from 'next/server';
import { getCollection } from '../../../../utils/mongoClient';

const LOAN_COLLECTION = 'loan';
const BRANCH_OFFICE_COLLECTION = 'branch_office_resource';

/**
 * API route para actualizar el branch_office de un loan en MongoDB
 * POST /api/mongo/update-loan-branch
 * Body: { loan_id: string, branch_office_id: string }
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { loan_id, branch_office_id } = body;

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

    console.log(`🔄 Actualizando branch_office del loan ${loan_id} a ${branch_office_id}`);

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

    // Verificar que el loan existe
    const loanCollection = await getCollection(LOAN_COLLECTION);
    const loan = await loanCollection.findOne({ _id: loan_id });

    if (!loan) {
      return NextResponse.json(
        { error: `Loan con ID ${loan_id} no encontrado` },
        { status: 404 }
      );
    }

    // Verificar que el branch_office pertenece a la misma financial_entity_id que el loan
    // Obtener el financial_entity_id del loan desde su branch_office actual (si existe)
    let loanFinancialEntityId = null;
    if (loan.branch_office) {
      const currentBranchOffice = await branchOfficeCollection.findOne({
        branch_office_id: loan.branch_office
      });
      if (currentBranchOffice) {
        loanFinancialEntityId = currentBranchOffice.financial_entity_id;
      }
    }

    // Si el loan tiene un branch_office actual y el nuevo pertenece a una fintech diferente,
    // solo actualizamos el branch_office (el traslado en SQL se maneja en la API de PostgreSQL)
    // En MongoDB, solo cambiamos el branch_office sin restricciones de fintech

    // Actualizar el loan con branch_office y financial_entity_id
    const updateResult = await loanCollection.updateOne(
      { _id: loan_id },
      { 
        $set: { 
          branch_office: branch_office_id,
          financial_entity_id: branchOffice.financial_entity_id
        } 
      }
    );

    if (updateResult.matchedCount === 0) {
      return NextResponse.json(
        { error: 'Loan no encontrado para actualizar' },
        { status: 404 }
      );
    }

    if (updateResult.modifiedCount === 0) {
      return NextResponse.json(
        { 
          success: true, 
          message: 'El loan ya tenía este branch_office asignado',
          data: { loan_id, branch_office_id }
        },
        { status: 200 }
      );
    }

    console.log(`✅ Branch office del loan actualizado exitosamente`);

    return NextResponse.json({
      success: true,
      message: 'Branch office del loan actualizado exitosamente',
      data: {
        loan_id,
        branch_office_id,
        branch_office_name: branchOffice.name,
        branch_office_internal_code: branchOffice.internal_code
      }
    });

  } catch (error) {
    console.error('❌ Error actualizando branch_office del loan:', error);
    return NextResponse.json(
      { 
        success: false,
        error: `Error actualizando branch_office: ${error.message}` 
      },
      { status: 500 }
    );
  }
}

