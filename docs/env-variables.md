# Variables de Entorno para Teral Officials Manager

Este documento describe las variables de entorno necesarias para ejecutar la aplicación correctamente.

## Variables de Entorno Públicas (NEXT_PUBLIC_)

⚠️ **IMPORTANTE:** Solo usar para configuraciones NO sensibles que pueden ser públicas:

```bash
# URL base de la API (pública)
NEXT_PUBLIC_API_BASE_URL=https://api.fintech-middleware.leancore.co

# ❌ NUNCA usar NEXT_PUBLIC_ para secretos, tokens o credenciales
# ❌ Las variables NEXT_PUBLIC_ son visibles en el navegador del usuario
```

## Variables de Entorno Privadas (Solo Servidor)

🔒 **CRÍTICO:** Estas variables contienen información sensible y SOLO están disponibles en el servidor:

```bash
# Credenciales de Super Admin (CRÍTICAS)
USER_SUP_ADMIN=your_super_admin_client_id
KEY_SUP_ADMIN=your_super_admin_client_secret

# URLs de Autenticación (privadas)
AUTH_URL=https://auth.leancore.co
AUTH_BASE_URL=https://auth.leancore.co
AUTH_TOKEN_PATH=/oauth2/token

# Credenciales YOYO (privadas)
YOYO_CLIENT_ID=your_yoyo_client_id
YOYO_CLIENT_SECRET=your_yoyo_client_secret

# Credenciales STOP (privadas)
STOP_CLIENT_ID=your_stop_client_id
STOP_CLIENT_SECRET=your_stop_client_secret

# Variables para AWS CloudWatch (opcional)
AWS_ACCESS_KEY_ID=your_aws_access_key_id
AWS_SECRET_ACCESS_KEY=your_aws_secret_access_key
AWS_REGION=us-east-1
```

## Configuración en AWS Amplify

Para configurar estas variables en AWS Amplify:

1. Ve a la consola de AWS Amplify
2. Selecciona tu aplicación
3. Ve a la pestaña "Variables de entorno"
4. Agrega todas las variables mencionadas anteriormente
5. Guarda los cambios

**IMPORTANTE:** Para un despliegue correcto, asegúrate de que todas las variables requeridas estén configuradas en Amplify. Las variables sin el prefijo `NEXT_PUBLIC_` solo están disponibles en el servidor, mientras que las que tienen el prefijo `NEXT_PUBLIC_` están disponibles tanto en el servidor como en el cliente.