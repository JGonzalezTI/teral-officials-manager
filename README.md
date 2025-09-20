# Dashboard Administrativo - Gestión de Funcionarios

Sistema web administrativo para la gestión de funcionarios de las empresas STOP y YOYO, desarrollado con Next.js y Material-UI.

## 🚀 Características

### ✅ Funcionalidades Implementadas

- **Autenticación segura** con contraseñas de administrador
- **Gestión completa de funcionarios** (CRUD)
- **Creación de funcionarios** con validación automática
- **Actualización de contraseñas** de funcionarios existentes
- **Eliminación de funcionarios** (preparado para endpoint futuro)
- **Convención de email automática** (`cedula@stopyoyo.com.co`)
- **Interfaz responsiva** con Material-UI
- **Validaciones robustas** en frontend y backend
- **Manejo de sesiones** con expiración automática
- **Logging de actividades** para auditoría

### 🔧 Tecnologías Utilizadas

- **Next.js 14** - Framework de React
- **Material-UI (MUI)** - Biblioteca de componentes UI
- **React Hooks** - Gestión de estado y efectos
- **Axios** - Cliente HTTP para API calls
- **JavaScript ES6+** - Lenguaje de programación

## 📋 Requisitos del Sistema

### Endpoints de API Disponibles

#### 1. Crear Funcionario
```http
POST {{prod_url}}/add-app-official-account
Content-Type: application/json

{
  "financial_entity_id": "713bf1d6-9e5d-4b48-b211-7bc5ec736130", // STOP
  // "financial_entity_id": "f0f6b280-b6f8-4b2c-ba3c-0ead0c15590e", // YOYO
  "name": "KELLY YOJANA MACIAS CASTILLO",
  "phone": "+511003811962",
  "cedula": "1003811962",
  "role": "analyst",
  "branch_office": "269",
  "password": "stopyoyo8956*"
}
```

#### 2. Actualizar Contraseña
```http
POST {{prod_url}}/change-custom-password
Content-Type: application/json

{
  "email": "1100626068@stopyoyo.com.co",
  "password": "stopyoyo9078*"
}
```

### Endpoints Preparados (Futuros)

#### 3. Eliminar Funcionario
```http
DELETE {{prod_url}}/delete-app-official-account
Content-Type: application/json

{
  "financial_entity_id": "713bf1d6-9e5d-4b48-b211-7bc5ec736130",
  "cedula": "1003811962"
}
```

#### 4. Listar Funcionarios
```http
POST {{prod_url}}/list-app-officials
Content-Type: application/json

{
  "financial_entity_id": "713bf1d6-9e5d-4b48-b211-7bc5ec736130"
}
```

## 🏗️ Estructura del Proyecto

```
src/
├── app/
│   ├── dashboard/
│   │   └── page.js          # Dashboard principal
│   ├── layout.js            # Layout raíz
│   └── page.js              # Página de login
├── components/
│   └── LoadingSpinner.js    # Componentes de loading
├── hooks/
│   └── useAuth.js           # Hook de autenticación
├── services/
│   └── officialsService.js  # Servicios de API
└── utils/
    ├── config.js            # Configuración del sistema
    └── validations.js       # Validaciones de datos
```

## 🚀 Instalación y Configuración

### 1. Clonar el Repositorio
```bash
git clone <repository-url>
cd teral-officials-manager
```

### 2. Instalar Dependencias
```bash
npm install
```

### 3. Configurar Variables de Entorno
Crear archivo `.env.local` basado en `env.example`:
```env
# URLs de API
NEXT_PUBLIC_API_BASE_URL=https://api.fintech-middleware.leancore.co
NEXT_PUBLIC_AUTH_URL=https://auth.leancore.co

# Credenciales OAuth2 (REQUERIDO)
NEXT_PUBLIC_USER_SUP_ADMIN=tu_client_id_aqui
NEXT_PUBLIC_KEY_SUP_ADMIN=tu_client_secret_aqui
```

### 4. Ejecutar en Desarrollo
```bash
npm run dev
```

### 5. Construir para Producción
```bash
npm run build
npm start
```

## 🔐 Autenticación

### Autenticación OAuth2
El sistema utiliza OAuth2 para autenticar todas las peticiones a la API:

```http
POST {{auth_url}}/oauth2/token
Content-Type: application/json

{
  "client_id": "{{USER_SUP_ADMIN}}",
  "client_secret": "{{KEY_SUP_ADMIN}}"
}
```

**Respuesta:**
```json
{
  "access_token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "Bearer",
  "expires_in": 3600
}
```

### Contraseñas de Administrador (Dashboard)
El sistema utiliza un conjunto de contraseñas predefinidas para el acceso administrativo:

```javascript
const ADMIN_PASSWORDS = [
  'Lc@2t5', '7Kp#9q', 'E3$m5Z', 'Vx8&7J', 'T4!p9D',
  'Q2w#E4', 'Z7@x9R', 'M3$n8P', 'B5^k2S', 'H7*d3A',
  'J9!f5N', 'G4@v6Y', 'P2#c7U', 'F6$r3W', 'X5%b8K',
  'D3&z9L', 'S8*m4C', '2Tr!p5', 'N7@j3V', 'W4#g6Y'
];
```

### Gestión de Sesiones
- **Duración Dashboard**: 24 horas
- **Duración Token OAuth2**: 1 hora (se renueva automáticamente)
- **Inactividad**: 30 minutos
- **Verificación**: Cada minuto
- **Almacenamiento**: localStorage + cache en memoria
- **Renovación automática**: Los tokens se renuevan antes de expirar

## 📝 Uso del Sistema

### 1. Acceso al Dashboard
1. Navegar a la aplicación
2. Ingresar una contraseña de administrador válida
3. El sistema redirige automáticamente al dashboard

### 2. Crear Funcionario
1. Hacer clic en "Crear Funcionario"
2. Llenar el formulario con:
   - **Nombre completo**
   - **Cédula** (solo números)
   - **Teléfono** (se agrega +57 automáticamente)
   - **Código de tienda** (exactamente 3 dígitos)
   - **Empresa** (STOP o YOYO)
   - **Contraseña**
3. El email se genera automáticamente: `cedula@stopyoyo.com.co`

### 3. Actualizar Contraseña
1. Hacer clic en el ícono de candado junto al funcionario
2. Ingresar la nueva contraseña
3. Confirmar la actualización

### 4. Eliminar Funcionario
1. Hacer clic en el ícono de eliminación
2. Confirmar la acción
3. El funcionario se elimina del sistema

## 🔧 Configuración Avanzada

### Personalizar Validaciones
Editar `src/utils/validations.js` para modificar las reglas de validación.

### Configurar API
Modificar `src/utils/config.js` para cambiar URLs, timeouts y configuraciones.

### Personalizar Tema
El tema de Material-UI se puede personalizar en cada página o crear un tema global.

## 🐛 Solución de Problemas

### Error de Conexión
- Verificar que la URL de la API sea correcta
- Comprobar la conexión a internet
- Revisar los logs de la consola del navegador

### Error de Autenticación
- **Dashboard**: Verificar que la contraseña sea correcta
- **OAuth2**: Verificar que las credenciales (`USER_SUP_ADMIN`, `KEY_SUP_ADMIN`) sean correctas
- **Token expirado**: El sistema renueva automáticamente, pero si falla, limpiar cache
- Limpiar el localStorage del navegador
- Recargar la página

### Error de Validación
- Revisar que todos los campos requeridos estén llenos
- Verificar el formato de los datos ingresados
- Consultar los mensajes de error específicos

## 📊 Monitoreo y Logs

El sistema incluye logging automático de todas las operaciones:
- Creación de funcionarios
- Actualización de contraseñas
- Eliminación de funcionarios
- Errores y excepciones
- Actividad de usuarios

## 🔄 Próximas Funcionalidades

- [ ] Endpoint de eliminación de funcionarios
- [ ] Endpoint de listado de funcionarios
- [ ] Paginación en la lista
- [ ] Filtros y búsqueda
- [ ] Exportación de datos
- [ ] Historial de cambios
- [ ] Notificaciones por email
- [ ] Dashboard de estadísticas

## 🤝 Contribución

1. Fork el proyecto
2. Crear una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abrir un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.

## 📞 Soporte

Para soporte técnico o preguntas sobre el sistema, contactar al equipo de desarrollo.

---

**Desarrollado por el equipo de LeanCore para STOP y YOYO** 🚀
