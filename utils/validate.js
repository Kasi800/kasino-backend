/**
 * @file validate.js
 * @description Utilidad para validar (Joi) en services de forma consistente.
 */
const ApiError = require("./ApiError");

/**
 * Valida un payload con un esquema Joi y devuelve el valor saneado.
 *
 * @param {Object} schema - Esquema Joi.
 * @param {any} payload - Objeto a validar (body, query, etc.).
 * @param {Object} [opts]
 * @param {string} [opts.message="Invalid data"] - Mensaje del ApiError.
 * @param {number} [opts.status=400] - Código HTTP del ApiError.
 * @param {boolean} [opts.details=true] - Si true, añade error.details a ApiError.details.
 * @param {Object} [opts.joiOptions] - Opciones para Joi.validate().
 * @returns {any} value - Payload validado y normalizado por Joi.
 * @throws {ApiError} Si el esquema no es válido o la validación falla.
 */
function validate(schema, payload, opts = {}) {
  const {
    message = "Invalid data",
    status = 400,
    details = true,
    joiOptions = {},
  } = opts;

  if (!schema || typeof schema.validate !== "function") {
    throw new ApiError("Validator schema is not valid", 500);
  }

  // Defaults alineados con los services actuales
  const finalJoiOptions = {
    abortEarly: false,
    stripUnknown: true,
    ...joiOptions,
  };

  const { error, value } = schema.validate(payload, finalJoiOptions);

  if (error) {
    throw new ApiError(message, status, details ? error.details : null);
  }

  return value;
}

module.exports = validate;