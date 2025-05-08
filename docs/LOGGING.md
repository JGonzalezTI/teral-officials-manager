# Configuración de Logging en CloudWatch para Teral Officials Manager

Este documento explica cómo configurar y habilitar el logging en CloudWatch para la aplicación Teral Officials Manager cuando está desplegada en AWS Amplify.

## Resumen

La aplicación está configurada para enviar logs detallados a CloudWatch. Los logs incluyen:
- Inicio y cierre de sesión de usuarios (manual y por inactividad)
- Búsquedas de usuarios por cédula
- Creación y edición de usuarios
- Errores y excepciones

## Requisitos

Para que el logging funcione correctamente en producción, necesitas:
1. Una cuenta de AWS
2. La aplicación desplegada en AWS Amplify
3. Permisos IAM adecuados para CloudWatch Logs

## Pasos para configurar CloudWatch Logs en Amplify

### 1. Configurar la instalación de dependencias necesarias

La dependencia aws-sdk se instalará automáticamente durante el proceso de despliegue en Amplify. Esto debe configurarse en la configuración de build de Amplify con el siguiente comando:

```bash
npm ci && npm install aws-sdk && npm run build
```

### 2. Crear un rol IAM con permisos de CloudWatch Logs

1. Ve a la consola AWS y navega a IAM
2. Crea un nuevo rol para Amplify
3. Añade la siguiente política de permisos:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents",
        "logs:DescribeLogStreams"
      ],
      "Resource": [
        "arn:aws:logs:*:*:log-group:/teral-officials-manager/*"
      ]
    }
  ]
}
```

### 3. Configurar Amplify para usar el rol IAM

1. Ve a la consola de AWS Amplify
2. Selecciona tu aplicación
3. Navega a **Configuración de aplicación** > **Acceso a servicios de AWS**
4. Selecciona el rol IAM que creaste

### 4. Descomentando el código de la API

Una vez configurados los permisos, edita el archivo `src/app/api/log/route.js` y descomenta el código que usa AWS SDK para enviar logs a CloudWatch.

### 5. Verificar la configuración

1. Despliega la aplicación nuevamente
2. Accede a la aplicación y realiza algunas acciones
3. Verifica en la consola de CloudWatch Logs que los logs estén siendo enviados correctamente

## Estructura de los Logs

Cada evento de log tiene la siguiente estructura:

```json
{
  "timestamp": "2023-06-01T12:00:00.000Z",
  "eventType": "USER_LOGIN",
  "sessionId": "session-1234567890",
  "data": {
    // Datos específicos del evento
  },
  "userAgent": "Mozilla/5.0...",
  "path": "/",
  "environment": "production",
  "appVersion": "1.0.0",
  "serverTimestamp": "2023-06-01T12:00:00.100Z"
}
```

## Tipos de eventos registrados

La aplicación registra los siguientes tipos de eventos:

| Evento | Descripción |
|--------|-------------|
| `SESSION_RESTORED` | Sesión restaurada al recargar la página |
| `LOGIN_ATTEMPT` | Intento de inicio de sesión |
| `LOGIN_SUCCESS` | Inicio de sesión exitoso |
| `LOGIN_FAILED` | Inicio de sesión fallido |
| `USER_LOGOUT` | Cierre de sesión manual |
| `SESSION_TIMEOUT` | Cierre de sesión por inactividad |
| `USER_SEARCH` | Búsqueda de usuario por cédula |
| `SEARCH_RESULT` | Resultado de búsqueda de usuario |
| `SEARCH_ERROR` | Error en búsqueda de usuario |
| `SAVE_USER_ATTEMPT` | Intento de guardar/crear usuario |
| `USER_UPDATED` | Usuario actualizado exitosamente |
| `USER_CREATED` | Usuario creado exitosamente |
| `SAVE_USER_ERROR` | Error al guardar/crear usuario |

## Análisis de Logs

Se recomienda configurar paneles y alarmas en CloudWatch para monitorear:
- Frecuencia de inicios de sesión
- Errores de autenticación
- Usuarios más buscados
- Errores más comunes

## Consideraciones de seguridad

1. Los logs nunca incluyen contraseñas completas
2. Las contraseñas modificadas se registran como "***REDACTED***"
3. Se incluye un ID de sesión aleatorio para rastrear sesiones sin identificar usuarios
4. Se registra información mínima necesaria para debugging 