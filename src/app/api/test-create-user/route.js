import { NextResponse } from 'next/server';
import axios from 'axios';

/**
 * Endpoint de prueba para probar diferentes formatos de creación de usuario
 * Recibe los datos básicos y prueba varias estructuras con el API real
 */
export async function POST(request) {
  try {
    const userData = await request.json();
    
    if (!userData.company || !userData.user || !userData.token) {
      return NextResponse.json({
        error: 'Datos incompletos. Se requiere: company, user, token'
      }, { status: 400 });
    }
    
    const { company, user, token } = userData;
    
    // Diferentes estructuras a probar
    const structures = [
      // Estructura 1: La que estábamos usando
      {
        name: 'original',
        payload: {
          financial_entity_id: userData.financial_entity_id,
          name: user.name,
          phone: user.phone,
          cedula: user.cedula,
          role: 'analyst',
          branch_office: user.cc.padStart(4, '0'),
          password: user.password
        }
      },
      
      // Estructura 2: Nombres alternativos
      {
        name: 'alt-names',
        payload: {
          financial_entity_id: userData.financial_entity_id,
          name: user.name,
          phone: user.phone,
          cedula: user.cedula,
          rol: 'analyst', // rol en español
          cc: user.cc.padStart(4, '0'), // cc en vez de branch_office
          password: user.password
        }
      },
      
      // Estructura 3: Sin el rol
      {
        name: 'no-role',
        payload: {
          financial_entity_id: userData.financial_entity_id,
          name: user.name,
          phone: user.phone,
          cedula: user.cedula,
          branch_office: user.cc.padStart(4, '0'),
          password: user.password
        }
      },
      
      // Estructura 4: Todo en el mismo nivel (sin anidación)
      {
        name: 'flat',
        payload: {
          financial_entity_id: userData.financial_entity_id,
          name: user.name,
          phone: user.phone,
          cedula: user.cedula,
          role: 'analyst',
          branch_office: user.cc.padStart(4, '0'),
          password: user.password
        }
      }
    ];
    
    // URL del API real
    const apiUrl = userData.api_url || 'https://api.leancore.co/add-app-official-account';
    
    // Resultados de cada intento
    const results = [];
    
    // Probar cada estructura
    for (const struct of structures) {
      try {
        console.log(`🧪 Probando estructura "${struct.name}" con URL: ${apiUrl}`);
        console.log('📦 Payload:', JSON.stringify(struct.payload, null, 2));
        
        const response = await axios.post(
          apiUrl,
          struct.payload,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            timeout: 8000
          }
        );
        
        console.log(`✅ Éxito con estructura "${struct.name}":`, {
          status: response.status, 
          data: response.data
        });
        
        results.push({
          structure: struct.name,
          success: true,
          status: response.status,
          data: response.data
        });
        
        // Si encontramos una estructura que funciona, podemos detener las pruebas
        break;
        
      } catch (error) {
        console.error(`❌ Error con estructura "${struct.name}":`, {
          message: error.message,
          status: error.response?.status,
          data: error.response?.data
        });
        
        results.push({
          structure: struct.name,
          success: false,
          status: error.response?.status,
          error: error.message,
          data: error.response?.data
        });
      }
    }
    
    return NextResponse.json({
      results,
      message: 'Pruebas de estructura completadas'
    });
    
  } catch (error) {
    console.error('❌ Error en test-create-user:', error);
    return NextResponse.json({
      error: error.message
    }, { status: 500 });
  }
} 