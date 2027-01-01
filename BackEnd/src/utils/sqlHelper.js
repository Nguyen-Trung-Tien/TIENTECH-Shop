/**
 * Escapes SQL LIKE wildcards (%, _, \) so user input cannot trigger wildcard full-table scans.
 */
const escapeLikePattern = (input) =>
  String(input ?? "").replace(/[\\%_]/g, "\\$&");

module.exports = {
  escapeLikePattern,
};
