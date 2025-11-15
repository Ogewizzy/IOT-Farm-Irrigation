async function loadDashboard() {
  try {
    const sensorRes = await fetch("http://localhost:5000/api/sensors");
    const sensor = await sensorRes.json();

    document.getElementById("weather").innerText =
      `${sensor.weather.description}, ${sensor.temperature}°C`;
    document.getElementById("moisture").innerText = `Soil Moisture: ${sensor.moisture}%`;
    document.getElementById("temperature").innerText = `Temperature: ${sensor.temperature}°C`;
    document.getElementById("humidity").innerText = `Humidity: ${sensor.humidity}%`;

    const irrigationElem = document.getElementById("irrigation");
    irrigationElem.innerText = `Irrigation: ${sensor.irrigationStatus}`;
    irrigationElem.style.color = sensor.irrigationStatus === "ON" ? "green" : "red";

    // Load logs
    const logRes = await fetch("http://localhost:5000/api/readings?limit=10");
    const logs = await logRes.json();
    const tbody = document.querySelector("#log-table tbody");
    tbody.innerHTML = "";
    logs.forEach((l) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${new Date(l.timestamp).toLocaleTimeString()}</td>
        <td>${l.moisture}</td>
        <td>${l.temperature}</td>
        <td>${l.humidity}</td>
        <td style="color:${l.irrigationStatus === "ON" ? "green" : "red"}">
          ${l.irrigationStatus}
        </td>`;
      tbody.appendChild(tr);
    });
  } catch (err) {
    console.error("Error:", err);
  }
}
loadDashboard();
setInterval(loadDashboard, 60000);

