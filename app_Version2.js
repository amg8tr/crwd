// Initialize the map
const map = L.map('map').setView([40.7128, -74.0060], 13); // Default to New York

// Add tile layer (OpenStreetMap)
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19
}).addTo(map);

// Add scale control
L.control.scale({imperial: true, metric: true}).addTo(map);

// Add legend
const legend = L.control({position: 'bottomright'});
legend.onAdd = function(map) {
    const div = L.DomUtil.create('div', 'legend');
    div.innerHTML = `
        <h4 class="font-semibold mb-2">Occupancy Level</h4>
        <div class="flex items-center mb-1"><i style="background: #10B981"></i> Low (0-30%)</div>
        <div class="flex items-center mb-1"><i style="background: #F59E0B"></i> Medium (31-70%)</div>
        <div class="flex items-center"><i style="background: #EF4444"></i> High (71-100%)</div>
        <div class="mt-2 text-xs text-gray-500">Data from Besttime API</div>
    `;
    return div;
};
legend.addTo(map);

// Current location marker
let currentLocationMarker = null;
let currentVenueData = null;
let markers = [];

// Search functionality
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');

searchBtn.addEventListener('click', searchVenue);
searchInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') searchVenue();
});

function searchVenue() {
    const query = searchInput.value.trim();
    if (!query) {
        showAlert('Please enter a venue or address to search');
        return;
    }
    
    showLoading(true);
    
    // In a real app, you would call the Besttime API here
    // For demo, we'll simulate API response
    setTimeout(() => {
        // Mock response structure similar to Besttime API
        const mockResponse = {
            analysis: {
                venue_info: {
                    venue_name: query,
                    venue_address: "Mock address for " + query,
                    venue_types: ["restaurant", "cafe"]
                },
                day_raw: [
                    // Monday
                    {
                        day_int: 0,
                        day_rank_max: 7,
                        busy_hours: [11, 12, 13, 18, 19, 20],
                        quiet_hours: [8, 9, 14, 15, 21, 22]
                    },
                    // Tuesday
                    {
                        day_int: 1,
                        day_rank_max: 7,
                        busy_hours: [11, 12, 13, 18, 19, 20],
                        quiet_hours: [8, 9, 14, 15, 21, 22]
                    },
                    // Wednesday
                    {
                        day_int: 2,
                        day_rank_max: 7,
                        busy_hours: [11, 12, 13, 18, 19, 20],
                        quiet_hours: [8, 9, 14, 15, 21, 22]
                    },
                    // Thursday
                    {
                        day_int: 3,
                        day_rank_max: 7,
                        busy_hours: [11, 12, 13, 18, 19, 20],
                        quiet_hours: [8, 9, 14, 15, 21, 22]
                    },
                    // Friday
                    {
                        day_int: 4,
                        day_rank_max: 7,
                        busy_hours: [11, 12, 13, 17, 18, 19, 20, 21],
                        quiet_hours: [8, 9, 14, 15, 22, 23]
                    },
                    // Saturday
                    {
                        day_int: 5,
                        day_rank_max: 7,
                        busy_hours: [10, 11, 12, 13, 17, 18, 19, 20, 21],
                        quiet_hours: [8, 9, 14, 15, 16, 22, 23]
                    },
                    // Sunday
                    {
                        day_int: 6,
                        day_rank_max: 7,
                        busy_hours: [10, 11, 12, 13, 17, 18, 19],
                        quiet_hours: [8, 9, 14, 15, 16, 20, 21, 22]
                    }
                ],
                hour_analysis: Array.from({length: 24}, (_, i) => ({
                    hour: i,
                    intensity_nr: Math.floor(Math.random() * 100),
                    intensity_txt: ["Not busy", "A little busy", "Pretty busy", "Very busy"][Math.floor(Math.random() * 4)]
                })),
                best_visit_time: {
                    hour: 9,
                    intensity_nr: 15,
                    intensity_txt: "Not busy"
                },
                worst_visit_time: {
                    hour: 19,
                    intensity_nr: 85,
                    intensity_txt: "Very busy"
                }
            }
        };
        
        // Process the response
        processVenueData(mockResponse);
        
        showLoading(false);
    }, 1000);
}

// Process venue data from Besttime API
function processVenueData(data) {
    currentVenueData = data;
    
    // Clear previous markers
    clearMarkers();
    
    // Get a random nearby location for demo
    const lat = 40.7128 + (Math.random() * 0.02 - 0.01);
    const lng = -74.0060 + (Math.random() * 0.02 - 0.01);
    
    // Add marker for the venue
    const venueMarker = L.marker([lat, lng]).addTo(map)
        .bindPopup(`<b>${data.analysis.venue_info.venue_name}</b><br>${data.analysis.venue_info.venue_address}`);
    
    markers.push(venueMarker);
    
    // Center map on the venue
    map.setView([lat, lng], 15);
    
    // Update UI with venue info
    updateVenueInfo(data);
    
    // Update occupancy display
    updateOccupancyDisplay(data);
    
    // Update best/worst times
    updateBestWorstTimes(data);
    
    // Update day analysis
    updateDayAnalysis(data);
}

// Update venue info display
function updateVenueInfo(data) {
    const venueInfo = data.analysis.venue_info;
    document.getElementById('currentLocation').textContent = venueInfo.venue_name;
}

// Update occupancy display
function updateOccupancyDisplay(data = null) {
    const occupancyStatus = document.getElementById('occupancyStatus');
    
    if (!data) {
        // Get random occupancy based on time of day for demo
        const hour = parseInt(timeSlider.value);
        const intensity = Math.floor(Math.random() * 100);
        const intensityText = intensity < 30 ? "Not busy" : 
                             intensity < 60 ? "A little busy" : 
                             intensity < 80 ? "Pretty busy" : "Very busy";
        
        const occupancyLevel = getOccupancyLevel(intensity);
        const markerColor = getOccupancyColor(intensity);
        
        occupancyStatus.innerHTML = `
            <span class="inline-block w-3 h-3 rounded-full mr-2" style="background: ${markerColor}"></span>
            <span class="font-medium">${intensity}% (${intensityText})</span>
        `;
        
        return;
    }
    
    // Use actual data from Besttime API
    const hour = parseInt(timeSlider.value);
    const hourData = data.analysis.hour_analysis.find(h => h.hour === hour) || 
                    { intensity_nr: 50, intensity_txt: "Medium" };
    
    const occupancyLevel = getOccupancyLevel(hourData.intensity_nr);
    const markerColor = getOccupancyColor(hourData.intensity_nr);
    
    occupancyStatus.innerHTML = `
        <span class="inline-block w-3 h-3 rounded-full mr-2" style="background: ${markerColor}"></span>
        <span class="font-medium">${hourData.intensity_nr}% (${hourData.intensity_txt})</span>
    `;
}

// Update best/worst times display
function updateBestWorstTimes(data) {
    const bestWorstTimes = document.getElementById('bestWorstTimes');
    
    if (!data) {
        bestWorstTimes.innerHTML = `
            <div class="text-gray-600 text-sm">
                Search a venue to see best times
            </div>
        `;
        return;
    }
    
    const bestTime = data.analysis.best_visit_time;
    const worstTime = data.analysis.worst_visit_time;
    
    bestWorstTimes.innerHTML = `
        <div class="grid grid-cols-2 gap-2">
            <div class="bg-green-100 p-2 rounded-lg">
                <div class="text-xs text-green-800">Best Time</div>
                <div class="font-bold">${formatHour(bestTime.hour)}</div>
                <div class="text-xs text-green-600">${bestTime.intensity_txt}</div>
            </div>
            <div class="bg-red-100 p-2 rounded-lg">
                <div class="text-xs text-red-800">Worst Time</div>
                <div class="font-bold">${formatHour(worstTime.hour)}</div>
                <div class="text-xs text-red-600">${worstTime.intensity_txt}</div>
            </div>
        </div>
    `;
}

// Update day analysis display
function updateDayAnalysis(data) {
    if (!data) return;
    
    const days = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
    days.forEach(day => {
        const dayData = data.analysis.day_raw[days.indexOf(day)];
        const busyLevel = dayData.busy_hours.length > 6 ? "High" : 
                         dayData.busy_hours.length > 3 ? "Medium" : "Low";
        
        document.getElementById(`${day}Busy`).textContent = busyLevel;
        document.getElementById(`${day}Busy`).className = `text-sm font-medium ${
            busyLevel === "High" ? "text-red-600" : 
            busyLevel === "Medium" ? "text-yellow-600" : "text-green-600"
        }`;
    });
}

// Format hour to 12-hour format
function formatHour(hour) {
    return hour === 0 ? '12 AM' : 
           hour < 12 ? `${hour} AM` : 
           hour === 12 ? '12 PM' : `${hour - 12} PM`;
}

// Location button
const locationBtn = document.getElementById('locationBtn');
locationBtn.addEventListener('click', getCurrentLocation);

function getCurrentLocation() {
    if (navigator.geolocation) {
        showLoading(true);
        navigator.geolocation.getCurrentPosition(
            position => {
                const { latitude, longitude } = position.coords;
                
                // Remove previous marker if exists
                if (currentLocationMarker) {
                    map.removeLayer(currentLocationMarker);
                }
                
                // Add new marker
                currentLocationMarker = L.marker([latitude, longitude], {
                    icon: L.divIcon({
                        className: 'pulse',
                        html: '<i class="fas fa-circle text-blue-500 text-2xl"></i>',
                        iconSize: [24, 24]
                    })
                }).addTo(map)
                .bindPopup("<b>Your Location</b>");
                
                // Center map on current location
                map.setView([latitude, longitude], 15);
                
                // Update location info
                updateVenueInfo({
                    analysis: {
                        venue_info: {
                            venue_name: "Your Location",
                            venue_address: "Current position"
                        }
                    }
                });
                
                showLoading(false);
                
                // Simulate getting occupancy data
                updateOccupancyDisplay();
            },
            error => {
                console.error("Error getting location:", error);
                showAlert("Could not get your location. Please ensure location services are enabled.");
                showLoading(false);
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    } else {
        showAlert("Geolocation is not supported by your browser.");
    }
}

// Time slider
const timeSlider = document.getElementById('timeSlider');
const timeValue = document.getElementById('timeValue');

timeSlider.addEventListener('input', function() {
    const hour = parseInt(this.value);
    timeValue.textContent = formatHour(hour);
    
    // Update the occupancy display
    updateOccupancyDisplay(currentVenueData);
    
    // If we have venue data, update the chart highlight
    if (currentVenueData) {
        updateChartHighlight(hour);
    }
});

// Update chart highlight for current hour
function updateChartHighlight(hour) {
    if (!currentVenueData || !canvas.chart) return;
    
    // Get all the active points (there's only one dataset in our case)
    const activePoints = canvas.chart.getDatasetMeta(0).data;
    
    // Reset all points first
    activePoints.forEach(point => {
        point.custom = point.custom || {};
        point.custom.backgroundColor = '#3B82F6';
        point.custom.radius = 4;
    });
    
    // Highlight the current hour
    if (activePoints[hour]) {
        activePoints[hour].custom = activePoints[hour].custom || {};
        activePoints[hour].custom.backgroundColor = '#EF4444';
        activePoints[hour].custom.radius = 6;
    }
    
    canvas.chart.update();
}

// Map click handler
map.on('click', function(e) {
    // Clear previous markers except current location
    clearMarkers();
    
    // Add marker at clicked location
    const marker = L.marker([e.latlng.lat, e.latlng.lng]).addTo(map);
    markers.push(marker);
    
    // Update location info
    updateVenueInfo({
        analysis: {
            venue_info: {
                venue_name: "Selected Location",
                venue_address: `Lat: ${e.latlng.lat.toFixed(4)}, Lng: ${e.latlng.lng.toFixed(4)}`
            }
        }
    });
    
    // Simulate getting occupancy data
    updateOccupancyDisplay();
});

// Clear all markers except current location
function clearMarkers() {
    markers.forEach(marker => {
        map.removeLayer(marker);
    });
    markers = [];
}

// Get occupancy level text
function getOccupancyLevel(percentage) {
    if (percentage < 30) return "Low";
    if (percentage < 70) return "Medium";
    return "High";
}

// Get occupancy color
function getOccupancyColor(percentage) {
    if (percentage < 30) return "#10B981"; // Green
    if (percentage < 70) return "#F59E0B"; // Yellow
    return "#EF4444"; // Red
}

// Show venue details modal
function showVenueDetails(venue) {
    const modal = document.getElementById('infoModal');
    document.getElementById('venueName').textContent = venue.name;
    document.getElementById('venueAddress').textContent = venue.address;
    
    const occupancyLevel = getOccupancyLevel(venue.occupancy);
    document.getElementById('venueOccupancy').textContent = `${venue.occupancy}% (${occupancyLevel})`;
    
    // Set best and worst times (mock data)
    document.getElementById('bestTime').textContent = "9:00 AM";
    document.getElementById('bestTimeOccupancy').textContent = "Low occupancy";
    document.getElementById('worstTime').textContent = "6:00 PM";
    document.getElementById('worstTimeOccupancy').textContent = "High occupancy";
    
    // Create a simple chart for demo
    createOccupancyChart(venue);
    
    modal.classList.remove('hidden');
}

// Create occupancy chart
function createOccupancyChart(venue) {
    const canvas = document.getElementById('chartCanvas');
    const ctx = canvas.getContext('2d');
    
    // Clear previous chart if exists
    if (canvas.chart) {
        canvas.chart.destroy();
    }
    
    // Generate mock hourly data similar to Besttime API
    const hours = Array.from({length: 24}, (_, i) => i);
    const data = hours.map(hour => {
        // Simulate different patterns based on time of day
        if (hour >= 11 && hour <= 13) {
            return 70 + Math.floor(Math.random() * 20); // Lunch rush
        } else if (hour >= 17 && hour <= 20) {
            return 80 + Math.floor(Math.random() * 15); // Dinner rush
        } else if (hour >= 9 && hour <= 17) {
            return 30 + Math.floor(Math.random() * 40); // Daytime
        } else {
            return Math.floor(Math.random() * 30); // Night
        }
    });
    
    // Create chart
    canvas.chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: hours.map(h => formatHour(h)),
            datasets: [{
                label: 'Occupancy %',
                data: data,
                borderColor: '#3B82F6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                borderWidth: 2,
                tension: 0.3,
                fill: true,
                pointBackgroundColor: hours.map((h, i) => 
                    h === parseInt(timeSlider.value) ? '#EF4444' : '#3B82F6'),
                pointRadius: hours.map((h, i) => 
                    h === parseInt(timeSlider.value) ? 6 : 4),
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        callback: function(value) {
                            return value + '%';
                        }
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.parsed.y + '%';
                        }
                    }
                }
            }
        }
    });
}

// Modal close button
document.getElementById('closeModalBtn').addEventListener('click', function() {
    document.getElementById('infoModal').classList.add('hidden');
});

// Save venue button
document.getElementById('saveVenueBtn').addEventListener('click', function() {
    const venueName = document.getElementById('venueName').textContent;
    showAlert(`${venueName} has been saved to your venues!`, 'success');
    document.getElementById('infoModal').classList.add('hidden');
    
    // Add to saved venues
    addSavedLocation({
        name: venueName,
        address: document.getElementById('venueAddress').textContent,
        occupancy: document.getElementById('venueOccupancy').textContent
    });
});

// Directions button
document.getElementById('directionsBtn').addEventListener('click', function() {
    const venueName = document.getElementById('venueName').textContent;
    showAlert(`In a real app, this would open directions to ${venueName} in Google Maps or Apple Maps.`);
});

// Add current location to saved venues
document.getElementById('addLocationBtn').addEventListener('click', function() {
    if (!currentLocationMarker) {
        showAlert("Please get your current location first.");
        return;
    }
    
    const lat = currentLocationMarker.getLatLng().lat;
    const lng = currentLocationMarker.getLatLng().lng;
    
    addSavedLocation({
        name: "My Saved Location",
        address: `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`,
        occupancy: "Unknown"
    });
});

// Add a location to saved venues
function addSavedLocation(location) {
    const savedLocations = document.getElementById('savedLocations');
    
    // Remove the "no locations" message if it's the first one
    if (savedLocations.querySelector('.text-center')) {
        savedLocations.innerHTML = '';
    }
    // Create location card
    const card = document.createElement('div');
    card.className = "bg-gray-100 p-3 rounded flex flex-col sm:flex-row justify-between items-center";
    card.innerHTML = `
        <div>
            <div class="font-semibold">${location.name}</div>
            <div class="text-xs text-gray-500">${location.address}</div>
            <div class="text-xs text-gray-500">${location.occupancy}</div>
        </div>
        <button class="removeLocationBtn text-red-400 hover:text-red-600 ml-0 sm:ml-4 mt-2 sm:mt-0">
            <i class="fas fa-trash"></i>
        </button>
    `;
    // Remove location event
    card.querySelector('.removeLocationBtn').addEventListener('click', function() {
        card.remove();
        if (!savedLocations.children.length) {
            savedLocations.innerHTML = `
                <div class="text-center text-gray-500 py-4">
                    <i class="fas fa-bookmark text-2xl mb-2 opacity-30"></i>
                    <p>No saved venues yet</p>
                </div>
            `;
        }
    });
    savedLocations.appendChild(card);
}

// Show/hide loading overlay
function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (show) {
        overlay.classList.remove('hidden');
    } else {
        overlay.classList.add('hidden');
    }
}

// Show alert message
function showAlert(msg, type = 'error') {
    // Remove existing alert if present
    const oldAlert = document.getElementById('customAlert');
    if (oldAlert) oldAlert.remove();
    const alert = document.createElement('div');
    alert.id = 'customAlert';
    alert.className = `fixed top-4 left-1/2 transform -translate-x-1/2 bg-${type === 'success' ? 'green' : 'red'}-100 border border-${type === 'success' ? 'green' : 'red'}-400 text-${type === 'success' ? 'green' : 'red'}-700 px-4 py-2 rounded z-50 shadow-lg`;
    alert.innerHTML = `
        <div class="flex items-center">
            <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'} mr-2"></i>
            <span>${msg}</span>
        </div>
    `;
    document.body.appendChild(alert);
    setTimeout(() => {
        alert.remove();
    }, 3000);
}