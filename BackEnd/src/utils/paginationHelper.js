const MAX_LIMIT = 100;

/**
 * Helper để xử lý phân trang cho Sequelize
 * @param {number} page 
 * @param {number} limit 
 * @returns {object} { offset, limit }
 */
const getPagination = (page, limit) => {
  const parsedPage = parseInt(page, 10);
  const parsedLimit = parseInt(limit, 10);
  const p = !Number.isNaN(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const rawLimit = !Number.isNaN(parsedLimit) && parsedLimit > 0 ? parsedLimit : 10;
  const l = Math.min(MAX_LIMIT, rawLimit);
  const offset = (p - 1) * l;
  return { offset, limit: l };
};

/**
 * Helper để format dữ liệu phân trang trả về
 * @param {object} data Kết quả từ findAndCountAll của Sequelize
 * @param {number} page 
 * @param {number} limit 
 * @returns {object}
 */
const getPagingData = (data, page, limit) => {
  const { count: totalItems, rows: items } = data;
  const currentPage = page ? parseInt(page) : 1;
  const totalPages = Math.ceil(totalItems / limit);

  return { totalItems, items, rows: items, totalPages, currentPage };
};

module.exports = {
  getPagination,
  getPagingData,
};
