#!/usr/bin/env node
/**
 * TIENTECH-Shop Schema Drift Gate
 * Statically verifies that columns added in Sequelize migrations (addColumn / addColumnIfNotExists)
 * are declared on their corresponding Sequelize Models, preventing silent data loss.
 */
const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const migrationsDir = path.join(rootDir, "BackEnd", "src", "migrations");
const db = require(path.join(rootDir, "BackEnd", "src", "models"));

const IGNORED_VIRTUAL_OR_REMOVED = new Set([
  "activeFlag",
  "active_flag",
  "deletedAt",
  "createdAt",
  "updatedAt",
]);

// Build map: lowercased tableName -> Set of attribute names
const modelTables = new Map();
for (const [modelName, model] of Object.entries(db)) {
  if (!model || typeof model.getTableName !== "function" || !model.rawAttributes) continue;
  const rawTable = model.getTableName();
  const tableName = typeof rawTable === "string" ? rawTable : rawTable?.tableName;
  if (!tableName) continue;
  const attrs = new Set(Object.keys(model.rawAttributes));
  for (const attrDef of Object.values(model.rawAttributes)) {
    if (attrDef?.field) attrs.add(attrDef.field);
  }
  modelTables.set(tableName.toLowerCase(), { modelName, attrs, model });
}

const migrationFiles = fs
  .readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".js"))
  .sort();

const addedCols = new Map(); // tableLower -> Set(colName)
const removedCols = new Map(); // tableLower -> Set(colName)

const addColRegex = /(?:addColumn|addColumnIfNotExists)\s*\(\s*queryInterface\s*,\s*["'`]([^"'`]+)["'`]\s*,\s*["'`]([^"'`]+)["'`]/g;
const directAddColRegex = /queryInterface\.addColumn\s*\(\s*["'`]([^"'`]+)["'`]\s*,\s*["'`]([^"'`]+)["'`]/g;
const removeColRegex = /queryInterface\.removeColumn\s*\(\s*["'`]([^"'`]+)["'`]\s*,\s*["'`]([^"'`]+)["'`]/g;

for (const file of migrationFiles) {
  const fullPath = path.join(migrationsDir, file);
  const content = fs.readFileSync(fullPath, "utf8");
  // Only inspect the `up` block so `down()` rollbacks don't cancel out `up()`
  const upBlock = content.split(/async\s+down\s*\(|down\s*:\s*async\s*\(/)[0] || content;

  for (const regex of [addColRegex, directAddColRegex]) {
    let match;
    while ((match = regex.exec(upBlock)) !== null) {
      const table = match[1].toLowerCase();
      const col = match[2];
      if (!addedCols.has(table)) addedCols.set(table, new Set());
      addedCols.get(table).add(col);
    }
  }

  let remMatch;
  while ((remMatch = removeColRegex.exec(upBlock)) !== null) {
    const table = remMatch[1].toLowerCase();
    const col = remMatch[2];
    if (!removedCols.has(table)) removedCols.set(table, new Set());
    removedCols.get(table).add(col);
  }
}

const errors = [];

for (const [tableLower, cols] of addedCols.entries()) {
  const entry = modelTables.get(tableLower);
  if (!entry) continue;
  const removed = removedCols.get(tableLower) || new Set();
  for (const col of cols) {
    if (IGNORED_VIRTUAL_OR_REMOVED.has(col) || removed.has(col)) continue;
    if (!entry.attrs.has(col)) {
      errors.push(
        `Model "${entry.modelName}" (table "${tableLower}") is missing migration column "${col}".`,
      );
    }
  }
}

// Explicit critical association & column checks
if (!db.Order?.associations?.invoice) {
  errors.push('Model "Order" is missing required association "invoice" (Order.hasOne(OrderInvoice)).');
}

if (errors.length > 0) {
  console.error("[SCHEMA DRIFT GATE FAILED]");
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `[SCHEMA DRIFT GATE PASSED] Verified ${modelTables.size} Sequelize models across ${migrationFiles.length} migrations.`,
);
process.exit(0);
