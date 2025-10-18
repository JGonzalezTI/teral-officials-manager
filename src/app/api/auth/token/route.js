import { NextResponse } from 'next/server';

/**
 * API endpoint simplificado para obtener tokens de autenticación
 * Usa las credenciales generales del servidor (USER_SUP_ADMIN y KEY_SUP_ADMIN)
 */
export async function POST(request) {
  try {
    console.log('🔐 Iniciando autenticación con credenciales generales');
    
    // 🔒 Usar credenciales generales del servidor (más simple)
    const clientId = process.env.USER_SUP_ADMIN;
    const clientSecret = process.env.KEY_SUP_ADMIN;
    const authBaseUrl = process.env.AUTH_URL || 'https://api.fintech-middleware.leancore.co';
    const authTokenPath = '/oauth2/token';
    
    // Verificar que tenemos las credenciales
    if (!clientId || !clientSecret) {
      console.error('⚠️ ERROR: Credenciales generales no configuradas');
      console.error('🔍 Variables disponibles:', {
        USER_SUP_ADMIN: clientId ? '***' : 'EMPTY',
        KEY_SUP_ADMIN: clientSecret ? '***' : 'EMPTY',
        AUTH_URL: authBaseUrl
      });
      
      const response = NextResponse.json(
        { 
          error: 'Error de configuración del servidor',
          message: 'Contacta al administrador del sistema'
        },
        { status: 500 }
      );
      return response;
    }

    const url = `${authBaseUrl}${authTokenPath}`;
    console.log(`🌐 URL de autenticación:`, url);
    console.log(`📝 Credenciales configuradas:`, {
      clientId: clientId ? '***' : 'EMPTY',
      clientSecret: clientSecret ? '***' : 'EMPTY'
    });
    
    // Hacer petición al servicio de autenticación
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret
      })
    });
    
    console.log(`📥 Respuesta del servidor:`, {
      status: response.status,
      statusText: response.statusText
    });
    
    if (!response.ok) {
      const errorData = await response.text();
      console.error('❌ Error en la respuesta:', {
        status: response.status,
        statusText: response.statusText,
        data: errorData
      });
      
      return NextResponse.json(
        { 
          error: `Error del servidor de autenticación (${response.status})`,
          message: errorData || 'Error desconocido'
        },
        { status: response.status }
      );
    }
    
    const data = await response.json();
    console.log(`✅ Token obtenido exitosamente:`, {
      status: response.status,
      tokenReceived: !!data.access_token,
      expiresIn: data.expires_in,
      tokenType: data.token_type
    });

    // Devolver el token al cliente
    return NextResponse.json({
      access_token: data.access_token,
      expires_in: data.expires_in,
      token_type: data.token_type
    });
    
  } catch (error) {
    console.error(`❌ Error al obtener token:`, error);
    
    const errorResponse = NextResponse.json(
      { 
        error: 'Error interno del servidor',
        message: error.message || 'Error desconocido'
      },
      { status: 500 }
    );
    return errorResponse;
  }
}