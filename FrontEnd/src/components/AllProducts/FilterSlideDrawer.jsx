import React from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { Drawer, Button } from "../ui";
import FilterSections from "./filter/FilterSections";

const FilterSlideDrawer = ({
  isOpen,
  onClose,
  activeCount,
  filters,
  categories,
  brands,
  attributes,
  onUpdateFilters,
  onClearFilters,
  onToggleMultiValue,
  isValueSelected,
}) => {
  const { t } = useTranslation("catalog");

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      side="right"
      size="sm"
      title={t("products.filterTitle")}
      subtitle={
        activeCount > 0
          ? t("products.activeCriteria", { count: activeCount })
          : undefined
      }
      footer={
        <div className="flex items-center gap-2.5 w-full">
          {activeCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={onClearFilters}
              className="flex-1"
            >
              <RotateCcw className="size-3.5 mr-1.5" aria-hidden="true" />
              {t("products.resetFilters")}
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            onClick={onClose}
            className="flex-1"
          >
            {t("products.applyFilters")}
          </Button>
        </div>
      }
    >
      <FilterSections
        filters={filters}
        categories={categories}
        brands={brands}
        attributes={attributes}
        onUpdateFilters={onUpdateFilters}
        onToggleMultiValue={onToggleMultiValue}
        isValueSelected={isValueSelected}
      />
    </Drawer>
  );
};

export default FilterSlideDrawer;
