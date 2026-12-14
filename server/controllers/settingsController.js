const Settings = require("../models/Settings");

const digitsOnlyPhone = (phone) => String(phone || "").replace(/\D/g, "");

const getSettings = async (req, res, next) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) settings = await Settings.create({});
    res.json(settings);
  } catch (error) {
    next(error);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const { shopName, ownerPhone, smsTemplate } = req.body;
    const phoneDigits = digitsOnlyPhone(ownerPhone);
    if (!phoneDigits || phoneDigits.length < 10 || phoneDigits.length > 15) {
      res.status(400);
      throw new Error("Enter a valid owner phone number");
    }
    if (shopName !== undefined && String(shopName).trim().length === 0) {
      res.status(400);
      throw new Error("Shop name is required");
    }

    let settings = await Settings.findOne();
    if (!settings) settings = new Settings();
    if (shopName !== undefined) settings.shopName = String(shopName).trim();
    settings.ownerPhone = phoneDigits;
    if (smsTemplate !== undefined) settings.smsTemplate = String(smsTemplate).trim();
    await settings.save();
    res.json(settings);
  } catch (error) {
    next(error);
  }
};

module.exports = { getSettings, updateSettings };
