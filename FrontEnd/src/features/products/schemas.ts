import { z } from "zod";
import i18n from "../../i18n";

export const createProductSchema = (t: (k: string) => string = (k) => i18n.t(`admin:${k}`)) =>
  z.object({
    name: z.string().trim().min(1, t("products.validation.nameRequired")),
    price: z.coerce.number().positive(t("products.validation.priceMin")),
    stock: z.coerce
      .number()
      .min(0, t("products.validation.stockMin"))
      .optional(),
    categoryId: z.string().trim().optional(),
    brandId: z.string().trim().optional(),
    description: z.string().optional(),
  });

export const productSchema = createProductSchema();
