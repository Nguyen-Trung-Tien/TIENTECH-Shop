"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable("Orders");
    const addIfMissing = async (col, def) => {
      if (!table[col]) {
        await queryInterface.addColumn("Orders", col, def);
      }
    };

    await addIfMissing("shippingProvider", { type: Sequelize.STRING(32), allowNull: true });
    await addIfMissing("shippingFee", {
      type: Sequelize.DECIMAL(12, 2),
      allowNull: true,
      defaultValue: 0,
    });
    await addIfMissing("trackingCode", { type: Sequelize.STRING(100), allowNull: true });
    await addIfMissing("estimatedDeliveryAt", { type: Sequelize.DATE, allowNull: true });
    await addIfMissing("shippingStatus", { type: Sequelize.STRING(64), allowNull: true });
    await addIfMissing("shippingMeta", { type: Sequelize.JSON, allowNull: true });
  },

  async down(queryInterface) {
    const cols = [
      "shippingProvider",
      "shippingFee",
      "trackingCode",
      "estimatedDeliveryAt",
      "shippingStatus",
      "shippingMeta",
    ];
    for (const col of cols) {
      await queryInterface.removeColumn("Orders", col).catch(() => {});
    }
  },
};
