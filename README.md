# LlamaCloud OCR - DNI Peruano 🇵🇪

API REST minimalista para extracción de datos de **DNI Peruano** usando **LlamaCloud MULTIMODAL**.

## 🚀 Características

- ✅ **Un solo endpoint**: `POST /api/extract`
- ✅ **Agente único**: `dni_extractor`
- ✅ **MULTIMODAL**: Gemini 2.0 Flash + GPT-4
- ✅ Extracción directa sin agentes
- ✅ Soporte para imágenes y PDFs

## 📋 Requisitos

- Node.js >= 18.0.0 (con soporte ES Modules)
- Cuenta en [LlamaCloud](https://cloud.llamaindex.ai/)
- API Key de LlamaCloud

## 🔧 Instalación

```bash
# Clonar o descargar el proyecto
cd llamacloud-ocr

# Instalar dependencias
npm install
```

## 🔑 Configuración

1. Obtén tu API key desde [LlamaCloud](https://cloud.llamaindex.ai/)

2. Configura las variables de entorno:

**Opción A: Archivo .env (Recomendado)**

```bash
# Copia el archivo de ejemplo
cp .env.example .env

# Edita el archivo .env y agrega tu API key
```

Contenido del archivo `.env`:
```env
LLAMA_CLOUD_API_KEY=tu-api-key-aqui
PORT=3000
```

**Opción B: Variable de entorno en terminal**

```bash
export LLAMA_CLOUD_API_KEY="tu-api-key-aqui"
```

## 💻 Uso

Inicia el servidor:

```bash
npm start
```

Extrae datos de DNI:

```bash
curl -X POST http://localhost:3000/api/extract \
  -F "file=@dni-peru.jpg"
```

Respuesta:

```json
{
  "success": true,
  "data": {
    "cui": "12345678",
    "prenombres": "JUAN CARLOS",
    "apellidos": "PEREZ GARCIA",
    "sexo": "M",
    "estado_civil": "SOLTERO",
    "fecha_nacimiento": "1990-03-15",
    ...
  },
  "metadata": {
    "agent": "dni_extractor",
    "extraction_mode": "MULTIMODAL"
  }
}
```

## 📋 Campos del DNI Peruano

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `cui` | string \| null | Código Único de Identificación |
| `prenombres` | string \| null | Prenombres del individuo |
| `apellidos` | string \| null | Apellidos completos |
| `perimer_apellido` | string \| null | Primer apellido |
| `segundo_apellido` | string \| null | Segundo apellido |
| `sexo` | string \| null | Sexo (M/F) |
| `estado_civil` | string \| null | CASADO, SOLTERO, VIUDO, DIVORCIADO |
| `fecha_nacimiento` | string \| null | Formato: YYYY-MM-DD |
| `nacionalidad` | string \| null | Código ISO (ej: PER) |
| `fecha_emision` | string \| null | Formato: YYYY-MM-DD |
| `fecha_caducidad` | string \| null | Formato: YYYY-MM-DD |
| `mrz` | string \| null | Machine Readable Zone |
| `nro_tarjeta` | string \| null | Número de tarjeta |

## 🤖 Modelos

- **Parse**: gemini-2.0-flash
- **Extract**: openai-gpt-4-1
- **Modo**: MULTIMODAL

## 📄 Licencia

ISC
