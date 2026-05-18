const ApiError = require("../utils/ApiError");
const idValidator = require("../validators/idValidator");
const { buildSequelizeQuery } = require("../utils/queryUtils");
const validate = require("../utils/validate");

/**
 * Base CRUD para modelos Sequelize.
 */
class BaseCrudService {
  /**
   * @param {Object} params
   * @param {Object} params.model - Modelo Sequelize (p.ej. games, users)
   * @param {string} params.entityName - Nombre entidad para mensajes (p.ej. "Game")
   * @param {Object} [params.queryValidator] - Joi schema para req.query (opcional)
   * @param {Object} [params.schemaFull] - Joi schema para body completo
   * @param {Object} [params.schemaPartial] - Joi schema para body parcial
   * @param {string} [params.idField="id"] - Campo PK (por defecto "id")
   */
  constructor({ model, entityName, queryValidator, schemaFull, schemaPartial, idField = "id" }) {
    this.model = model;
    this.entityName = entityName;
    this.queryValidator = queryValidator;
    this.schemaFull = schemaFull;
    this.schemaPartial = schemaPartial;
    this.idField = idField;
  }

  // ----- Hooks (sobrescribibles) -----
  buildListOptions(validatedQuery) { return buildSequelizeQuery(validatedQuery, this.model); }
  async beforeCreate(_value) {}
  async beforeUpdate(_id, _value, _isPartial) {}
  async beforeDelete(_id) {}

  // ----- CRUD -----

  /**
   * Crud base para obtener una lista.
   * @param {Object} queryParams
   * @param {Object} attributes
   * @param {Object} include
   * @returns 
   */
  async list(queryParams = {}, attributes = null, include = null) {
    const q = this.queryValidator
      ? validate(this.queryValidator, queryParams, { message: `Invalid ${this.entityName} query`, details: true })
      : queryParams;

    const options = this.buildListOptions(q);
    if(attributes) {
        options.attributes = attributes;
    }
    if(include) {
        options.include = include;
    }

    const result = await this.model.findAndCountAll(options);
    return result;
  }

  /**
   * Crud base para obtener mediante un id.
   * @param {Number} id
   * @param {Object} attributes
   * @returns {Object}
   */
  async getById(id, attributes = null) {
    idValidator(id);
    const result = await this.model.findByPk(id, { attributes });
    if (!result) throw new ApiError(`${this.entityName} not found`, 404);

    return result;
  }

  /**
   * Crud base para obtener mediante una query.
   * @param {Object} queryParams
   * @param {Object} attributes
   * @returns {Object}
   */
  async getOneBy(queryParams = {}, attributes = null) {
    const q = this.queryValidator
      ? validate(this.queryValidator, queryParams, { message: `Invalid ${this.entityName} query`, details: true })
      : queryParams;
    
    const options = this.buildListOptions(q);
    if(attributes) {
        options.attributes = attributes;
    }

    const result = await this.model.findOne(options);
    if (!result) throw new ApiError(`${this.entityName} not found`, 404);

    return result;
  }

  /**
   * Crud base para crear item.
   * @param {Object} data 
   * @returns {Object}
   */
  async create(data) {
    const value = this.schemaFull
      ? validate(this.schemaFull, data, { message: `Invalid ${this.entityName} data`, details: true })
      : data;
    
    await this.beforeCreate(value);
    const result = await this.model.create(value);
    
    return this.getById(result.id);
  }

  /**
   * Crud base para actualizar item.
   * @param {Number} id
   * @param {Object} data
   * @param {Boolean} isPartial
   * @returns {Number}
   */
  async update(id, data, isPartial = false) {
    idValidator(id);

    const schema = isPartial ? this.schemaPartial : this.schemaFull;
    const value = schema
      ? validate(schema, data, { message: `Invalid ${this.entityName} data`, details: true })
      : data;

    await this.beforeUpdate(id, value, isPartial);

    const [rows] = await this.model.update(value, { where: { [this.idField]: id } });
    if (rows === 0) throw new ApiError(`${this.entityName} not found or without changes`, 404);
    return rows;
  }

  /**
   * Crud base para eliminar item.
   * @param {Number} id
   * @returns {Number}
   */
  async delete(id) {
    idValidator(id);
    await this.beforeDelete(id);

    const rows = await this.model.destroy({ where: { [this.idField]: id } });
    if (rows === 0) throw new ApiError(`${this.entityName} not found`, 404);

    return rows;
  }
}

module.exports = BaseCrudService;