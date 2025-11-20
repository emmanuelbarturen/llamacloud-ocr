import fs from 'fs';
import FormData from 'form-data';

/**
 * Cliente para LlamaCloud Services - Extracción de DNI Peruano
 * Documentación: https://developers.llamaindex.ai/python/cloud/llamaextract/getting_started/api/
 */
class LlamaCloudExtractor {
  constructor(apiKey, baseUrl = 'https://api.cloud.llamaindex.ai') {
    if (!apiKey) {
      throw new Error('Se requiere una API key de LlamaCloud');
    }
    this.apiKey = apiKey;
    this.baseUrl = baseUrl;
    this.agentCache = null; // Cache del agente
  }

  /**
   * Obtiene o crea el agente dni_extractor
   * @param {object} dataSchema - Esquema de datos
   * @param {object} config - Configuración
   * @returns {Promise<object>} - Agente
   */
  async getOrCreateAgent(dataSchema, config) {
    // Si ya tenemos el agente en cache, retornarlo
    if (this.agentCache) {
      return this.agentCache;
    }

    const agentName = 'dni_extractor';

    // Intentar obtener el agente existente
    try {
      const response = await fetch(`${this.baseUrl}/api/v1/extraction/extraction-agents/by-name/${agentName}`, {
        method: 'GET',
        headers: {
          'accept': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        }
      });

      if (response.ok) {
        this.agentCache = await response.json();
        console.log(`✅ Agente encontrado: ${this.agentCache.id}`);
        return this.agentCache;
      }
    } catch (error) {
      // El agente no existe, lo crearemos
    }

    // Crear el agente
    console.log(`📝 Creando agente: ${agentName}`);
    const createResponse = await fetch(`${this.baseUrl}/api/v1/extraction/extraction-agents`, {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: agentName,
        data_schema: dataSchema,
        config: {
          extraction_target: config.extraction_target || 'PER_DOC',
          extraction_mode: config.extraction_mode || 'MULTIMODAL'
        }
      })
    });

    if (!createResponse.ok) {
      const error = await createResponse.text();
      throw new Error(`Error al crear agente: ${error}`);
    }

    this.agentCache = await createResponse.json();
    console.log(`✅ Agente creado: ${this.agentCache.id}`);
    return this.agentCache;
  }

  /**
   * Sube un archivo (imagen, PDF, etc.) a LlamaCloud
   * @param {string} filePath - Ruta al archivo local
   * @returns {Promise<object>} - Datos del archivo subido incluyendo file_id
   */
  async uploadFile(filePath) {
    if (!fs.existsSync(filePath)) {
      throw new Error(`El archivo no existe: ${filePath}`);
    }

    const form = new FormData();
    form.append('upload_file', fs.createReadStream(filePath));

    // Usar fetch con los headers correctos de FormData
    return new Promise((resolve, reject) => {
      const headers = {
        'Authorization': `Bearer ${this.apiKey}`,
        ...form.getHeaders()
      };

      // Hacer la petición usando el método submit de FormData
      form.submit({
        protocol: 'https:',
        host: new URL(this.baseUrl).host,
        path: '/api/v1/files',
        method: 'POST',
        headers: headers
      }, (err, response) => {
        if (err) {
          return reject(new Error(`Error al subir archivo: ${err.message}`));
        }

        let data = '';
        response.on('data', chunk => data += chunk);
        response.on('end', () => {
          if (response.statusCode >= 200 && response.statusCode < 300) {
            try {
              resolve(JSON.parse(data));
            } catch (e) {
              reject(new Error(`Error al parsear respuesta: ${data}`));
            }
          } else {
            reject(new Error(`Error al subir archivo (${response.statusCode}): ${data}`));
          }
        });
        response.on('error', (err) => {
          reject(new Error(`Error en la respuesta: ${err.message}`));
        });
      });
    });
  }


  /**
   * Obtiene el estado de un trabajo de extracción
   * @param {string} jobId - ID del trabajo
   * @returns {Promise<object>} - Estado del trabajo
   */
  async getJobStatus(jobId) {
    const response = await fetch(`${this.baseUrl}/api/v1/extraction/jobs/${jobId}`, {
      method: 'GET',
      headers: {
        'accept': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      }
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Error al obtener estado del trabajo: ${error}`);
    }

    return await response.json();
  }

  /**
   * Obtiene los resultados de un trabajo de extracción completado
   * @param {string} jobId - ID del trabajo
   * @returns {Promise<object>} - Resultados de la extracción
   */
  async getJobResult(jobId) {
    const response = await fetch(`${this.baseUrl}/api/v1/extraction/jobs/${jobId}/result`, {
      method: 'GET',
      headers: {
        'accept': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      }
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Error al obtener resultados: ${error}`);
    }

    return await response.json();
  }

  /**
   * Espera a que un trabajo se complete y devuelve los resultados
   * @param {string} jobId - ID del trabajo
   * @param {number} maxAttempts - Número máximo de intentos
   * @param {number} delayMs - Tiempo de espera entre intentos en milisegundos
   * @returns {Promise<object>} - Resultados de la extracción
   */
  async waitForJobCompletion(jobId, maxAttempts = 60, delayMs = 2000) {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const status = await this.getJobStatus(jobId);
      
      console.log(`[Intento ${attempt + 1}/${maxAttempts}] Estado: ${status.status}`);

      if (status.status === 'SUCCESS') {
        return await this.getJobResult(jobId);
      }

      if (status.status === 'FAILED' || status.status === 'ERROR') {
        throw new Error(`El trabajo falló con estado: ${status.status}`);
      }

      // Esperar antes del siguiente intento
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }

    throw new Error('Tiempo de espera agotado esperando la finalización del trabajo');
  }

  /**
   * Método de extracción directa sin agentes (usando configuración del playground)
   * @param {string} filePath - Ruta al archivo
   * @param {object} dataSchema - Esquema de datos
   * @param {object} config - Configuración de extracción
   * @returns {Promise<object>} - Datos extraídos
   */
  async extractDirect(filePath, dataSchema, config) {
    const startTime = Date.now();
    console.log('🚀 Iniciando extracción de DNI peruano...');

    // 1. Obtener o crear el agente
    const agentStart = Date.now();
    const agent = await this.getOrCreateAgent(dataSchema, config);
    console.log(`   ⏱️  Agente: ${((Date.now() - agentStart) / 1000).toFixed(2)}s`);

    // 2. Subir el archivo
    const uploadStart = Date.now();
    console.log(`📤 Subiendo archivo: ${filePath}`);
    const file = await this.uploadFile(filePath);
    console.log(`✅ Archivo subido con ID: ${file.id}`);
    console.log(`   ⏱️  Upload: ${((Date.now() - uploadStart) / 1000).toFixed(2)}s`);

    // 3. Crear job de extracción
    console.log('⚙️  Ejecutando extracción MULTIMODAL...');
    const response = await fetch(`${this.baseUrl}/api/v1/extraction/jobs`, {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        extraction_agent_id: agent.id,
        file_id: file.id
      })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Error en extracción: ${error}`);
    }

    const job = await response.json();
    console.log(`✅ Trabajo iniciado con ID: ${job.id}`);

    // 4. Esperar resultados
    const extractionStart = Date.now();
    console.log('⏳ Esperando resultados...');
    const results = await this.waitForJobCompletion(job.id);
    console.log(`   ⏱️  Extracción: ${((Date.now() - extractionStart) / 1000).toFixed(2)}s`);
    
    const totalTime = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`✅ Extracción completada en ${totalTime}s`);

    return results;
  }

}

// Exportar la clase
export { LlamaCloudExtractor };
