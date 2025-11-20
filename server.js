import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { LlamaCloudExtractor } from './index.js';
import dniPeruSchema from './dni-peru-schema.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Configuración de multer para subida de archivos
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = './uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // Límite de 10MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf|gif|bmp|webp|tiff/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos de imagen o PDF'));
    }
  }
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  next();
});

// Inicializar extractor
let extractor;
try {
  const apiKey = process.env.LLAMA_CLOUD_API_KEY;
  if (!apiKey) {
    console.error('⚠️  ADVERTENCIA: LLAMA_CLOUD_API_KEY no está configurada');
    console.log('   El servidor se iniciará pero las peticiones fallarán sin una API key válida');
  } else {
    extractor = new LlamaCloudExtractor(apiKey);
    console.log('✅ LlamaCloudExtractor inicializado correctamente');
  }
} catch (error) {
  console.error('❌ Error al inicializar LlamaCloudExtractor:', error.message);
}

// ==================== RUTAS ====================

/**
 * GET /
 * Ruta de bienvenida
 */
app.get('/', (req, res) => {
  res.json({
    message: 'LlamaCloud OCR API - DNI Peruano',
    version: '2.0.0',
    agent: 'dni_extractor',
    extraction_mode: 'MULTIMODAL',
    models: {
      parse: 'gemini-2.0-flash',
      extract: 'openai-gpt-4-1'
    },
    endpoint: 'POST /api/extract',
    documentation: 'Ver API.md'
  });
});

/**
 * GET /health
 * Verificar estado del servidor
 */
app.get('/health', (req, res) => {
  const isConfigured = !!process.env.LLAMA_CLOUD_API_KEY;
  res.json({
    status: 'ok',
    agent: 'dni_extractor',
    timestamp: new Date().toISOString(),
    apiKeyConfigured: isConfigured,
    uptime: process.uptime()
  });
});

/**
 * POST /api/extract
 * Extracción de DNI Peruano (método directo sin agentes)
 */
app.post('/api/extract', upload.single('file'), async (req, res) => {
  const startTime = Date.now();
  
  try {
    if (!extractor) {
      return res.status(500).json({
        success: false,
        error: 'Extractor no inicializado. Verifica LLAMA_CLOUD_API_KEY'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No se proporcionó ningún archivo'
      });
    }

    console.log(`📤 Procesando DNI peruano: ${req.file.originalname}`);

    const results = await extractor.extractDirect(
      req.file.path,
      dniPeruSchema.dataSchema,
      dniPeruSchema.config
    );

    // Limpiar archivo temporal
    fs.unlinkSync(req.file.path);

    const executionTime = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`⏱️  Tiempo de ejecución: ${executionTime}s`);

    res.json({
      success: true,
      data: results,
      metadata: {
        agent: 'dni_extractor',
        filename: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype,
        extraction_mode: dniPeruSchema.config.extraction_mode,
        parse_model: dniPeruSchema.config.parse_model,
        extract_model: dniPeruSchema.config.extract_model,
        execution_time: `${executionTime}s`
      }
    });

  } catch (error) {
    // Limpiar archivo en caso de error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    const executionTime = ((Date.now() - startTime) / 1000).toFixed(2);
    console.error(`❌ Error en extracción (${executionTime}s):`, error.message);
    
    res.status(500).json({
      success: false,
      error: error.message,
      execution_time: `${executionTime}s`
    });
  }
});


// Manejo de errores de multer
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'El archivo es demasiado grande. Máximo 10MB'
      });
    }
    return res.status(400).json({
      success: false,
      error: error.message
    });
  }
  
  if (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
  
  next();
});

// Ruta 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint no encontrado',
    availableEndpoints: [
      'GET /',
      'GET /health',
      'POST /api/extract'
    ]
  });
});


// Iniciar servidor
app.listen(PORT, () => {
  console.log('\n🚀 ========================================');
  console.log('   LlamaCloud OCR API Server');
  console.log('   ========================================');
  console.log(`   📡 Servidor corriendo en: http://localhost:${PORT}`);
  console.log(`   🔑 API Key configurada: ${process.env.LLAMA_CLOUD_API_KEY ? '✅ Sí' : '❌ No'}`);
  console.log('   ========================================');
  console.log('\n   Endpoints:');
  console.log(`   • GET  http://localhost:${PORT}/`);
  console.log(`   • GET  http://localhost:${PORT}/health`);
  console.log(`   • POST http://localhost:${PORT}/api/extract`);
  console.log('\n   ========================================');
  console.log('   🇵🇪 Agente: dni_extractor');
  console.log('   📋 Modo: MULTIMODAL');
  console.log('   🤖 Modelos: gemini-2.0-flash + gpt-4-1');
  console.log('   ========================================\n');
});

export default app;
