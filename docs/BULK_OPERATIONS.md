# Gestión Masiva de Funcionarios

## 📋 Descripción

El módulo de gestión masiva permite a los administradores crear o eliminar funcionarios en lote mediante archivos Excel, facilitando la administración de grandes cantidades de funcionarios de manera eficiente.

## 🚀 Características

### ✅ Funcionalidades Implementadas

- **Importación desde Excel**: Subir archivos .xlsx y .xls
- **Validación automática**: Verificación de datos antes de procesar
- **Operaciones masivas**: Crear o eliminar funcionarios en lote
- **Plantilla descargable**: Formato estándar para facilitar la carga
- **Vista previa**: Revisión de datos antes de confirmar operaciones
- **Progreso en tiempo real**: Barra de progreso durante el procesamiento
- **Reporte de resultados**: Detalle de éxitos y errores
- **Exportación**: Descargar listas de funcionarios en Excel

## 📊 Formato de Excel

### Columnas Requeridas

| Columna | Descripción | Ejemplo | Validación |
|---------|-------------|---------|------------|
| **Nombre** | Nombre completo del funcionario | Juan Pérez García | Mín. 2 caracteres, máx. 100 |
| **Cédula** | Número de cédula | 1234567890 | Solo números, 6-12 dígitos |
| **Teléfono** | Número de teléfono | 3001234567 | 10 dígitos, se agrega +57 |
| **Empresa** | Empresa (STOP o YOYO) | STOP | Debe ser STOP o YOYO |
| **Código Tienda** | Código de 3 dígitos | 001 | Exactamente 3 dígitos |
| **Contraseña** | Contraseña del funcionario | password123 | Mín. 6 caracteres, letras y números |

### Columnas Opcionales

| Columna | Descripción | Comportamiento |
|---------|-------------|----------------|
| **Email Generado** | Email automático | Se genera como `cedula@stopyoyo.com.co` |

## 📥 Plantilla de Excel

### Descargar Plantilla

1. Ir a **Gestión Masiva** desde el dashboard
2. Hacer clic en **"Descargar Plantilla"**
3. Se descarga `plantilla_funcionarios.xlsx`

### Estructura de la Plantilla

```
| Nombre              | Cédula      | Teléfono    | Empresa | Código Tienda | Contraseña   | Email Generado            |
|---------------------|-------------|-------------|---------|---------------|--------------|---------------------------|
| Juan Pérez García   | 1234567890  | 3001234567  | STOP    | 001           | password123  | 1234567890@stopyoyo.com.co|
| María López Rodríguez| 0987654321 | 3109876543  | YOYO    | 002           | password456  | 0987654321@stopyoyo.com.co|
```

## 🔄 Flujo de Trabajo

### 1. Preparar Archivo Excel

1. **Descargar plantilla** desde el sistema
2. **Llenar datos** con información de funcionarios
3. **Validar formato** según las reglas establecidas
4. **Guardar archivo** en formato .xlsx o .xls

### 2. Subir y Procesar

1. **Acceder** a Gestión Masiva desde el dashboard
2. **Seleccionar archivo** Excel con los datos
3. **Procesar archivo** para validación automática
4. **Revisar resultados** de la validación

### 3. Validación y Vista Previa

El sistema mostrará:
- **Total de filas** procesadas
- **Filas válidas** listas para procesar
- **Errores encontrados** con detalles específicos
- **Vista previa** de los primeros 10 funcionarios válidos

### 4. Seleccionar Operación

- **Crear Funcionarios**: Agregar nuevos funcionarios al sistema
- **Eliminar Funcionarios**: Remover funcionarios existentes

### 5. Confirmar y Ejecutar

1. **Revisar resumen** de la operación
2. **Confirmar acción** (no se puede deshacer)
3. **Procesar en lote** con barra de progreso
4. **Ver resultados** detallados

## ⚠️ Validaciones

### Validaciones de Datos

- **Nombre**: Requerido, 2-100 caracteres, solo letras y espacios
- **Cédula**: Requerida, solo números, 6-12 dígitos
- **Teléfono**: Requerido, se formatea automáticamente con +57
- **Empresa**: Debe ser exactamente "STOP" o "YOYO"
- **Código Tienda**: Exactamente 3 dígitos numéricos
- **Contraseña**: Mínimo 6 caracteres, debe incluir letras y números

### Manejo de Errores

- **Errores por fila**: Se muestran específicamente qué fila tiene problemas
- **Validación previa**: No se procesan filas con errores
- **Reporte detallado**: Lista de éxitos y fallos al final

## 📊 Operaciones Soportadas

### Crear Funcionarios Masivamente

- **Endpoint**: `POST /add-app-official-account`
- **Autenticación**: OAuth2 automática
- **Procesamiento**: Uno por uno con pausa de 100ms
- **Resultado**: Lista de funcionarios creados exitosamente

### Eliminar Funcionarios Masivamente

- **Endpoint**: `DELETE /delete-app-official-account` (preparado)
- **Autenticación**: OAuth2 automática
- **Procesamiento**: Uno por uno con pausa de 100ms
- **Resultado**: Lista de funcionarios eliminados exitosamente

## 📈 Reportes y Resultados

### Resumen de Operación

```
✅ Operación completada: 45 exitosos, 2 fallidos
```

### Detalles de Éxitos
- Lista de funcionarios procesados correctamente
- Información de cada funcionario creado/eliminado

### Detalles de Errores
- **Fila específica** donde ocurrió el error
- **Tipo de error** (validación, API, etc.)
- **Mensaje detallado** del problema

## 🔧 Configuración Técnica

### Archivos Principales

- `src/services/bulkOperationsService.js` - Lógica de operaciones masivas
- `src/components/BulkOperations.js` - Interfaz de usuario
- `src/app/bulk/page.js` - Página dedicada

### Dependencias

- `xlsx` - Procesamiento de archivos Excel
- `file-saver` - Descarga de archivos

### Límites y Consideraciones

- **Tamaño de archivo**: Recomendado máximo 1000 filas
- **Tiempo de procesamiento**: ~1 segundo por funcionario
- **Memoria**: Los archivos se procesan en memoria
- **Red**: Cada operación requiere conexión a internet

## 🚨 Mejores Prácticas

### Preparación de Datos

1. **Usar la plantilla oficial** del sistema
2. **Validar datos manualmente** antes de subir
3. **Verificar códigos de tienda** existentes
4. **Usar contraseñas seguras** para funcionarios

### Operaciones Masivas

1. **Hacer backup** antes de eliminaciones masivas
2. **Procesar en lotes pequeños** (máximo 100 funcionarios)
3. **Verificar resultados** antes de cerrar
4. **Mantener registro** de operaciones realizadas

### Solución de Problemas

1. **Revisar errores** en el reporte final
2. **Corregir archivo Excel** y reintentar
3. **Verificar conexión** a internet durante procesamiento
4. **Contactar soporte** si persisten errores

## 📞 Soporte

Para problemas con la gestión masiva:

1. **Verificar formato** del archivo Excel
2. **Revisar validaciones** específicas
3. **Comprobar conexión** a internet
4. **Contactar administrador** del sistema

---

**Desarrollado por el equipo de LeanCore** 🚀
