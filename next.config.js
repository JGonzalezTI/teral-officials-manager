/** @type {import('next').NextConfig} */

// 🔒 VALIDACIÓN DE SEGURIDAD: Verificar que no hay secretos en variables públicas
const validateEnvironmentSecurity = () => {
  const publicVars = Object.keys(process.env).filter(key => key.startsWith('NEXT_PUBLIC_'));
  const dangerousPatterns = ['SECRET', 'KEY', 'PASSWORD', 'TOKEN', 'PRIVATE'];
  
  const unsafeVars = publicVars.filter(varName => 
    dangerousPatterns.some(pattern => varName.includes(pattern))
  );
  
  if (unsafeVars.length > 0) {
    console.error('🚨 ALERTA DE SEGURIDAD: Variables públicas con información sensible detectadas:');
    unsafeVars.forEach(varName => {
      console.error(`   ❌ ${varName} - NO debe ser pública`);
    });
    throw new Error('Variables de entorno inseguras detectadas. Revisa la configuración.');
  }
  
  console.log('✅ Validación de seguridad de variables de entorno: APROBADA');
};

// 🔒 VALIDACIÓN DE VARIABLES CRÍTICAS DEL SERVIDOR
const validateServerEnvironment = () => {
  const requiredServerVars = [
    'USER_SUP_ADMIN',
    'KEY_SUP_ADMIN',
    'AUTH_BASE_URL',
    'STOP_CLIENT_SECRET',
    'YOYO_CLIENT_SECRET'
  ];
  
  const missingVars = requiredServerVars.filter(varName => !process.env[varName]);
  
  if (missingVars.length > 0) {
    console.warn('⚠️ Variables críticas del servidor faltantes:');
    missingVars.forEach(varName => {
      console.warn(`   🔑 ${varName} - Requerida para funcionalidad completa`);
    });
  } else {
    console.log('✅ Variables críticas del servidor: CONFIGURADAS');
  }
};

// Ejecutar validaciones solo en tiempo de build
if (process.env.NODE_ENV !== 'development') {
  validateEnvironmentSecurity();
  validateServerEnvironment();
}

const nextConfig = {
  reactStrictMode: true,
  
  // 🔒 CONFIGURACIÓN DE SEGURIDAD
  env: {
    // Solo variables NO sensibles que necesita el cliente
    // ⚠️ NUNCA agregar secretos aquí
    APP_VERSION: process.env.APP_VERSION || '1.0.0',
    BUILD_TIME: new Date().toISOString(),
  },
  
  // 🔒 HEADERS DE SEGURIDAD
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block'
          }
        ]
      }
    ];
  },
  
  // 🔒 CONFIGURACIÓN DE WEBPACK PARA SEGURIDAD
  webpack: (config, { dev, isServer }) => {
    // En producción, eliminar console.logs que podrían exponer información
    if (!dev && !isServer) {
      // Buscar el minimizer de Terser y configurarlo
      const terserPlugin = config.optimization.minimizer?.find(
        plugin => plugin.constructor.name === 'TerserPlugin'
      );
      
      if (terserPlugin && terserPlugin.options) {
        terserPlugin.options.terserOptions = {
          ...terserPlugin.options.terserOptions,
          compress: {
            ...terserPlugin.options.terserOptions?.compress,
            drop_console: true,
          },
        };
      }
    }
    
    return config;
  },
  
  // 🔒 CONFIGURACIÓN DE VARIABLES PÚBLICAS EXPLÍCITAS
  // Solo las variables que REALMENTE necesita el cliente
  publicRuntimeConfig: {
    // ⚠️ Solo agregar variables NO sensibles aquí
    // Ejemplo: configuraciones de UI, URLs públicas, etc.
  },
  
  // 🔒 CONFIGURACIÓN DE VARIABLES PRIVADAS DEL SERVIDOR
  serverRuntimeConfig: {
    // Variables que SOLO el servidor debe conocer
    // Next.js automáticamente las mantiene privadas
    authConfig: {
      baseUrl: process.env.AUTH_BASE_URL,
      tokenPath: process.env.AUTH_TOKEN_PATH,
    },
    superAdminCredentials: {
      clientId: process.env.USER_SUP_ADMIN,
      clientSecret: process.env.KEY_SUP_ADMIN,
    },
    providerCredentials: {
      stop: {
        clientId: process.env.STOP_CLIENT_ID,
        clientSecret: process.env.STOP_CLIENT_SECRET,
      },
      yoyo: {
        clientId: process.env.YOYO_CLIENT_ID,
        clientSecret: process.env.YOYO_CLIENT_SECRET,
      }
    }
  }
};

module.exports = nextConfig;