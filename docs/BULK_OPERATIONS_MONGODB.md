# Operaciones Masivas con MongoDB

## 📋 Formato del Archivo Excel Actualizado

### **Nuevo Formato (Sin columna "Empresa")**

| Columna | Descripción | Requerido | Ejemplo |
|---------|-------------|-----------|---------|
| **Nombre** | Nombre completo del funcionario | ✅ Sí | Juan Pérez García |
| **Cédula** | Número de cédula | ✅ Sí | 1234567890 |
| **Teléfono** | Número de teléfono | ✅ Sí | 3001234567 |
| **Código Tienda** | Código interno de la tienda | ✅ Sí | 867 |
| **Contraseña** | Contraseña para el funcionario | ✅ Sí | password123* |

### **Cambios Implementados**

1. **❌ Eliminado**: Columna "Empresa" (ya no es obligatoria)
2. **✅ Agregado**: Validación automática del `financial_entity_id` desde MongoDB
3. **🔧 Mejorado**: El sistema obtiene automáticamente la entidad financiera usando el código de tienda

## 🔧 Configuración Requerida

### **Variables de Entorno**

```env
# MongoDB Connection
MONGO_URI=mongodb://usuario:password@host:puerto/database
```

### **Estructura de MongoDB**

```javascript
// Colección: middleware.branch_office_resource
{
  "_id": "c8160687-c146-4383-b315-736ed2f56b96",
  "financial_entity_id": "713bf1d6-9e5d-4b48-b211-7bc5ec736130",
  "parent_id": "00a29d08-b75b-4640-8022-bb958fad3115",
  "code": "8b6ef",
  "name": "867 YOYO BOGOTA PLAZA CENTRAL",
  "internal_code": "867",
  "branch_office_id": "5aed2-b9180-8b6ef"
}
```

## 🚀 Flujo de Procesamiento

1. **📤 Carga del Excel**: Usuario sube archivo con nuevo formato
2. **🔍 Validación**: Sistema valida campos obligatorios
3. **🗄️ Consulta MongoDB**: Para cada código de tienda, consulta `internal_code`
4. **✅ Obtención de Entidad**: Extrae `financial_entity_id` automáticamente
5. **📝 Creación**: Crea funcionario con `financial_entity_id` correcto

## 📊 Ventajas del Nuevo Sistema

- **⚡ Automatización**: No más búsqueda manual de entidades financieras
- **🎯 Precisión**: Elimina errores de selección manual de empresa
- **📈 Eficiencia**: Proceso más rápido y confiable
- **🔒 Consistencia**: Garantiza que cada funcionario tenga la entidad correcta

## 🛠️ Archivos Modificados

- `src/services/mongoService.js` - Nuevo servicio MongoDB
- `src/utils/validations.js` - Validaciones actualizadas
- `src/services/bulkOperationsService.js` - Lógica de procesamiento
- `src/components/BulkOperations.js` - Interfaz actualizada
- `env.example` - Variable MONGO_URI agregada

## 📝 Ejemplo de Uso

```javascript
// El sistema automáticamente:
const codigoTienda = "867";
const financialEntityId = await getFinancialEntityByInternalCode(codigoTienda);
// Resultado: "713bf1d6-9e5d-4b48-b211-7bc5ec736130" (YOYO)
```

## ⚠️ Consideraciones

- **MongoDB debe estar accesible** desde el servidor
- **Códigos de tienda deben existir** en la base de datos
- **Conexión estable** requerida para operaciones masivas
- **Logs detallados** para debugging de consultas
