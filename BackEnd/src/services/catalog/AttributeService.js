const db = require("../../models");
const { Op } = require("sequelize");

/**
 * Lấy hoặc tạo mới giá trị thuộc tính (Hỗ trợ logic Select or Input)
 */
const getOrCreateAttributeValue = async (attributeCodeOrName, value, transaction) => {
  if (!value) return null;

  const trimmedKey = String(attributeCodeOrName).trim();
  const trimmedVal = String(value).trim();
  if (!trimmedKey || !trimmedVal) return null;

  // Tim thuoc tinh theo code HOAC name
  let attribute = await db.Attribute.findOne({ 
    where: { 
      [Op.or]: [
        { code: trimmedKey.toLowerCase() },
        { name: trimmedKey }
      ]
    },
    transaction 
  });
  
  // Neu chua co trong DB thi tu dong tao moi Attribute
  if (!attribute) {
    const newCode = trimmedKey
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "_");

    const [createdAttr] = await db.Attribute.findOrCreate({
      where: { code: newCode },
      defaults: { name: trimmedKey, code: newCode },
      transaction,
    });
    attribute = createdAttr;
  }

  const [attrValue] = await db.AttributeValue.findOrCreate({
    where: { 
      attributeId: attribute.id, 
      value: trimmedVal 
    },
    transaction
  });

  return attrValue;
};

/**
 * Gán danh sách thuộc tính cho Sản phẩm
 */
const assignAttributesToProduct = async (productId, attributes, transaction) => {
  if (!attributes || typeof attributes !== 'object') return;

  for (const [code, value] of Object.entries(attributes)) {
    const attrValue = await getOrCreateAttributeValue(code, value, transaction);
    if (attrValue) {
      await db.ProductAttributeValue.findOrCreate({
        where: { 
          productId, 
          attributeValueId: attrValue.id 
        },
        transaction
      });
    }
  }
};

/**
 * Gán danh sách thuộc tính cho Biến thể (Variant)
 */
const assignAttributesToVariant = async (variantId, attributes, transaction) => {
  if (!attributes || typeof attributes !== 'object') return;

  for (const [code, value] of Object.entries(attributes)) {
    const attrValue = await getOrCreateAttributeValue(code, value, transaction);
    if (attrValue) {
      await db.VariantAttributeValue.findOrCreate({
        where: { 
          variantId, 
          attributeValueId: attrValue.id 
        },
        transaction
      });
    }
  }
};

/**
 * Lấy tất cả Attributes và Values để hiển thị ở Dropdown Admin
 */
const getAllAttributesForAdmin = async () => {
  try {
    const data = await db.Attribute.findAll({
      include: [
        {
          model: db.AttributeValue,
          as: "values",
          attributes: ["id", "value"],
        },
      ],
      attributes: ["id", "name", "code"],
    });
    return { errCode: 0, data };
  } catch (error) {
    return { errCode: 1, errMessage: error.message };
  }
};

const getAttributeByCode = async (code) => {
  try {
    const attribute = await db.Attribute.findOne({
      where: { code },
      include: [{ model: db.AttributeValue, as: "values" }],
    });
    if (!attribute) {
      return { errCode: 1, statusCode: 404, errMessage: "ATTRIBUTE_NOT_FOUND" };
    }
    return { errCode: 0, data: attribute };
  } catch (error) {
    return { errCode: -1, statusCode: 500, errMessage: error.message };
  }
};

const normalizeCode = (raw) =>
  String(raw || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

const createAttribute = async ({ name, code, values = [] }) => {
  const t = await db.sequelize.transaction();
  try {
    const trimmedName = String(name || "").trim();
    const resolvedCode = normalizeCode(code || trimmedName);
    if (!trimmedName || !resolvedCode) {
      await t.rollback();
      return { errCode: 1, statusCode: 400, errMessage: "VALIDATION_ERROR" };
    }

    const exists = await db.Attribute.findOne({
      where: { [Op.or]: [{ code: resolvedCode }, { name: trimmedName }] },
      transaction: t,
    });
    if (exists) {
      await t.rollback();
      return { errCode: 1, statusCode: 409, errMessage: "ATTRIBUTE_ALREADY_EXISTS" };
    }

    const attr = await db.Attribute.create(
      { name: trimmedName, code: resolvedCode },
      { transaction: t },
    );

    if (Array.isArray(values) && values.length > 0) {
      const uniqueValues = [...new Set(values.map((v) => String(v || "").trim()).filter(Boolean))];
      for (const value of uniqueValues) {
        await db.AttributeValue.create({ attributeId: attr.id, value }, { transaction: t });
      }
    }

    await t.commit();
    const created = await db.Attribute.findByPk(attr.id, {
      include: [{ model: db.AttributeValue, as: "values", attributes: ["id", "value"] }],
    });
    return { errCode: 0, statusCode: 201, data: created };
  } catch (error) {
    await t.rollback();
    return { errCode: -1, statusCode: 500, errMessage: error.message };
  }
};

const updateAttribute = async (id, { name, code }) => {
  try {
    const attr = await db.Attribute.findByPk(id);
    if (!attr) {
      return { errCode: 1, statusCode: 404, errMessage: "ATTRIBUTE_NOT_FOUND" };
    }
    const nextName = name !== undefined ? String(name).trim() : attr.name;
    const nextCode = code !== undefined ? normalizeCode(code) : attr.code;
    const duplicate = await db.Attribute.findOne({
      where: {
        id: { [Op.ne]: attr.id },
        [Op.or]: [{ name: nextName }, { code: nextCode }],
      },
    });
    if (duplicate) {
      return { errCode: 1, statusCode: 409, errMessage: "ATTRIBUTE_ALREADY_EXISTS" };
    }
    await attr.update({ name: nextName, code: nextCode });
    const updated = await db.Attribute.findByPk(attr.id, {
      include: [{ model: db.AttributeValue, as: "values", attributes: ["id", "value"] }],
    });
    return { errCode: 0, data: updated };
  } catch (error) {
    return { errCode: -1, statusCode: 500, errMessage: error.message };
  }
};

const deleteAttribute = async (id) => {
  const t = await db.sequelize.transaction();
  try {
    const attr = await db.Attribute.findByPk(id, {
      include: [{ model: db.AttributeValue, as: "values", attributes: ["id"] }],
      transaction: t,
    });
    if (!attr) {
      await t.rollback();
      return { errCode: 1, statusCode: 404, errMessage: "ATTRIBUTE_NOT_FOUND" };
    }

    const valueIds = (attr.values || []).map((v) => v.id);
    if (valueIds.length > 0) {
      const [prodCount, varCount] = await Promise.all([
        db.ProductAttributeValue.count({ where: { attributeValueId: { [Op.in]: valueIds } }, transaction: t }),
        db.VariantAttributeValue.count({ where: { attributeValueId: { [Op.in]: valueIds } }, transaction: t }),
      ]);
      if (prodCount > 0 || varCount > 0) {
        await t.rollback();
        return { errCode: 1, statusCode: 409, errMessage: "ATTRIBUTE_IN_USE" };
      }
      await db.AttributeValue.destroy({ where: { attributeId: attr.id }, transaction: t });
    }

    await attr.destroy({ transaction: t });
    await t.commit();
    return { errCode: 0, data: { id: attr.id } };
  } catch (error) {
    await t.rollback();
    return { errCode: -1, statusCode: 500, errMessage: error.message };
  }
};

const addAttributeValue = async (attributeId, value) => {
  try {
    const attr = await db.Attribute.findByPk(attributeId);
    if (!attr) {
      return { errCode: 1, statusCode: 404, errMessage: "ATTRIBUTE_NOT_FOUND" };
    }
    const trimmed = String(value || "").trim();
    if (!trimmed) {
      return { errCode: 1, statusCode: 400, errMessage: "VALIDATION_ERROR" };
    }
    const [attrValue, created] = await db.AttributeValue.findOrCreate({
      where: { attributeId: attr.id, value: trimmed },
    });
    if (!created) {
      return { errCode: 1, statusCode: 409, errMessage: "ATTRIBUTE_VALUE_EXISTS" };
    }
    return { errCode: 0, statusCode: 201, data: attrValue };
  } catch (error) {
    return { errCode: -1, statusCode: 500, errMessage: error.message };
  }
};

const deleteAttributeValue = async (valueId) => {
  try {
    const attrValue = await db.AttributeValue.findByPk(valueId);
    if (!attrValue) {
      return { errCode: 1, statusCode: 404, errMessage: "ATTRIBUTE_VALUE_NOT_FOUND" };
    }
    const [prodCount, varCount] = await Promise.all([
      db.ProductAttributeValue.count({ where: { attributeValueId: attrValue.id } }),
      db.VariantAttributeValue.count({ where: { attributeValueId: attrValue.id } }),
    ]);
    if (prodCount > 0 || varCount > 0) {
      return { errCode: 1, statusCode: 409, errMessage: "ATTRIBUTE_VALUE_IN_USE" };
    }
    await attrValue.destroy();
    return { errCode: 0, data: { id: attrValue.id } };
  } catch (error) {
    return { errCode: -1, statusCode: 500, errMessage: error.message };
  }
};

module.exports = {
  getOrCreateAttributeValue,
  assignAttributesToProduct,
  assignAttributesToVariant,
  getAllAttributesForAdmin,
  getAttributeByCode,
  createAttribute,
  updateAttribute,
  deleteAttribute,
  addAttributeValue,
  deleteAttributeValue,
};
