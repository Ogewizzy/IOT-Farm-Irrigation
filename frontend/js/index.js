async function loadWeather() {
  try {
    const res = await fetch("http://localhost:5000/api/weather");
    const data = await res.json();
    document.getElementById("weather-status").innerText =
      `${data.name}: ${data.main.temp}°C, ${data.weather[0].main}`;
  } catch (err) {
    document.getElementById("weather-status").innerText = "Error loading weather";
  }
}
loadWeather();

