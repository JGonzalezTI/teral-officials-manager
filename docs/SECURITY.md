# 🔒 Guía de Seguridad - Variables de Entorno

## ⚠️ Problemas de Seguridad Corregidos

### Variables NEXT_PUBLIC vs Variables Privadas

### ❌ **EJEMPLOS DE VARIABLES INSEGURAS (YA CORREGIDAS):**
```bash
# ANTES (INSEGURO):
NEXT_PUBLIC_AUTH_BASE_URL=https://auth.leancore.co  # ❌ URL de autenticación expuesta
NEXT_PUBLIC_AUTH_TOKEN_PATH=/oauth2/token           # ❌ Endpoint de tokens expuesto
NEXT_PUBLIC_USER_SUP_ADMIN=admin_user_123           # ❌ Usuario admin expuesto
NEXT_PUBLIC_KEY_SUP_ADMIN=super_secret_key_456      # ❌ Clave admin expuesta

# DESPUÉS (SEGURO):
AUTH_BASE_URL=https://auth.leancore.co              # ✅ Solo en servidor
AUTH_TOKEN_PATH=/oauth2/token                       # ✅ Solo en servidor
USER_SUP_ADMIN=admin_user_123                       # ✅ Solo en servidor
KEY_SUP_ADMIN=super_secret_key_456                  # ✅ Solo en servidor
```

**ANTES (INSEGURO):**
```bash
# ❌ NUNCA hacer esto - expone secretos al cliente
NEXT_PUBLIC_USER_SUP_ADMIN=client_id_super_admin
NEXT_PUBLIC_KEY_SUP_ADMIN=client_secret_super_admin
NEXT_PUBLIC_AUTH_BASE_URL=https://auth.leancore.co
NEXT_PUBLIC_AUTH_TOKEN_PATH=/oauth2/token
```

**DESPUÉS (SEGURO):**
```bash
# ✅ Variables privadas del servidor - NO se envían al cliente
USER_SUP_ADMIN=client_id_super_admin
KEY_SUP_ADMIN=client_secret_super_admin
AUTH_URL=https://auth.leancore.co
AUTH_BASE_URL=https://auth.leancore.co
AUTH_TOKEN_PATH=/oauth2/token

# Variables específicas por proveedor
STOP_CLIENT_ID=stop_client_id
STOP_CLIENT_SECRET=stop_client_secret
YOYO_CLIENT_ID=yoyo_client_id
YOYO_CLIENT_SECRET=yoyo_client_secret
```

## 🛡️ Reglas de Seguridad Implementadas

### 0. **Configuración Segura con next.config.js**
- ✅ **IMPLEMENTADO:** Validación automática de variables inseguras en build time
- ✅ **IMPLEMENTADO:** `serverRuntimeConfig` para variables privadas del servidor
- ✅ **IMPLEMENTADO:** Headers de seguridad automáticos
- ✅ **IMPLEMENTADO:** Eliminación de console.logs en producción
- 🔒 **ACCESO CONTROLADO:** Funciones de utilidad que validan contexto servidor/cliente

### 1. **Variables NEXT_PUBLIC**
- ⚠️ **NUNCA** uses `NEXT_PUBLIC_` para secretos, tokens, o credenciales
- ✅ Solo para URLs públicas, configuraciones no sensibles
- 🔍 Cualquier variable `NEXT_PUBLIC_` es visible en el navegador del usuario

### 2. **Variables Privadas del Servidor**
- ✅ Usa variables sin prefijo `NEXT_PUBLIC_` para datos sensibles
- 🔒 Solo accesibles desde el servidor (API routes, middleware)
- 🚫 Nunca se envían al cliente

### 3. **Logging Seguro**
- ❌ **ELIMINADO:** Logs que exponen variables de entorno
- ❌ **ELIMINADO:** Debug que muestra credenciales
- ✅ **IMPLEMENTADO:** Logs seguros sin información sensible

### 4. **Manejo de Errores**
- ❌ **ELIMINADO:** Mensajes de error que exponen configuración del sistema
- ✅ **IMPLEMENTADO:** Errores genéricos para usuarios finales
- 📝 Logs detallados solo en el servidor para administradores

## 📋 Variables de Entorno Requeridas

### Variables Privadas del Servidor (Obligatorias)
```bash
# Credenciales de Super Admin
USER_SUP_ADMIN=tu_client_id_super_admin
KEY_SUP_ADMIN=tu_client_secret_super_admin

# URLs de Autenticación
AUTH_URL=https://auth.leancore.co
AUTH_BASE_URL=https://auth.leancore.co
AUTH_TOKEN_PATH=/oauth2/token

# Credenciales STOP
STOP_CLIENT_ID=tu_stop_client_id
STOP_CLIENT_SECRET=tu_stop_client_secret

# Credenciales YOYO
YOYO_CLIENT_ID=tu_yoyo_client_id
YOYO_CLIENT_SECRET=tu_yoyo_client_secret
```

### Variables Públicas (Opcionales)
```bash
# Solo para configuraciones no sensibles
NEXT_PUBLIC_API_BASE_URL=https://api.fintech-middleware.leancore.co
```

## 🔍 Verificación de Seguridad

### Comandos para Verificar
```bash
# Verificar que no hay secretos en variables públicas
grep -r "NEXT_PUBLIC.*SECRET" src/
grep -r "NEXT_PUBLIC.*KEY" src/
grep -r "NEXT_PUBLIC.*PASSWORD" src/

# Debe retornar vacío si está seguro
```

### Checklist de Seguridad
- [ ] ✅ No hay variables `NEXT_PUBLIC_` con secretos
- [ ] ✅ Credenciales solo en variables privadas del servidor
- [ ] ✅ No hay logs que expongan información sensible
- [ ] ✅ Errores no revelan configuración del sistema
- [ ] ✅ Variables de entorno documentadas correctamente

## 🚨 Acciones Inmediatas Requeridas

1. **Actualizar variables de entorno en producción:**
   - Eliminar todas las variables `NEXT_PUBLIC_` con secretos
   - Agregar las nuevas variables privadas del servidor

2. **Verificar despliegue:**
   - Actualizar configuración en AWS Amplify
   - Verificar que las nuevas variables están configuradas

3. **Rotar credenciales (Recomendado):**
   - Cambiar todos los client_secret expuestos
   - Generar nuevas credenciales para mayor seguridad

## 🔧 **next.config.js - Configuración Avanzada de Seguridad**

### Características de Seguridad Implementadas:

#### 1. **Validación Automática en Build Time**
```javascript
// Detecta automáticamente variables NEXT_PUBLIC_ con secretos
const validateEnvironmentSecurity = () => {
  // Busca patrones peligrosos: SECRET, KEY, PASSWORD, TOKEN, PRIVATE
  // Falla el build si encuentra variables inseguras
};
```

#### 2. **serverRuntimeConfig - Variables Ultra Seguras**
```javascript
serverRuntimeConfig: {
  // Variables que NUNCA se envían al cliente
  authConfig: {
    baseUrl: process.env.AUTH_BASE_URL,
    tokenPath: process.env.AUTH_TOKEN_PATH,
  },
  superAdminCredentials: {
    clientId: process.env.USER_SUP_ADMIN,
    clientSecret: process.env.KEY_SUP_ADMIN,
  }
}
```

#### 3. **Headers de Seguridad Automáticos**
- `X-Frame-Options: DENY` - Previene clickjacking
- `X-Content-Type-Options: nosniff` - Previene MIME sniffing
- `Referrer-Policy: strict-origin-when-cross-origin` - Controla referrers
- `X-XSS-Protection: 1; mode=block` - Protección XSS

#### 4. **Eliminación de Logs en Producción**
- Automáticamente elimina `console.log` en builds de producción
- Previene exposición accidental de información sensible

### Uso Seguro con serverConfig.js:

```javascript
// ✅ CORRECTO - Solo en el servidor
import { getProviderCredentials } from '@/utils/serverConfig';

export async function POST(request) {
  const credentials = getProviderCredentials('stop'); // Solo funciona en servidor
  // ...
}

// ❌ INCORRECTO - Intentar usar en el cliente
function ClientComponent() {
  const credentials = getProviderCredentials('stop'); // ERROR: Solo servidor
}
```

### Ventajas de esta Implementación:

1. **🔒 Seguridad por Diseño:** Imposible acceder a secretos desde el cliente
2. **🚨 Detección Temprana:** Falla el build si hay configuraciones inseguras
3. **🛡️ Protección Automática:** Headers de seguridad sin configuración manual
4. **📝 Logs Limpios:** No hay exposición accidental en producción
5. **🔍 Validación de Contexto:** Funciones que verifican servidor vs cliente

## 📞 Contacto
Si tienes dudas sobre la implementación de seguridad, contacta al equipo de desarrollo.