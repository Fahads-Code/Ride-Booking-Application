const express = require("express");
const { validationResult } = require("express-validator");
const mapService = require("../services/maps.service");

module.exports.getCoordinates = async (req, res, next) => {
  // 1. Validation check with MUST 'return'
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { address } = req.query;
  try {
    const coordinates = await mapService.getAddressCoordinate(address);
    return res.status(200).json(coordinates);
  } catch (err) {
    // Console par actual error print karein taake debugging aasan ho
    console.error("Map Service Error:", err.message || err);

    return res.status(404).json({
      message: "Coordinates not found",
      error: err.message
    });
  }
};

module.exports.getDistanceTime = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { origin, destination } = req.query;
    const distanceTime = await mapService.getDistanceTime({ origin, destination });

   return res.status(200).json(distanceTime);
  }
  catch (err) {
    console.error((err));
    return res.json({ error: "Internal Server Error" });
  }
}

module.exports.getAutoCompleteSuggestions = async (req,res,next)=>{
  try{
     const errors = validationResult(req);
     if(!errors.isEmpty()){
      return res.json({errors: errors.array()})
     };

     const {input} = req.query;
     const suggestions = await mapService.getAutoCompleteSuggestions(input);
     res.status(200).json(suggestions);
  }
  catch(err){
      console.error(err);
      res.status(500).json({message: "Internal Server Error"});
  }
}

module.exports.getAddressFromCoordinates = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { lat, lng } = req.query;
  try {
    const address = await mapService.getAddressFromCoordinates(
      parseFloat(lat),
      parseFloat(lng)
    );
    return res.status(200).json({ address });
  } catch (err) {
    console.error("Reverse Geocode Error:", err.message || err);
    return res.status(404).json({
      message: "Address not found",
      error: err.message
    });
  }
};

