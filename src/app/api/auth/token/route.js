import { NextResponse } from 'next/server';

/**
 * Genera un token Basic Auth en formato Base64
 * @param {string} clientId - ID del cliente
 * @param {string} clientSecret - Secreto del cliente
 * @returns {string} Token en formato Base64
 */
const generateBase64Token = (clientId, clientSecret) => {
  if (!clientId || !clientSecret) {
    console.error('⚠️ ERROR: clientId o clientSecret faltantes', { clientId, clientSecret });
    return '';
  }
  
  // En el servidor (Node.js)
  return Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
};

/**
 * API endpoint para obtener tokens de autenticación
 * Este endpoint se comunica con el servicio de autenticación
 * y devuelve un token de acceso utilizando las credenciales almacenadas
 * en variables de entorno del servidor
 */
export async function POST(request) {
  try {
    const { provider } = await request.json();
    
    if (!provider || !['yoyo', 'stop'].includes(provider)) {
      return NextResponse.json(
        { error: 'Provider inválido. Debe ser "yoyo" o "stop"' },
        { status: 400 }
      );
    }
    
    // DEBUG: Mostrar las variables de entorno disponibles
    const envDebug = {
      STOP_CLIENT_ID: process.env.STOP_CLIENT_ID || 'NO DEFINIDO',
      STOP_CLIENT_SECRET: process.env.STOP_CLIENT_SECRET || 'NO DEFINIDO',
      YOYO_CLIENT_ID: process.env.YOYO_CLIENT_ID || 'NO DEFINIDO',
      YOYO_CLIENT_SECRET: process.env.YOYO_CLIENT_SECRET || 'NO DEFINIDO',
      // Variables públicas
      NEXT_PUBLIC_STOP_CLIENT_ID: process.env.NEXT_PUBLIC_STOP_CLIENT_ID || 'NO DEFINIDO',
      NEXT_PUBLIC_STOP_CLIENT_SECRET: process.env.NEXT_PUBLIC_STOP_CLIENT_SECRET || 'NO DEFINIDO',
      NEXT_PUBLIC_YOYO_CLIENT_ID: process.env.NEXT_PUBLIC_YOYO_CLIENT_ID || 'NO DEFINIDO',
      NEXT_PUBLIC_YOYO_CLIENT_SECRET: process.env.NEXT_PUBLIC_YOYO_CLIENT_SECRET || 'NO DEFINIDO',
      // URLs
      NEXT_PUBLIC_AUTH_BASE_URL: process.env.NEXT_PUBLIC_AUTH_BASE_URL || 'NO DEFINIDO',
      NEXT_PUBLIC_AUTH_TOKEN_PATH: process.env.NEXT_PUBLIC_AUTH_TOKEN_PATH || 'NO DEFINIDO'
    };
    
    console.log('🔍 DEBUG - Variables de entorno disponibles:', envDebug);
    
    // Contar cuántas variables hay en total
    const totalVars = Object.keys(process.env).length;
    // Listar las primeras 20 variables (sin mostrar valores sensibles)
    const sampleVars = Object.keys(process.env).slice(0, 20).map(key => {
      const value = key.includes('SECRET') || key.includes('KEY') || key.includes('PASSWORD') 
        ? '********' 
        : process.env[key];
      return { key, value };
    });
    
    console.log(`🔍 DEBUG - Total de variables de entorno: ${totalVars}. Muestra:`, sampleVars);
    
    // Definir las credenciales según el proveedor
    let clientId, clientSecret, authBaseUrl, authTokenPath;
    
    if (provider === 'yoyo') {
      clientId = process.env.YOYO_CLIENT_ID;
      clientSecret = process.env.YOYO_CLIENT_SECRET;
    } else { // stop
      clientId = process.env.STOP_CLIENT_ID;
      clientSecret = process.env.STOP_CLIENT_SECRET;
      
      console.log('🔍 DEBUG - Intentando credenciales STOP:', {
        clientId: {
          STOP_CLIENT_ID: process.env.STOP_CLIENT_ID || 'NO DEFINIDO',
          NEXT_PUBLIC_STOP_CLIENT_ID: process.env.NEXT_PUBLIC_STOP_CLIENT_ID || 'NO DEFINIDO',
          valorFinal: clientId || 'NO DEFINIDO'
        },
        clientSecret: clientSecret ? 'DEFINIDO' : 'NO DEFINIDO'
      });
    }
    
    // Obtener URLs de autenticación (estas aún pueden ser públicas)
    authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL || 'https://auth.leancore.co';
    authTokenPath = process.env.NEXT_PUBLIC_AUTH_TOKEN_PATH || '/oauth2/token';
    
    // Verificar que tenemos las credenciales
    if (!clientId || !clientSecret) {
      console.error(`⚠️ ERROR: Credenciales de ${provider.toUpperCase()} no configuradas`);
      
      // Mensaje de error detallado para depuración
      return NextResponse.json(
        { 
          error: `Credenciales de ${provider.toUpperCase()} no configuradas en el servidor`,
          debug: {
            faltantes: {
              clientId: !clientId ? `${provider.toUpperCase()}_CLIENT_ID` : null,
              clientSecret: !clientSecret ? `${provider.toUpperCase()}_CLIENT_SECRET` : null
            },
            variablesDisponibles: Object.keys(process.env)
              .filter(key => !key.includes('SECRET') && !key.includes('KEY')) // Filtrar secretos por seguridad
              .sort(),
            totalVariables: totalVars,
            tiposVariables: {
              conNEXT_PUBLIC: Object.keys(process.env).filter(key => key.startsWith('NEXT_PUBLIC_')).length,
              conSTOP: Object.keys(process.env).filter(key => key.includes('STOP')).length,
              conYOYO: Object.keys(process.env).filter(key => key.includes('YOYO')).length,
            }
          }
        },
        { status: 500 }
      );
    }

    const url = `${authBaseUrl}${authTokenPath}`;
    console.log(`🔐 Intentando obtener token ${provider.toUpperCase()} con URL:`, url);
    
    // Generar token Base64 dinámicamente
    const base64Token = generateBase64Token(clientId, clientSecret);
    
    // Usar exactamente el mismo formato que antes
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${base64Token}`
      },
      body: 'grant_type=client_credentials'
    });
    
    if (!response.ok) {
      const errorData = await response.text();
      console.error('❌ Error en la respuesta:', {
        status: response.status,
        statusText: response.statusText,
        data: errorData
      });
      return NextResponse.json(
        { error: `Error ${response.status}: ${errorData}` },
        { status: response.status }
      );
    }
    
    const data = await response.json();
    console.log(`✅ Respuesta exitosa de token ${provider.toUpperCase()}:`, {
      status: response.status,
      tokenReceived: !!data.access_token,
      expiresIn: data.expires_in
    });

    // Enviamos el token y tiempo de expiración al cliente
    return NextResponse.json({
      access_token: data.access_token,
      expires_in: data.expires_in
    });
    
  } catch (error) {
    console.error(`❌ Error al obtener token:`, error);
    return NextResponse.json(
      { error: error.message || 'Error interno del servidor' },
      { status: 500 }
    );
  }
} 