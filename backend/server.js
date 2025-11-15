require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const axios = require("axios");

const app = express();
app.use(express.json());
app.use(cors());

// MongoDB connection
const mongoUri = process.env.MONGO_URI || "mongodb://localhost:27017/smartFarmDB";
mongoose
  .connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("MongoDB connection error:", err));

// Sensor data schema
const sensorSchema = new mongoose.Schema({
  farmId: { type: String, default: "farm-001" },
  moisture: Number,
  temperature: Number,
  humidity: Number,
  irrigationStatus: String,
  weather: Object,
  timestamp: { type: Date, default: Date.now },
});
const SensorData = mongoose.model("SensorData", sensorSchema);

// Health check
app.get("/api/health", (req, res) => res.json({ status: "ok", time: new Date() }));

// Weather route (proxy to OpenWeatherMap)
app.get("/api/weather", async (req, res) => {
  try {
    const city = process.env.CITY || "Port Harcourt";
    const apiKey = process.env.WEATHER_API_KEY;
    if (!apiKey) return res.status(500).json({ error: "Missing WEATHER_API_KEY in env" });

    const response = await axios.get(
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`
    );
    res.json(response.data);
  } catch (error) {
    console.error("Weather fetch error:", error.message || error);
    res.status(500).json({ message: "Error fetching weather", error: error.toString() });
  }
});

// Simulated sensor route — returns new reading and saves to DB
app.get("/api/sensors", async (req, res) => {
  try {
    const city = process.env.CITY || "Port Harcourt";
    const apiKey = process.env.WEATHER_API_KEY;

    // fetch weather (if apiKey missing, simulate basic weather)
    let weatherData = null;
    if (apiKey) {
      const w = await axios.get(
        `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`
      );
      weatherData = w.data;
    } else {
      weatherData = {
        main: { temp: 28, humidity: 65 },
        weather: [{ main: "Clear", description: "clear sky" }],
      };
    }

    // simulate soil moisture (0-100)
    const moisture = Math.floor(Math.random() * 100);
    const temperature = weatherData.main.temp;
    const humidity = weatherData.main.humidity;
    const weather = weatherData.weather[0];

    // simple irrigation logic:
    const irrigationStatus =
      moisture < 40 && (!weather || !/rain/i.test(weather.main)) ? "ON" : "OFF";

    const payload = {
      moisture,
      temperature,
      humidity,
      irrigationStatus,
      weather,
      farmId: "farm-001",
    };

    const doc = new SensorData(payload);
    await doc.save();

    res.json(doc);
  } catch (err) {
    console.error("Sensor route error:", err);
    res.status(500).json({ message: "Error creating sensor data", error: err.toString() });
  }
});

// Get recent readings
app.get("/api/readings", async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit || "20"), 200);
    const readings = await SensorData.find().sort({ timestamp: -1 }).limit(limit);
    res.json(readings);
  } catch (err) {
    res.status(500).json({ message: "Error fetching readings", error: err.toString() });
  }
});

/* 🧠 STEP 4: AUTOMATIC EVALUATION LOGIC */
async function evaluateFarmConditions() {
  try {
    const latest = await SensorData.findOne().sort({ timestamp: -1 });
    if (!latest) return;

    const { moisture, temperature, humidity, weather } = latest;
    const isRaining = weather && /rain/i.test(weather.main);

    // Decision logic
    let irrigationStatus = "OFF";
    let reason = "";

    if (moisture < 40 && !isRaining && temperature > 25) {
      irrigationStatus = "ON";
      reason = "Low moisture, no rain, high temperature";
    } else if (moisture > 70 || isRaining) {
      irrigationStatus = "OFF";
      reason = isRaining ? "Rain detected" : "Soil already moist";
    } else {
      reason = "Optimal conditions";
    }

    // Save auto-evaluation log
    const log = new SensorData({
      farmId: latest.farmId,
      moisture,
      temperature,
      humidity,
      irrigationStatus,
      weather,
    });
    await log.save();

    console.log(`🌾 Auto-evaluated: ${irrigationStatus} (${reason})`);
  } catch (err) {
    console.error("Auto evaluation error:", err);
  }
}

// Run evaluation every 5 minutes
setInterval(evaluateFarmConditions, 5 * 60 * 1000);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🌱 Server running on port ${PORT}`));

