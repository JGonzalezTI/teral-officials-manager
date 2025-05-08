# Guía de Despliegue en AWS Amplify

Esta guía te ayudará a desplegar la aplicación Teral Officials Manager en AWS Amplify y configurar el sistema de logging en CloudWatch.

## Requisitos previos

1. Una cuenta de AWS
2. Git con tu repositorio configurado
3. Node.js y npm instalados localmente
4. AWS CLI configurado (opcional, pero recomendado)

## Paso 1: Preparar el código para producción

1. Asegúrate de que todos los cambios estén guardados y commiteados
2. Verifica que la aplicación funcione correctamente en local:

```bash
npm run build
npm start
```

## Paso 2: Crear el proyecto en AWS Amplify

1. Inicia sesión en la [consola de AWS](https://aws.amazon.com/console/)
2. Ve a AWS Amplify
3. Haz clic en "Create app"
4. Selecciona "Host web app"
5. Elige tu proveedor de código (GitHub, BitBucket, etc.)
6. Autoriza AWS Amplify para acceder a tu repositorio
7. Selecciona el repositorio y la rama a desplegar (normalmente `main` o `master`)

## Paso 3: Configurar el despliegue

1. En la pantalla de configuración, Amplify detectará automáticamente el framework (Next.js)
2. Asegúrate de que el comando de build sea:

```bash
npm ci && npm install aws-sdk && npm run build
```

3. Haz clic en "Advanced settings"
4. Agrega las siguientes variables de entorno:
   - `NEXT_PUBLIC_AMPLIFY_DEPLOYMENT` = `true`
   - `NEXT_PUBLIC_APP_VERSION` = `1.0.0`

5. Haz clic en "Next" y luego "Save and deploy"

## Paso 4: Configurar permisos para CloudWatch Logs

1. Ve a la consola de AWS IAM
2. Haz clic en "Roles" en el menú lateral izquierdo
3. Haz clic en "Create role"
4. Selecciona "AWS service" como entidad de confianza
5. Busca y selecciona "Amplify" como servicio
6. Haz clic en "Next"
7. Busca y añade la política "CloudWatchLogsFullAccess" (para simplificar; en producción usa una política más restrictiva)
8. Haz clic en "Next"
9. Nombra el rol como "AmplifyCloudWatchLogsRole"
10. Haz clic en "Create role"

## Paso 5: Asociar el rol IAM al proyecto de Amplify

1. Regresa a la consola de AWS Amplify
2. Selecciona tu aplicación
3. Ve a "App settings" > "General"
4. Desplázate hasta "Service role"
5. Haz clic en "Edit"
6. Selecciona el rol que creaste ("AmplifyCloudWatchLogsRole")
7. Haz clic en "Save"

## Paso 6: Habilitar CloudWatch Logs

1. Edita el archivo `src/app/api/log/route.js` en tu repositorio
2. Descomenta el código AWS SDK (líneas 33-47 aproximadamente)
3. Asegúrate de que la configuración del logGroup sea correcta:

```javascript
logGroupName: '/teral-officials-manager/app-logs',
```

4. Guarda el archivo, commit y push a tu repositorio

```bash
git add .
git commit -m "Habilitar CloudWatch Logs"
git push
```

## Paso 7: Verificar el despliegue automático

1. Amplify detectará automáticamente el push y comenzará un nuevo despliegue
2. Espera a que el despliegue se complete (normalmente toma unos minutos)
3. Una vez completado, haz clic en el enlace de tu aplicación para verificar que funciona correctamente

## Paso 8: Verificar la configuración de CloudWatch Logs

1. Ve a la consola de CloudWatch
2. En el menú lateral, selecciona "Log groups"
3. Deberías ver un grupo de logs llamado `/teral-officials-manager/app-logs`
4. Realiza algunas acciones en la aplicación (login, búsqueda, etc.)
5. Vuelve a la consola de CloudWatch y verifica que los logs estén llegando

## Paso 9: Configurar el dominio personalizado (opcional)

1. En la consola de Amplify, selecciona tu aplicación
2. Ve a "Domain management"
3. Haz clic en "Add domain"
4. Sigue las instrucciones para configurar tu dominio personalizado

## Paso 10: Configurar notificaciones (opcional)

1. En la consola de Amplify, selecciona tu aplicación
2. Ve a "Notifications"
3. Configura notificaciones por email para eventos de despliegue

## Solución de problemas comunes

### Los logs no aparecen en CloudWatch

1. Verifica que el rol IAM tenga los permisos correctos
2. Asegúrate de que las variables de entorno estén configuradas correctamente
3. Revisa los logs de la aplicación en la consola de Amplify para ver si hay errores

### El despliegue falla

1. Revisa los logs de construcción en la consola de Amplify
2. Verifica que todas las dependencias estén correctamente instaladas
3. Asegúrate de que el archivo `amplify.yml` sea válido

### La aplicación se despliega pero no funciona correctamente

1. Verifica que las rutas de API estén funcionando correctamente
2. Comprueba si hay errores de CORS
3. Revisa la consola del navegador para ver errores JavaScript

## Recursos adicionales

- [Documentación oficial de AWS Amplify](https://docs.aws.amazon.com/amplify/)
- [Guía de CloudWatch Logs](https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/WhatIsCloudWatchLogs.html)
- [Guía de IAM para Amplify](https://docs.aws.amazon.com/amplify/latest/userguide/security-iam.html) 