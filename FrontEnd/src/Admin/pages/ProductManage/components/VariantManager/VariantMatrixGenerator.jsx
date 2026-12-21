import { useTranslation } from "react-i18next";
import { Plus as FiPlus, Trash2 as FiTrash2, Layers as FiLayers, Zap as FiZap, Info as FiInfo, RotateCcw as FiRotateCcw } from "lucide-react";
import React, { useState } from "react";
import { showInfoToast, showWarningToast, showSuccessToast } from "../../../../../utils/toastHelper";

const getPresets = (t) => [
  {
    title: t("products.presetColorTitle"),
    code: "color",
    name: t("products.presetColorName"),
    values: t("products.presetColors", { returnObjects: true }),
  },
  {
    title: t("products.presetRomTitle"),
    code: "rom",
    name: t("products.presetRomName"),
    values: ["128GB", "256GB", "512GB", "1TB"],
  },
  {
    title: t("products.presetRamTitle"),
    code: "ram",
    name: t("products.presetRamName"),
    values: ["8GB", "16GB", "32GB"],
  },
];

const VariantMatrixGenerator = ({
  localOptions,
  setLocalOptions,
  setFormData,
  formData,
  attributes = [],
}) => {
  const { t } = useTranslation("admin");
  const [showAllSaved, setShowAllSaved] = useState({});

  const updateParentOptions = (newOptions) => {
    setLocalOptions(newOptions);
    setFormData((prev) => ({ ...prev, options: newOptions }));
  };

  const addOption = () =>
    updateParentOptions([...localOptions, { name: "", code: "", values: [""] }]);

  const removeOption = (index) =>
    updateParentOptions(localOptions.filter((_, i) => i !== index));

  const updateOptionInfo = (index, name, code) => {
    const newOptions = [...localOptions];
    newOptions[index].name = name;
    newOptions[index].code = code || name.toLowerCase();
    updateParentOptions(newOptions);
  };

  const addOptionValue = (optIndex, valueToAdd = "") => {
    const newOptions = [...localOptions];
    if (valueToAdd) {
      if (!newOptions[optIndex].values.includes(valueToAdd)) {
        if (newOptions[optIndex].values.length === 1 && !newOptions[optIndex].values[0]) {
          newOptions[optIndex].values[0] = valueToAdd;
        } else {
          newOptions[optIndex].values.push(valueToAdd);
        }
      }
    } else {
      newOptions[optIndex].values.push("");
    }
    updateParentOptions(newOptions);
  };

  const updateOptionValue = (optIndex, valIndex, value) => {
    const newOptions = [...localOptions];
    newOptions[optIndex].values[valIndex] = value;
    updateParentOptions(newOptions);
  };

  const removeOptionValue = (optIndex, valIndex) => {
    const newOptions = [...localOptions];
    newOptions[optIndex].values = newOptions[optIndex].values.filter(
      (_, i) => i !== valIndex
    );
    updateParentOptions(newOptions);
  };

  // Helper: Find saved values for an attribute code or name from DB
  const getSavedValuesForAttr = (codeOrName) => {
    if (!codeOrName) return [];
    const normalized = String(codeOrName).toLowerCase().trim();
    const matchedAttr = attributes.find(
      (a) => (a.code || "").toLowerCase() === normalized || (a.name || "").toLowerCase() === normalized
    );
    if (!matchedAttr || !Array.isArray(matchedAttr.values)) return [];
    return matchedAttr.values
      .map((v) => (typeof v === "object" ? v.value : v))
      .filter(Boolean);
  };

  // Quick apply preset template
  const applyPreset = (preset) => {
    const existingIndex = localOptions.findIndex(
      (o) => o.code === preset.code || o.name === preset.name
    );

    if (existingIndex >= 0) {
      const newOptions = [...localOptions];
      newOptions[existingIndex] = {
        name: preset.name,
        code: preset.code,
        values: [...preset.values],
      };
      updateParentOptions(newOptions);
    } else {
      updateParentOptions([
        ...localOptions,
        { name: preset.name, code: preset.code, values: [...preset.values] },
      ]);
    }
    showInfoToast(t("productsUi.presetAddedInfo", { name: preset.name }));
  };

  // Generate Matrix Combinations
  const generateVariants = () => {
    const validOptions = localOptions.filter(
      (opt) => (opt.name || opt.code) && opt.values.some((v) => v.trim())
    );
    if (validOptions.length === 0) {
      showWarningToast(t("productsUi.matrixWarnEmpty"));
      return;
    }

    const combinations = validOptions.reduce((acc, option) => {
      const values = option.values.filter((v) => v.trim());
      const optCode = option.code || option.name.toLowerCase();

      if (acc.length === 0) return values.map((v) => ({ [optCode]: v }));

      const newAcc = [];
      acc.forEach((combo) => {
        values.forEach((v) => {
          newAcc.push({ ...combo, [optCode]: v });
        });
      });
      return newAcc;
    }, []);

    const basePrice = formData.price || 0;
    const baseStock = formData.stock || 0;

    const newVariants = combinations.map((combo, idx) => ({
      sku: `${formData.sku || "SKU"}-${idx + 1}`,
      price: basePrice,
      stock: baseStock,
      attributes: combo,
      attributeValues: combo,
      isActive: true,
    }));

    setFormData((prev) => ({
      ...prev,
      variants: newVariants,
      hasVariants: true,
    }));
    showSuccessToast(
      t("productsUi.matrixGeneratedSuccess", { count: newVariants.length })
    );
  };

  return (
    <div className="p-6 bg-white dark:bg-dark-surface rounded-3xl border border-slate-200 dark:border-dark-border space-y-6 shadow-sm">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-dark-border pb-4">
        <div>
          <h4 className="text-sm font-black uppercase text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
            <FiLayers className="size-4 shrink-0" /> {t("productsUi.matrixTitle")}
          </h4>
          <p className="text-[11px] text-slate-400 dark:text-dark-text-secondary mt-0.5">
            {t("productsUi.matrixDesc")}
          </p>
        </div>
        <button
          type="button"
          onClick={generateVariants}
          className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-200 dark:shadow-none transition-all active:scale-95 cursor-pointer shrink-0"
        >
          <FiZap className="size-4 shrink-0" /> {t("productsUi.matrixGenerateBtn", { count: localOptions.reduce((acc, opt) => acc * (opt.values.filter(Boolean).length || 1), 1) })}
        </button>
      </div>

      {/* Preset Fast Buttons */}
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400">
          <FiZap className="size-4 text-amber-500 shrink-0" aria-hidden="true" />
          <span>{t("productsUi.matrixPresetLabel")}</span>
        </span>
        <div className="flex flex-wrap gap-2">
          {getPresets(t).map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => applyPreset(p)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-dark-bg hover:bg-indigo-50 dark:hover:bg-indigo-900/30 text-slate-700 dark:text-dark-text-secondary hover:text-indigo-600 border border-slate-200 dark:border-dark-border text-xs font-bold transition-all cursor-pointer"
            >
              <FiPlus size={12} /> {p.title}
            </button>
          ))}
        </div>
      </div>

      {/* Global Datalist for Attribute Names */}
      <datalist id="datalist-attr-names">
        {attributes.map((a) => (
          <option key={a.id || a.code} value={a.name} />
        ))}
        <option value={t("productsUi.optColor")} />
        <option value={t("productsUi.optStorage")} />
        <option value="RAM" />
        <option value={t("productsUi.optSize")} />
        <option value={t("productsUi.optMaterial")} />
      </datalist>

      {/* Dynamic Options List */}
      <div className="space-y-4">
        {localOptions.map((opt, optIndex) => {
          const savedDbValues = getSavedValuesForAttr(opt.code || opt.name);
          const datalistId = `datalist-opt-values-${optIndex}`;

          const isExpanded = Boolean(showAllSaved[optIndex]);
          const visibleBadges = isExpanded ? savedDbValues : savedDbValues.slice(0, 8);
          const hiddenCount = savedDbValues.length - 8;

          return (
            <div
              key={optIndex}
              className="p-4 rounded-2xl bg-slate-50/70 dark:bg-dark-bg/50 border border-slate-200/80 dark:border-dark-border space-y-3"
            >
              <div className="flex items-start gap-3">
                {/* Option Name Input with Autocomplete Datalist */}
                <div className="space-y-1">
                  <input
                    list="datalist-attr-names"
                    className="input-modern h-10 font-bold text-xs max-w-[180px] bg-white dark:bg-dark-surface"
                    placeholder={t("productsUi.groupNamePlaceholder")}
                    value={opt.name}
                    onChange={(e) =>
                      updateOptionInfo(
                        optIndex,
                        e.target.value,
                        e.target.value.toLowerCase()
                      )
                    }
                  />
                </div>

                <span className="text-slate-400 text-xs font-bold pt-2.5">:</span>

                {/* Option Values Inputs with Autocomplete Datalist */}
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap gap-2 items-center">
                    {opt.values.map((val, valIndex) => (
                      <div key={valIndex} className="relative flex items-center">
                        <input
                          list={datalistId}
                          className="input-modern h-9 px-3 font-medium text-xs bg-white dark:bg-dark-surface w-36 pr-7"
                          placeholder={t("productsUi.valuePlaceholder")}
                          value={val}
                          onChange={(e) =>
                            updateOptionValue(optIndex, valIndex, e.target.value)
                          }
                        />
                        {opt.values.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeOptionValue(optIndex, valIndex)}
                            className="absolute right-1 text-slate-300 hover:text-rose-500 p-1"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => addOptionValue(optIndex)}
                      className="px-3 py-1.5 rounded-xl bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border text-indigo-600 font-bold text-xs hover:bg-indigo-50 transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <FiPlus className="size-3.5 shrink-0" /> {t("productsUi.addValueBtn")}
                    </button>
                  </div>

                  {/* Datalist for this option (HTML5 native scrollable dropdown for ALL values) */}
                  <datalist id={datalistId}>
                    {savedDbValues.map((v, i) => (
                      <option key={i} value={v} />
                    ))}
                  </datalist>

                  {/* Saved Suggestions Clickable Badges with Expand/Collapse */}
                  {savedDbValues.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 text-[9px] font-bold text-slate-400 uppercase mr-1">
                          <FiInfo className="size-4 text-amber-500 shrink-0" aria-hidden="true" />
                          <span>{t("productsUi.savedDbValuesLabel", { count: savedDbValues.length })}</span>
                        </span>
                        {visibleBadges.map((v, i) => {
                          const isAlreadyAdded = opt.values.includes(v);
                          return (
                            <button
                              key={i}
                              type="button"
                              disabled={isAlreadyAdded}
                              onClick={() => addOptionValue(optIndex, v)}
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
                                isAlreadyAdded
                                  ? "bg-slate-200 dark:bg-dark-border text-slate-400 opacity-60"
                                  : "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 border border-indigo-100 dark:border-indigo-900/30"
                              }`}
                            >
                              <span>+ {v}</span>
                            </button>
                          );
                        })}

                        {/* Expand / Collapse Button if > 8 items */}
                        {savedDbValues.length > 8 && (
                          <button
                            type="button"
                            onClick={() =>
                              setShowAllSaved((prev) => ({
                                ...prev,
                                [optIndex]: !isExpanded,
                              }))
                            }
                            className="px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-slate-200 dark:bg-dark-card border border-transparent dark:border-dark-border text-indigo-600 dark:text-indigo-400 hover:bg-slate-300 dark:hover:bg-dark-surface transition-all cursor-pointer"
                          >
                            {isExpanded
                              ? <span className="inline-flex items-center gap-1"><FiRotateCcw className="size-2.5" aria-hidden="true" /> {t("productsUi.collapseValues")}</span>
                              : t("productsUi.showMoreValues", { count: hiddenCount })}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Delete Option Group */}
                <button
                  type="button"
                  onClick={() => removeOption(optIndex)}
                  className="text-slate-400 hover:text-rose-500 p-2 cursor-pointer pt-2"
                  title={t("productsUi.deleteGroupTitle")}
                >
                  <FiTrash2 className="size-4" />
                </button>
              </div>
            </div>
          );
        })}

        <button
          type="button"
          onClick={addOption}
          className="flex items-center gap-2 text-xs font-black uppercase text-indigo-600 dark:text-indigo-400 hover:underline pt-1 cursor-pointer"
        >
          <FiPlus className="size-4 shrink-0" /> {t("productsUi.addNewGroupBtn")}
        </button>
      </div>
    </div>
  );
};

export default VariantMatrixGenerator;
