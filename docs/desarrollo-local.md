# Configuración para Desarrollo Local

Para ejecutar la aplicación en tu entorno local, sigue estos pasos:

## 1. Crea un archivo `.env.local`

Crea un archivo llamado `.env.local` en la raíz del proyecto con las siguientes variables:

```
# Variables públicas
NEXT_PUBLIC_AMPLIFY_DEPLOYMENT=false
NEXT_PUBLIC_APP_VERSION=1.0.0

# Configuración de YOYO
NEXT_PUBLIC_YOYO_CLIENT_ID=tu_client_id_yoyo
NEXT_PUBLIC_YOYO_FINANCIAL_ENTITY_ID=tu_entity_id_yoyo

# Configuración de STOP
NEXT_PUBLIC_STOP_CLIENT_ID=tu_client_id_stop
NEXT_PUBLIC_STOP_FINANCIAL_ENTITY_ID=tu_entity_id_stop

# Endpoints API
# ⚠️ VARIABLES PRIVADAS DEL SERVIDOR (NO usar NEXT_PUBLIC_)
AUTH_BASE_URL=https://auth.leancore.co
AUTH_TOKEN_PATH=/oauth2/token
NEXT_PUBLIC_API_BASE_URL=https://api.leancore.co
NEXT_PUBLIC_FIND_USER_ENDPOINT=/find-app-account
NEXT_PUBLIC_UPDATE_BRANCH_ENDPOINT=/update-branch-for-app-account
NEXT_PUBLIC_CREATE_USER_ENDPOINT=/add-app-official-account
NEXT_PUBLIC_UPDATE_USER_ENDPOINT=/update-app-official-account

# Variables privadas del servidor
YOYO_CLIENT_SECRET=tu_client_secret_yoyo
STOP_CLIENT_SECRET=tu_client_secret_stop
```

## 2. Instala las dependencias

```bash
npm install
```

## 3. Inicia el servidor de desarrollo

```bash
npm run dev
```

## Notas importantes

1. **NO compartas ni subas el archivo `.env.local`** al repositorio, ya que contiene información sensible.

2. Asegúrate de reemplazar los valores de ejemplo (`tu_client_id_yoyo`, etc.) con los valores reales proporcionados por el equipo de desarrollo.

3. En desarrollo local, la variable `NEXT_PUBLIC_AMPLIFY_DEPLOYMENT` debe estar configurada como `false`.

4. Para probar las características que requieren AWS (como el logging en CloudWatch), necesitarás configurar credenciales de AWS válidas en tu archivo `.env.local`:

   ```
   AWS_ACCESS_KEY_ID=tu_aws_access_key
   AWS_SECRET_ACCESS_KEY=tu_aws_secret_key
   AWS_REGION=us-east-1
   ```

5. La aplicación local utilizará el endpoint `/api/auth/token` para obtener tokens de autenticación, que está configurado para usar los secretos de cliente del entorno del servidor.