"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Article extends Model {
    static associate(models) {
      Article.belongsTo(models.User, { foreignKey: "authorId", as: "author" });
    }
  }

  Article.init(
    {
      title: { type: DataTypes.STRING(255), allowNull: false },
      slug: { type: DataTypes.STRING(255), allowNull: false, unique: true },
      summary: { type: DataTypes.TEXT, allowNull: true },
      content: { type: DataTypes.TEXT("long"), allowNull: false },
      thumbnail: { type: DataTypes.STRING(500), allowNull: true },
      category: { type: DataTypes.STRING(100), allowNull: false, defaultValue: "news" },
      tags: { type: DataTypes.JSON, allowNull: true },
      authorId: { type: DataTypes.INTEGER, allowNull: true },
      status: {
        type: DataTypes.ENUM("draft", "published"),
        allowNull: false,
        defaultValue: "draft",
      },
      publishedAt: { type: DataTypes.DATE, allowNull: true },
      viewCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      metaTitle: { type: DataTypes.STRING(255), allowNull: true },
      metaDescription: { type: DataTypes.STRING(500), allowNull: true },
    },
    {
      sequelize,
      modelName: "Article",
      tableName: "Articles",
      timestamps: true,
      paranoid: true,
    },
  );

  return Article;
};
