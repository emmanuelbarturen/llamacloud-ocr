/**
 * Esquema para extracción de DNI Peruano
 * Basado en la configuración del playground de LlamaExtract
 */
const dniPeruSchema = {
  dataSchema: {
    additionalProperties: false,
    properties: {
      cui: {
        anyOf: [
          { type: "string" },
          { type: "null" }
        ],
        description: "Unique Identification Code (CUI) of the Peruvian DNI."
      },
      prenombres: {
        anyOf: [
          { type: "string" },
          { type: "null" }
        ],
        description: "Prenombres del individuo."
      },
      apellidos: {
        anyOf: [
          { type: "string" },
          { type: "null" }
        ],
        description: "Apellidos del individuo. Solo completar este campo si y solo si esta presente el label, etiqueta o campo llamado \"apellidos\" en el documento, caso contrario retornar \"null\". Jamas completes este campo uniendo el \"primer apellido\" con el \"segundo apellido\"."
      },
      perimer_apellido: {
        anyOf: [
          { type: "string" },
          { type: "null" }
        ],
        description: "Primer Apellido del individuo. Solo completar este campo si y solo si esta presente el label, etiqueta o campo llamado \"primer apellido\" en el documento, caso contrario retornar \"null\". Jamas completes este campo dividiendo el valor del campo \"apellidos\"."
      },
      segundo_apellido: {
        anyOf: [
          { type: "string" },
          { type: "null" }
        ],
        description: "Segundo Apellido del individuo. Solo completar este campo si y solo si esta presente el label, etiqueta o campo llamado \"segundo apellido\" en el documento, caso contrario retornar \"null\". Jamas completes este campo dividiendo el valor del campo \"apellidos\"."
      },
      sexo: {
        anyOf: [
          { type: "string" },
          { type: "null" }
        ],
        description: "Gender of the individual."
      },
      estado_civil: {
        anyOf: [
          { type: "string" },
          { type: "null" }
        ],
        description: "Estado civil del individuo, considerar lo siguiente:\n- si es CASADO or C retornar \"CASADO\"\n- si es SOLTERO or S retornar \"SOLTERO\"\n- si es VIUDO or V retornar \"VIUDO\"\n- si es DIVORCIADO or D \"DIVORCIADO\"\n- si tienes algun otro caso no especificado retonar el valor hallado en mayusculas"
      },
      fecha_nacimiento: {
        anyOf: [
          { type: "string" },
          { type: "null" }
        ],
        description: "Date of birth in YYYY-MM-DD format."
      },
      nacionalidad: {
        anyOf: [
          { type: "string" },
          { type: "null" }
        ],
        description: "Nationality, represented by the country's ISO 3166-1 alpha-3 code (e.g., 'PER' for Peru)."
      },
      fecha_emision: {
        anyOf: [
          { type: "string" },
          { type: "null" }
        ],
        description: "Date of issue of the DNI in YYYY-MM-DD format."
      },
      fecha_caducidad: {
        anyOf: [
          { type: "string" },
          { type: "null" }
        ],
        description: "Expiration date of the DNI in YYYY-MM-DD format."
      },
      mrz: {
        anyOf: [
          { type: "string" },
          { type: "null" }
        ],
        description: "Machine Readable Zone (MRZ) data. This field should be null if MRZ is not present on the document."
      },
      nro_tarjeta: {
        anyOf: [
          { type: "string" },
          { type: "null" }
        ],
        description: "Card Number (nro tarjeta) data. This field should be null if Card Number is not present on the document."
      }
    },
    required: [
      "cui",
      "prenombres",
      "apellidos",
      "perimer_apellido",
      "segundo_apellido",
      "sexo",
      "estado_civil",
      "fecha_nacimiento",
      "nacionalidad",
      "fecha_emision",
      "fecha_caducidad",
      "mrz",
      "nro_tarjeta"
    ],
    type: "object"
  },
  config: {
    priority: null,
    extraction_target: "PER_DOC",
    extraction_mode: "MULTIMODAL",
    parse_model: "gemini-2.0-flash",
    extract_model: "openai-gpt-4-1",
    multimodal_fast_mode: false,
    system_prompt: null,
    use_reasoning: false,
    cite_sources: false,
    confidence_scores: false,
    chunk_mode: "PAGE",
    high_resolution_mode: false,
    invalidate_cache: false,
    num_pages_context: null,
    page_range: null
  }
};

export default dniPeruSchema;
