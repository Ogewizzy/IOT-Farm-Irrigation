async function loadAnalytics() {
  const res = await fetch("http://localhost:5000/api/readings?limit=20");
  const data = await res.json();

  const ctx = document.getElementById("moistureChart").getContext("2d");
  new Chart(ctx, {
    type: "line",
    data: {
      labels: data.map(d => new Date(d.timestamp).toLocaleTimeString()),
      datasets: [{
        label: "Soil Moisture (%)",
        data: data.map(d => d.moisture),
        borderColor: "green",
        fill: false,
        tension: 0.2
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: { beginAtZero: true, max: 100 }
      }
    }
  });
}
loadAnalytics();

