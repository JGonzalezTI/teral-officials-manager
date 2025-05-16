# Variables de Entorno para Teral Officials Manager

Este documento describe las variables de entorno necesarias para ejecutar la aplicación correctamente.

## Variables públicas (accesibles en el cliente)

Estas variables se incluyen en el código del cliente y son visibles en el navegador. No deben contener secretos.

```
# Configuración general
NEXT_PUBLIC_AMPLIFY_DEPLOYMENT=true
NEXT_PUBLIC_APP_VERSION=1.0.0

# Configuración de YOYO
NEXT_PUBLIC_YOYO_CLIENT_ID=your_yoyo_client_id
NEXT_PUBLIC_YOYO_FINANCIAL_ENTITY_ID=your_yoyo_financial_entity_id

# Configuración de STOP
NEXT_PUBLIC_STOP_CLIENT_ID=your_stop_client_id
NEXT_PUBLIC_STOP_FINANCIAL_ENTITY_ID=your_stop_financial_entity_id

# Endpoints API
NEXT_PUBLIC_AUTH_BASE_URL=https://auth.leancore.co
NEXT_PUBLIC_AUTH_TOKEN_PATH=/oauth2/token
NEXT_PUBLIC_API_BASE_URL=https://api.leancore.co
NEXT_PUBLIC_FIND_USER_ENDPOINT=/find-app-account
NEXT_PUBLIC_UPDATE_BRANCH_ENDPOINT=/update-branch-for-app-account
NEXT_PUBLIC_CREATE_USER_ENDPOINT=/add-app-official-account
NEXT_PUBLIC_UPDATE_USER_ENDPOINT=/update-app-official-account
```

## Variables privadas (solo accesibles en el servidor)

Estas variables solo están disponibles en el servidor y nunca se envían al cliente. Aquí se deben almacenar todos los secretos.

```
# Secretos de autenticación
YOYO_CLIENT_SECRET=your_yoyo_client_secret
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