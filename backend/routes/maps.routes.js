const express = require("express");
const router = express.Router();
const authMiddleWare = require("../middlewares/auth.middleware.js");
const mapController = require("../controllers/maps.controller.js");
const { query } = require("express-validator");
const getCoordinates = require("../controllers/maps.controller.js");

router.get(
  "/get-coordinates",
  query("address").isString().isLength({ min: 3 }),
  authMiddleWare.checkUserIsLoggedIn,
  mapController.getCoordinates,
);
router.get(
  "/get-distance-time",
  query("origin").isString().isLength({ min: 3 }),
  query("destination").isString().isLength({ min: 3 }),
  authMiddleWare.checkUserIsLoggedIn,
  mapController.getDistanceTime,
);
router.get(
  "/get-suggestions",
  query("input").isString().isLength({ min: 3 }),
  authMiddleWare.checkUserIsLoggedIn,
  mapController.getAutoCompleteSuggestions,
);
router.get(
  "/reverse-geocode",
  query("lat").isNumeric(),
  query("lng").isNumeric(),
  authMiddleWare.checkUserIsLoggedIn,
  mapController.getAddressFromCoordinates,
);

module.exports = router;

