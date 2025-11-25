# Cédulas con Sufijos para Múltiples Marcas

## 📋 Resumen

Los funcionarios que necesitan acceso a **ambas marcas** (STOP y YOYO) deben crearse con cédulas que incluyen sufijos `_0` o `_1`.

## 🎯 Problema

- La API no permite crear dos funcionarios con la misma cédula
- Algunos funcionarios necesitan acceso a ambas marcas (STOP y YOYO)
- Solución: Agregar sufijos `_0` o `_1` a la cédula

## ✅ Formato Válido

### Cédulas sin sufijo (funcionario con una sola marca)
```
1031136322
1021666743
```

### Cédulas con sufijo (funcionario con múltiples marcas)
```
1031136322_0  → Acceso a STOP
1031136322_1  → Acceso a YOYO

1021666743_0  → Acceso a STOP
1021666743_1  → Acceso a YOYO
```

## 🔧 Implementación Técnica

### 1. Validación de Cédula
- **Regex**: `/^\d+(_[0-9])?$/`
- **Permite**: Números con sufijo opcional `_` seguido de un dígito
- **Archivo**: `src/utils/validations.js` → `validateCedula()`

### 2. Generación de Email
- **Formato**: `cedula@stopyoyo.com.co`
- **Ejemplos**:
  - `1031136322_0@stopyoyo.com.co`
  - `1031136322_1@stopyoyo.com.co`
- **Archivo**: `src/utils/config.js` → `EMAIL_CONFIG.generateEmail()`

### 3. Formularios
- **Dashboard**: Campo cédula permite `_` y números
- **Creación masiva**: Excel acepta cédulas con sufijos
- **Archivo**: `src/app/dashboard/page.js`

## 📝 Ejemplo de Uso

### Crear funcionario individual (Dashboard)
```
Nombre: Juan Pérez
Cédula: 1031136322_0
Teléfono: 3001234567
Código Tienda: 250
Contraseña: stopyoyo123*
```

### Crear funcionarios masivos (Excel)
```csv
Nombre                          Cédula          Teléfono    Código Tienda   Contraseña
PAULA ANDREA CALDERON CARDENAS  1105792846_0    1105792846  250             stopyoyo9856*
PAULA ANDREA CALDERON CARDENAS  1105792846_1    1105792846  823             stopyoyo6736*
```

## ⚠️ Notas Importantes

1. **El sufijo es obligatorio** si el funcionario necesita acceso a múltiples marcas
2. **El sufijo es parte del email** generado automáticamente
3. **El sufijo se mantiene** en toda la base de datos
4. **No se puede eliminar** el sufijo después de crear el funcionario

## 🚨 Errores Comunes

### ❌ Error: Sistema elimina el sufijo
**Causa**: Validación con `replace(/\D/g, '')` que elimina caracteres no numéricos

**Solución**: Usar `replace(/[^0-9_]/g, '')` para permitir guión bajo

### ❌ Error: Email sin sufijo
**Causa**: Función `generateEmail()` eliminando el sufijo

**Solución**: Asegurar que `generateEmail()` mantenga el sufijo en el email

## 🔗 Archivos Relacionados

- `src/utils/validations.js` - Validación de cédulas
- `src/utils/config.js` - Generación de emails
- `src/app/dashboard/page.js` - Formulario individual
- `src/services/bulkOperationsService.js` - Creación masiva
- `src/components/BulkOperations.js` - UI de creación masiva


