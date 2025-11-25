import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { createOfficial, deleteOfficial, generateEmail } from './officialsService';
import { validateOfficialData } from '../utils/validations';
import { getFinancialEntityByInternalCode } from './mongoService';

/**
 * Servicio para operaciones masivas de funcionarios
 */

// Configuración del formato Excel
const EXCEL_CONFIG = {
  headers: [
    'Nombre',
    'Cédula', 
    'Teléfono',
    'Código Tienda',
    'Contraseña',
    'Email Generado'
  ],
  requiredColumns: ['Nombre', 'Cédula', 'Teléfono', 'Código Tienda', 'Contraseña'],
  columnMapping: {
    'Nombre': 'name',
    'Cédula': 'cedula',
    'Teléfono': 'phone',
    'Código Tienda': 'codigo_tienda',
    'Contraseña': 'password'
  }
};

/**
 * Procesa un archivo Excel y extrae los datos de funcionarios
 * @param {File} file - Archivo Excel subido
 * @returns {Promise<Object>} - Datos procesados con validaciones
 */
export const processExcelFile = async (file) => {
  try {
    console.log('📊 Procesando archivo Excel:', file.name);

    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data, { type: 'array' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    // Convertir a JSON
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    
    if (jsonData.length < 2) {
      throw new Error('El archivo Excel debe tener al menos una fila de datos (sin contar encabezados)');
    }

    // Obtener encabezados (primera fila)
    const headers = jsonData[0].map(h => h ? h.toString().trim() : '');
    
    // Validar que estén todos los encabezados requeridos
    const missingHeaders = EXCEL_CONFIG.requiredColumns.filter(
      required => !headers.some(header => 
        header.toLowerCase().includes(required.toLowerCase()) ||
        EXCEL_CONFIG.columnMapping[required].toLowerCase().includes(header.toLowerCase())
      )
    );

    if (missingHeaders.length > 0) {
      throw new Error(`Faltan las siguientes columnas requeridas: ${missingHeaders.join(', ')}`);
    }

    // Crear mapeo de columnas
    const columnMap = {};
    console.log('📋 Headers encontrados:', headers);
    
    headers.forEach((header, index) => {
      const normalizedHeader = header.toLowerCase().trim();
      
      // Buscar coincidencia con columnas requeridas
      for (const [excelCol, dataField] of Object.entries(EXCEL_CONFIG.columnMapping)) {
        if (normalizedHeader.includes(excelCol.toLowerCase()) || 
            normalizedHeader.includes(dataField.toLowerCase())) {
          columnMap[dataField] = index;
          console.log(`✅ Mapeado: "${header}" (índice ${index}) → ${dataField}`);
          break;
        }
      }
    });
    
    console.log('🗺️ Mapeo de columnas:', columnMap);

    // Procesar filas de datos
    const officials = [];
    const errors = [];
    
    for (let i = 1; i < jsonData.length; i++) {
      const row = jsonData[i];
      const rowNumber = i + 1;
      
      // Verificar si la fila está vacía (todos los campos requeridos están vacíos)
      const isRowEmpty = !row[columnMap.name] && !row[columnMap.cedula] && !row[columnMap.phone];
      
      if (isRowEmpty) {
        console.log(`⏭️ Saltando fila ${rowNumber}: fila vacía`);
        continue; // Saltar filas vacías
      }
      
      try {
        // Extraer datos de la fila
        const officialData = {
          name: row[columnMap.name] ? row[columnMap.name].toString().trim() : '',
          cedula: row[columnMap.cedula] ? row[columnMap.cedula].toString().trim() : '',
          phone: row[columnMap.phone] ? row[columnMap.phone].toString().trim() : '',
          codigo_tienda: row[columnMap.codigo_tienda] ? row[columnMap.codigo_tienda].toString().trim() : '',
          password: row[columnMap.password] ? row[columnMap.password].toString().trim() : ''
        };

        console.log(`📝 Datos extraídos fila ${rowNumber}:`, officialData);

        // Validar datos
        const validation = validateOfficialData(officialData);
        
        if (validation.isValid) {
          // Agregar email generado
          officialData.email = generateEmail(officialData.cedula);
          officials.push({
            ...validation.cleanData,
            email: officialData.email,
            rowNumber
          });
        } else {
          errors.push({
            rowNumber,
            errors: validation.errors,
            data: officialData
          });
        }
      } catch (error) {
        errors.push({
          rowNumber,
          errors: { general: `Error procesando fila: ${error.message}` },
          data: row
        });
      }
    }

    const totalDataRows = jsonData.length - 1; // Total de filas sin contar encabezados
    const processedRows = officials.length + errors.length; // Filas que realmente se procesaron
    const emptyRows = totalDataRows - processedRows; // Filas vacías que se saltaron

    console.log('✅ Archivo Excel procesado:', {
      totalRows: totalDataRows,
      processedRows: processedRows,
      emptyRows: emptyRows,
      validOfficials: officials.length,
      errors: errors.length
    });

    return {
      success: true,
      officials,
      errors,
      summary: {
        totalRows: totalDataRows,
        processedRows: processedRows,
        emptyRows: emptyRows,
        validRows: officials.length,
        errorRows: errors.length,
        headers
      }
    };

  } catch (error) {
    console.error('❌ Error procesando archivo Excel:', error);
    throw new Error(`Error procesando archivo Excel: ${error.message}`);
  }
};

/**
 * Crea funcionarios masivamente
 * @param {Array} officials - Array de funcionarios validados
 * @param {Function} onProgress - Callback para mostrar progreso
 * @returns {Promise<Object>} - Resultado de la operación masiva
 */
export const createOfficialsBulk = async (officials, onProgress = null) => {
  try {
    console.log('🚀 Iniciando creación masiva de funcionarios:', officials.length);

    const results = {
      successful: [],
      failed: [],
      summary: {
        total: officials.length,
        successful: 0,
        failed: 0
      }
    };

    for (let i = 0; i < officials.length; i++) {
      const official = officials[i];
      
      try {
        // Mostrar progreso
        if (onProgress) {
          onProgress({
            current: i + 1,
            total: officials.length,
            currentOfficial: official.name,
            percentage: Math.round(((i + 1) / officials.length) * 100)
          });
        }

        console.log(`📝 Creando funcionario ${i + 1}/${officials.length}:`, official.name);

        // Obtener financial_entity_id desde MongoDB usando codigo_tienda
        console.log(`🔍 Obteniendo financial_entity_id para código tienda: ${official.codigo_tienda}`);
        const financialEntityId = await getFinancialEntityByInternalCode(official.codigo_tienda);
        
        if (!financialEntityId) {
          throw new Error(`No se encontró entidad financiera para código tienda: ${official.codigo_tienda}`);
        }

        // Agregar financial_entity_id a los datos del funcionario
        const officialWithFinancialEntity = {
          ...official,
          financial_entity_id: financialEntityId,
          branch_office: official.codigo_tienda // Mapear codigo_tienda a branch_office para compatibilidad
        };

        console.log(`✅ Financial entity ID obtenido: ${financialEntityId}`);

        const result = await createOfficial(officialWithFinancialEntity);
        
        results.successful.push({
          ...official,
          result,
          // Guardar información para descarga
          cedula: official.cedula,
          password: official.password,
          email: official.email
        });

        results.summary.successful++;

      } catch (error) {
        console.error(`❌ Error creando funcionario ${official.name}:`, error);
        
        results.failed.push({
          ...official,
          error: error.message,
          rowNumber: official.rowNumber
        });

        results.summary.failed++;
      }

      // Pequeña pausa entre operaciones para no sobrecargar la API
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    console.log('✅ Creación masiva completada:', results.summary);

    return {
      success: true,
      results,
      message: `Operación completada: ${results.summary.successful} exitosos, ${results.summary.failed} fallidos`
    };

  } catch (error) {
    console.error('❌ Error en creación masiva:', error);
    throw new Error(`Error en creación masiva: ${error.message}`);
  }
};

/**
 * Elimina funcionarios masivamente
 * @param {Array} officials - Array de funcionarios a eliminar
 * @param {Function} onProgress - Callback para mostrar progreso
 * @returns {Promise<Object>} - Resultado de la operación masiva
 */
export const deleteOfficialsBulk = async (officials, onProgress = null) => {
  try {
    console.log('🗑️ Iniciando eliminación masiva de funcionarios:', officials.length);

    const results = {
      successful: [],
      failed: [],
      summary: {
        total: officials.length,
        successful: 0,
        failed: 0
      }
    };

    for (let i = 0; i < officials.length; i++) {
      const official = officials[i];
      
      try {
        // Mostrar progreso
        if (onProgress) {
          onProgress({
            current: i + 1,
            total: officials.length,
            currentOfficial: official.name,
            percentage: Math.round(((i + 1) / officials.length) * 100)
          });
        }

        console.log(`🗑️ Eliminando funcionario ${i + 1}/${officials.length}:`, official.name);

        const result = await deleteOfficial(official.cedula, official.company);
        
        results.successful.push({
          ...official,
          result
        });

        results.summary.successful++;

      } catch (error) {
        console.error(`❌ Error eliminando funcionario ${official.name}:`, error);
        
        results.failed.push({
          ...official,
          error: error.message
        });

        results.summary.failed++;
      }

      // Pequeña pausa entre operaciones
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    console.log('✅ Eliminación masiva completada:', results.summary);

    return {
      success: true,
      results,
      message: `Operación completada: ${results.summary.successful} exitosos, ${results.summary.failed} fallidos`
    };

  } catch (error) {
    console.error('❌ Error en eliminación masiva:', error);
    throw new Error(`Error en eliminación masiva: ${error.message}`);
  }
};

/**
 * Genera una plantilla de Excel para descarga
 */
export const downloadExcelTemplate = () => {
  try {
    // Crear datos de ejemplo
    const sampleData = [
      {
        'Nombre': 'Juan Pérez García',
        'Cédula': '1234567890',
        'Teléfono': '3001234567',
        'Código Tienda': '867',
        'Contraseña': 'password123',
        'Email Generado': '1234567890@stopyoyo.com.co'
      },
      {
        'Nombre': 'María López Rodríguez',
        'Cédula': '0987654321',
        'Teléfono': '3109876543',
        'Código Tienda': '123',
        'Contraseña': 'password456',
        'Email Generado': '0987654321@stopyoyo.com.co'
      }
    ];

    // Crear workbook
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(sampleData);

    // Establecer ancho de columnas
    const columnWidths = [
      { wch: 25 }, // Nombre
      { wch: 15 }, // Cédula
      { wch: 15 }, // Teléfono
      { wch: 15 }, // Código Tienda
      { wch: 20 }, // Contraseña
      { wch: 30 }  // Email Generado
    ];
    worksheet['!cols'] = columnWidths;

    // Agregar hoja al workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Funcionarios');

    // Generar archivo
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

    // Descargar archivo
    saveAs(blob, 'plantilla_funcionarios.xlsx');

    console.log('📥 Plantilla de Excel descargada');

  } catch (error) {
    console.error('❌ Error generando plantilla Excel:', error);
    throw new Error(`Error generando plantilla: ${error.message}`);
  }
};

/**
 * Exporta funcionarios a Excel
 * @param {Array} officials - Array de funcionarios a exportar
 * @param {string} filename - Nombre del archivo
 */
export const exportOfficialsToExcel = (officials, filename = 'funcionarios_export.xlsx') => {
  try {
    console.log('📤 Exportando funcionarios a Excel:', officials.length);

    // Preparar datos para exportación
    const exportData = officials.map(official => ({
      'Nombre': official.name,
      'Cédula': official.cedula,
      'Teléfono': official.phone,
      'Empresa': official.company,
      'Código Tienda': official.branchOffice,
      'Email': generateEmail(official.cedula),
      'Fecha Creación': new Date().toISOString().split('T')[0]
    }));

    // Crear workbook
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(exportData);

    // Establecer ancho de columnas
    const columnWidths = [
      { wch: 25 }, // Nombre
      { wch: 15 }, // Cédula
      { wch: 15 }, // Teléfono
      { wch: 10 }, // Empresa
      { wch: 15 }, // Código Tienda
      { wch: 30 }, // Email
      { wch: 15 }  // Fecha Creación
    ];
    worksheet['!cols'] = columnWidths;

    // Agregar hoja al workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Funcionarios');

    // Generar archivo
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

    // Descargar archivo
    saveAs(blob, filename);

    console.log('✅ Exportación completada');

  } catch (error) {
    console.error('❌ Error exportando a Excel:', error);
    throw new Error(`Error exportando a Excel: ${error.message}`);
  }
};

/**
 * Genera y descarga un archivo Excel con los funcionarios que fallaron en la operación
 * @param {Array} failedOfficials - Array de funcionarios que no se pudieron procesar
 * @param {string} operationType - Tipo de operación ('create' o 'delete')
 */
export const downloadFailedOfficialsFile = (failedOfficials, operationType = 'create') => {
  try {
    if (!failedOfficials || failedOfficials.length === 0) {
      throw new Error('No hay funcionarios fallidos para exportar');
    }

    const exportData = failedOfficials.map((official, index) => ({
      'Número': index + 1,
      'Fila Original': official.rowNumber ?? 'N/D',
      'Nombre': official.name ?? '',
      'Cédula': official.cedula ?? '',
      'Teléfono': official.phone ?? '',
      'Código Tienda': official.codigo_tienda ?? official.branchOffice ?? '',
      'Email': official.email ?? '',
      'Error': official.error ?? 'Error desconocido'
    }));

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(exportData);

    const columnWidths = [
      { wch: 8 },  // Número
      { wch: 12 }, // Fila Original
      { wch: 25 }, // Nombre
      { wch: 15 }, // Cédula
      { wch: 15 }, // Teléfono
      { wch: 15 }, // Código Tienda
      { wch: 30 }, // Email
      { wch: 40 }  // Error
    ];
    worksheet['!cols'] = columnWidths;

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Funcionarios Fallidos');

    const fileName = `funcionarios_fallidos_${operationType}_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(workbook, fileName);

    console.log(`✅ Archivo de funcionarios fallidos generado: ${fileName}`);
    return {
      success: true,
      fileName,
      count: failedOfficials.length
    };

  } catch (error) {
    console.error('❌ Error generando archivo de funcionarios fallidos:', error);
    throw new Error(`Error generando archivo de funcionarios fallidos: ${error.message}`);
  }
};

/**
 * Genera y descarga un archivo Excel con las credenciales de los funcionarios creados
 * @param {Array} successfulOfficials - Array de funcionarios creados exitosamente
 * @param {string} operationType - Tipo de operación ('create' o 'delete')
 */
export const downloadCredentialsFile = (successfulOfficials, operationType = 'create') => {
  try {
    if (!successfulOfficials || successfulOfficials.length === 0) {
      throw new Error('No hay funcionarios para exportar');
    }

    // Preparar datos para exportación
    const exportData = successfulOfficials.map((official, index) => ({
      'Número': index + 1,
      'Nombre': official.name,
      'Cédula': official.cedula,
      'Email': official.email,
      'Contraseña': official.password,
      'Empresa': official.company,
      'Código Tienda': official.branchOffice,
      'Teléfono': official.phone,
      'Fecha Creación': new Date().toLocaleString('es-CO')
    }));

    // Crear workbook
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(exportData);

    // Establecer ancho de columnas
    const columnWidths = [
      { wch: 8 },  // Número
      { wch: 25 }, // Nombre
      { wch: 15 }, // Cédula
      { wch: 30 }, // Email
      { wch: 20 }, // Contraseña
      { wch: 10 }, // Empresa
      { wch: 15 }, // Código Tienda
      { wch: 15 }, // Teléfono
      { wch: 20 }  // Fecha Creación
    ];
    worksheet['!cols'] = columnWidths;

    // Agregar hoja al workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Credenciales Funcionarios');

    // Generar archivo
    const fileName = `credenciales_funcionarios_${operationType}_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(workbook, fileName);

    console.log(`✅ Archivo de credenciales generado: ${fileName}`);
    return {
      success: true,
      fileName,
      count: successfulOfficials.length
    };

  } catch (error) {
    console.error('❌ Error generando archivo de credenciales:', error);
    throw new Error(`Error generando archivo de credenciales: ${error.message}`);
  }
};

// Exportar configuración para uso en otros componentes
export { EXCEL_CONFIG };
