const express = require("express");
const router = express.Router();
const AddressController = require("../controllers/AddressController");
const { authenticateToken } = require("../middleware/authMiddleware");
const { checkResourceOwnership } = require("../middleware/ownershipMiddleware");
const { cartMutationLimiter } = require("../middleware/rateLimiter");

const { validate } = require("../middleware/zodMiddleware");
const { addressSchema, addressIdParamSchema } = require("../utils/zodSchemas");

router.get("/get-addresses", authenticateToken, AddressController.handleGetAddresses);
router.post("/create-address", authenticateToken, cartMutationLimiter, validate(addressSchema), AddressController.handleCreateAddress);
router.put(
  "/update-address/:addressId",
  authenticateToken,
  cartMutationLimiter,
  validate(addressSchema),
  checkResourceOwnership("UserAddress", "addressId", "userId", { allowAdminBypass: false }),
  AddressController.handleUpdateAddress,
);
router.delete(
  "/delete-address/:addressId",
  authenticateToken,
  cartMutationLimiter,
  validate(addressIdParamSchema),
  checkResourceOwnership("UserAddress", "addressId", "userId", { allowAdminBypass: false }),
  AddressController.handleDeleteAddress,
);
router.patch(
  "/set-default/:addressId",
  authenticateToken,
  cartMutationLimiter,
  validate(addressIdParamSchema),
  checkResourceOwnership("UserAddress", "addressId", "userId", { allowAdminBypass: false }),
  AddressController.handleSetDefaultAddress,
);

module.exports = router;
