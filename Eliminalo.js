// innacri.js - Sistema completo de alertas ciudadanas

const CRIME_TYPES = [
    { id: 'robo', name: 'Robo', color: '#f59e0b', icon: '💰' },
    { id: 'asalto', name: 'Asalto', color: '#ef4444', icon: '🔪' },
    { id: 'estafa', name: 'Estafa', color: '#8b5cf6', icon: '📱' },
    { id: 'vandalismo', name: 'Vandalismo', color: '#6366f1', icon: '🔨' },
    { id: 'secuestro', name: 'Secuestro', color: '#dc2626', icon: '🚨' },
    { id: 'extorsion', name: 'Extorsión', color: '#7c3aed', icon: '📞' }
];

const SEVERITY_LEVELS = [
    { id: 1, name: 'Bajo', color: '#10b981' },
    { id: 2, name: 'Moderado', color: '#f59e0b' },
    { id: 3, name: 'Alto', color: '#ef4444' },
    { id: 4, name: 'Crítico', color: '#dc2626' },
    { id: 5, name: 'Emergencia', color: '#991b1b' }
];

const ZONAS = [
    'Zona 1', 'Zona 2', 'Zona 3', 'Zona 4', 'Zona 5', 'Zona 6',
    'Zona 7', 'Zona 8', 'Zona 9', 'Zona 10', 'Zona 11', 'Zona 12',
    'Zona 13', 'Zona 14', 'Zona 15', 'Zona 16', 'Zona 17', 'Zona 18',
    'Zona 19', 'Zona 21', 'Zona 24', 'Zona 25'
];

let map;
let locationPickerMap;
let markers = [];
let alerts = [];
let filters = { types: [], severity: [] };
let selectedCrimeType = '';
let heatLayer;
let selectedLocation = { lat: 14.6349, lng: -90.5069 };
let notificationsEnabled = false;

// ============================================
// INICIALIZACIÓN DEL MAPA PRINCIPAL
// ============================================
function initMap() {
    map = L.map('map').setView([14.6349, -90.5069], 12);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    generateSampleAlerts();
    updateMap();
}

// ============================================
// LOCATION PICKER (Selector de Ubicación)
// ============================================
function initLocationPicker() {
    if (locationPickerMap) {
        locationPickerMap.remove();
    }

    locationPickerMap = L.map('locationPicker').setView([selectedLocation.lat, selectedLocation.lng], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
    }).addTo(locationPickerMap);

    locationPickerMap.on('moveend', function() {
        const center = locationPickerMap.getCenter();
        selectedLocation = { lat: center.lat, lng: center.lng };
        updateLocationInfo();
    });

    locationPickerMap.on('move', function() {
        const center = locationPickerMap.getCenter();
        selectedLocation = { lat: center.lat, lng: center.lng };
    });

    setTimeout(() => locationPickerMap.invalidateSize(), 100);
}

function updateLocationInfo() {
    document.getElementById('locationCoords').textContent = 
        'Lat: ' + selectedLocation.lat.toFixed(6) + ', Lng: ' + selectedLocation.lng.toFixed(6);
}

function getUserLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            function(position) {
                selectedLocation = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                };
                if (locationPickerMap) {
                    locationPickerMap.setView([selectedLocation.lat, selectedLocation.lng], 15);
                }
                updateLocationInfo();
                alert('📍 Ubicación actual obtenida correctamente');
            },
            function(error) {
                alert('No se pudo obtener tu ubicación. Usa el mapa para seleccionar manualmente.');
            }
        );
    } else {
        alert('Tu navegador no soporta geolocalización');
    }
}

// ============================================
// GENERACIÓN DE ALERTAS DE EJEMPLO
// ============================================
function generateSampleAlerts() {
    alerts = [];
    const now = Date.now();

    for (let i = 0; i < 30; i++) {
        const type = CRIME_TYPES[Math.floor(Math.random() * CRIME_TYPES.length)];
        const severity = Math.floor(Math.random() * 5) + 1;
        const hoursAgo = Math.random() * 24;
        const statusRand = Math.random();
        let status = 'approved';
        if (statusRand < 0.2) status = 'pending';
        else if (statusRand < 0.3) status = 'rejected';

        alerts.push({
            id: i,
            type: type.id,
            typeName: type.name,
            typeIcon: type.icon,
            typeColor: type.color,
            severity: severity,
            severityName: SEVERITY_LEVELS[severity - 1].name,
            severityColor: SEVERITY_LEVELS[severity - 1].color,
            zona: ZONAS[Math.floor(Math.random() * ZONAS.length)],
            description: 'Reporte de ' + type.name.toLowerCase() + ' en la zona. ' + 
                        (Math.random() > 0.5 ? 'Situación bajo control.' : 'Requiere atención inmediata.'),
            lat: 14.6349 + (Math.random() - 0.5) * 0.15,
            lng: -90.5069 + (Math.random() - 0.5) * 0.15,
            timestamp: now - (hoursAgo * 3600000),
            verified: Math.random() > 0.3,
            reports: Math.floor(Math.random() * 10) + 1,
            status: status,
            reportedBy: 'Usuario' + Math.floor(Math.random() * 1000)
        });
    }

    updateStats();
}

// ============================================
// ACTUALIZAR MAPA
// ============================================
function updateMap() {
    markers.forEach(marker => map.removeLayer(marker));
    markers = [];

    const filteredAlerts = alerts.filter(alert => {
        const typeMatch = filters.types.length === 0 || filters.types.includes(alert.type);
        const severityMatch = filters.severity.length === 0 || filters.severity.includes(alert.severity);
        const statusMatch = alert.status === 'approved';
        return typeMatch && severityMatch && statusMatch;
    });

    filteredAlerts.forEach(alert => {
        const hoursAgo = Math.floor((Date.now() - alert.timestamp) / 3600000);

        const icon = L.divIcon({
            html: '<div class="custom-marker" style="background: ' + alert.severityColor + ';">' +
                  alert.typeIcon +
                  '<div class="time-badge">' + hoursAgo + 'h</div>' +
                  '</div>',
            className: '',
            iconSize: [40, 40]
        });

        const marker = L.marker([alert.lat, alert.lng], { icon: icon }).addTo(map);
        
        marker.bindPopup(
            '<div style="min-width: 200px;">' +
            '<h3 style="margin-bottom: 0.5rem; font-size: 1.1rem;">' + alert.typeIcon + ' ' + alert.typeName + '</h3>' +
            '<p style="margin-bottom: 0.5rem; color: #6b7280;">' + alert.zona + '</p>' +
            '<div style="background: ' + alert.severityColor + '; color: white; display: inline-block; padding: 0.25rem 0.75rem; border-radius: 12px; font-size: 0.875rem; margin-bottom: 0.5rem;">' +
            alert.severityName +
            '</div>' +
            '<p style="margin-bottom: 0.5rem;">' + alert.description + '</p>' +
            '<div style="display: flex; gap: 1rem; font-size: 0.875rem; color: #6b7280;">' +
            '<span>📊 ' + alert.reports + ' reportes</span>' +
            '<span>⏰ Hace ' + hoursAgo + 'h</span>' +
            '</div>' +
            (alert.verified ? '<div style="color: #10b981; font-size: 0.875rem; margin-top: 0.5rem;">✓ Verificado</div>' : '') +
            '</div>'
        );

        markers.push(marker);
    });

    document.getElementById('alertCount').textContent = filteredAlerts.length + ' alertas activas';
    updateHeatmap(filteredAlerts);
}

// ============================================
// MAPA DE CALOR
// ============================================
function updateHeatmap(filteredAlerts) {
    if (heatLayer) {
        map.removeLayer(heatLayer);
    }

    const heatData = filteredAlerts.map(alert => [
        alert.lat,
        alert.lng,
        alert.severity / 5
    ]);

    heatLayer = L.heatLayer(heatData, {
        radius: 25,
        blur: 35,
        maxZoom: 17,
        max: 1.0,
        gradient: {
            0.0: '#10b981',
            0.4: '#f59e0b',
            0.6: '#ef4444',
            0.8: '#dc2626',
            1.0: '#991b1b'
        }
    }).addTo(map);
}

// ============================================
// ESTADÍSTICAS
// ============================================
function updateStats() {
    const now = Date.now();
    const approvedAlerts = alerts.filter(a => a.status === 'approved');
    const last24h = approvedAlerts.filter(a => now - a.timestamp < 86400000).length;
    const critical = approvedAlerts.filter(a => a.severity >= 4).length;
    const verified = approvedAlerts.filter(a => a.verified).length;

    document.getElementById('totalAlerts').textContent = approvedAlerts.length;
    document.getElementById('last24h').textContent = last24h;
    document.getElementById('critical').textContent = critical;
    document.getElementById('verified').textContent = verified;

    document.getElementById('footerTotal').textContent = approvedAlerts.length;
    document.getElementById('footer24h').textContent = last24h;
    document.getElementById('footerCritical').textContent = critical;
    document.getElementById('footerVerified').textContent = verified;

    const zoneStats = {};
    approvedAlerts.forEach(alert => {
        if (!zoneStats[alert.zona]) {
            zoneStats[alert.zona] = 0;
        }
        zoneStats[alert.zona]++;
    });

    const sortedZones = Object.entries(zoneStats).sort((a, b) => b[1] - a[1]).slice(0, 10);
    const maxCount = sortedZones.length > 0 ? sortedZones[0][1] : 1;

    const zoneListHTML = sortedZones.map((item, idx) => {
        const zona = item[0];
        const count = item[1];
        const percentage = (count / maxCount) * 100;

        return '<div class="zone-item">' +
               '<div class="zone-rank">' + (idx + 1) + '</div>' +
               '<div class="zone-info">' +
               '<div class="zone-name">' +
               '<span style="font-weight: 600;">' + zona + '</span>' +
               '<span style="color: #dc2626; font-weight: bold;">' + count + ' reportes</span>' +
               '</div>' +
               '<div class="progress-bar">' +
               '<div class="progress-fill" style="width: ' + percentage + '%;"></div>' +
               '</div>' +
               '</div>' +
               '</div>';
    }).join('');

    document.getElementById('zoneStatsList').innerHTML = zoneListHTML;
}

// ============================================
// ANIMACIÓN DE CONTADORES HERO
// ============================================
function animateCounters() {
    const reportCount = alerts.filter(a => a.status === 'approved').length;
    const userCount = reportCount * 23;
    const zoneCount = ZONAS.length;
    
    animateValue('heroReportCount', 0, reportCount, 2000);
    animateValue('heroUserCount', 0, userCount, 2500);
    animateValue('heroZoneCount', 0, zoneCount, 1500);
}

function animateValue(id, start, end, duration) {
    const obj = document.getElementById(id);
    if (!obj) return;
    
    const range = end - start;
    const increment = end > start ? 1 : -1;
    const stepTime = Math.abs(Math.floor(duration / range));
    let current = start;
    
    const timer = setInterval(() => {
        current += increment;
        obj.textContent = current.toLocaleString();
        if (current === end) {
            clearInterval(timer);
        }
    }, stepTime);
}

function scrollToMap() {
    document.querySelector('.app-container').scrollIntoView({ behavior: 'smooth' });
}

// ============================================
// CALCULADORA DE RUTA SEGURA
// ============================================
function initSafeRoute() {
    const zonasHTML = ZONAS.map(zona => 
        '<option value="' + zona + '">' + zona + '</option>'
    ).join('');
    
    document.getElementById('routeOrigin').innerHTML += zonasHTML;
    document.getElementById('routeDestination').innerHTML += zonasHTML;
}

document.getElementById('calculateRouteBtn').addEventListener('click', function() {
    const origin = document.getElementById('routeOrigin').value;
    const destination = document.getElementById('routeDestination').value;
    
    if (!origin || !destination) {
        alert('Por favor selecciona origen y destino');
        return;
    }
    
    if (origin === destination) {
        alert('Origen y destino deben ser diferentes');
        return;
    }
    
    const dangerZones = calculateDangerZones(origin, destination);
    const normalScore = 45 + Math.random() * 20;
    const safeScore = 75 + Math.random() * 20;
    const improvement = Math.round(((safeScore - normalScore) / normalScore) * 100);
    const extraTime = Math.floor(Math.random() * 5) + 2;
    
    document.getElementById('normalRouteScore').textContent = Math.round(normalScore) + '/100';
    document.getElementById('safeRouteScore').textContent = Math.round(safeScore) + '/100';
    document.getElementById('routeRecommendation').textContent = 
        'La ruta segura es ' + improvement + '% más segura. +' + extraTime + ' min de tiempo estimado.';
    
    const dangerHTML = dangerZones.map(zone => 
        '<div style="display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem; background: #fee2e2; border-radius: 4px; margin-bottom: 0.5rem;">' +
        '<span style="font-size: 1.5rem;">⚠️</span>' +
        '<div>' +
        '<div style="font-weight: 600; color: #991b1b;">' + zone.name + '</div>' +
        '<div style="font-size: 0.75rem; color: #dc2626;">' + zone.incidents + ' incidentes en las últimas 24h</div>' +
        '</div>' +
        '</div>'
    ).join('');
    
    document.getElementById('dangerZonesList').innerHTML = dangerHTML;
    document.getElementById('routeResults').style.display = 'block';
    document.getElementById('routeResults').scrollIntoView({ behavior: 'smooth' });
});

function calculateDangerZones(origin, destination) {
    const possibleZones = ZONAS.filter(z => z !== origin && z !== destination);
    const numDangerZones = Math.floor(Math.random() * 3) + 1;
    const dangerZones = [];
    
    for (let i = 0; i < numDangerZones; i++) {
        const zone = possibleZones[Math.floor(Math.random() * possibleZones.length)];
        dangerZones.push({
            name: zone,
            incidents: Math.floor(Math.random() * 15) + 3
        });
    }
    
    return dangerZones;
}

// ============================================
// NOTIFICACIONES PUSH
// ============================================
document.getElementById('notifToggle').addEventListener('click', function() {
    notificationsEnabled = !notificationsEnabled;
    this.classList.toggle('active');
    
    if (notificationsEnabled) {
        alert('✓ Notificaciones activadas. Recibirás alertas de tu zona.');
        setTimeout(showDemoNotification, 10000);
    } else {
        alert('Notificaciones desactivadas');
    }
});

function showDemoNotification() {
    if (!notificationsEnabled) return;
    
    const types = Object.values(CRIME_TYPES);
    const crime = types[Math.floor(Math.random() * types.length)];
    const zone = ZONAS[Math.floor(Math.random() * ZONAS.length)];
    
    const notif = document.createElement('div');
    notif.className = 'push-notification';
    notif.innerHTML = 
        '<div class="notif-header">' +
        '<div class="notif-title">' +
        '<span style="font-size: 1.5rem;">' + crime.icon + '</span>' +
        '<span>🚨 Alerta de Seguridad</span>' +
        '</div>' +
        '<button class="notif-close" onclick="this.parentElement.parentElement.remove()">×</button>' +
        '</div>' +
        '<div class="notif-body">' +
        '<strong>' + crime.name + '</strong> reportado en <strong>' + zone + '</strong>' +
        '<br>A 750 metros de tu ubicación' +
        '</div>' +
        '<div class="notif-meta">Hace 2 minutos • Verificado</div>' +
        '<button class="notif-action" onclick="this.parentElement.remove(); scrollToMap();">Ver en Mapa</button>';
    
    document.body.appendChild(notif);
    
    if ('vibrate' in navigator) {
        navigator.vibrate([200, 100, 200]);
    }
    
    playNotificationSound();
    
    setTimeout(() => notif.classList.add('show'), 100);
    
    setTimeout(() => {
        notif.classList.remove('show');
        setTimeout(() => notif.remove(), 500);
    }, 10000);
    
    if (notificationsEnabled) {
        const nextNotif = (Math.random() * 30 + 30) * 1000;
        setTimeout(showDemoNotification, nextNotif);
    }
}

function playNotificationSound() {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    } catch(e) {
        console.log('Audio no disponible');
    }
}

// ============================================
// TUTORIAL (PRIMERA VEZ)
// ============================================
window.addEventListener('load', function() {
    const hasVisited = localStorage.getItem('innacri_visited');
    
    if (!hasVisited) {
        document.getElementById('tutorialOverlay').style.display = 'flex';
    }
});

function nextTutorialStep(step) {
    document.querySelectorAll('.tutorial-step').forEach(s => s.style.display = 'none');
    document.getElementById('step' + step).style.display = 'block';
}

function completeTutorial() {
    localStorage.setItem('innacri_visited', 'true');
    document.getElementById('tutorialOverlay').style.display = 'none';
}

function skipTutorial() {
    if (confirm('¿Seguro que quieres saltar el tutorial?')) {
        completeTutorial();
    }
}

// ============================================
// INICIALIZACIÓN DE UI
// ============================================
function initUI() {
    // Crime types para el formulario
    const crimeTypesHTML = CRIME_TYPES.map(type => 
        '<div class="crime-type-btn" data-type="' + type.id + '">' +
        '<div class="icon">' + type.icon + '</div>' +
        '<div class="name">' + type.name + '</div>' +
        '</div>'
    ).join('');
    document.getElementById('crimeTypes').innerHTML = crimeTypesHTML;

    // Zonas para el selector
    const zonasHTML = ZONAS.map(zona => 
        '<option value="' + zona + '">' + zona + '</option>'
    ).join('');
    document.getElementById('zonaInput').innerHTML += zonasHTML;

    // Filtros por tipo
    const typeFiltersHTML = CRIME_TYPES.map(type => 
        '<div class="filter-option">' +
        '<input type="checkbox" id="filter-' + type.id + '" data-type="' + type.id + '">' +
        '<span>' + type.icon + '</span>' +
        '<span style="font-size: 0.875rem;">' + type.name + '</span>' +
        '</div>'
    ).join('');
    document.getElementById('typeFilters').innerHTML = typeFiltersHTML;

    // Filtros por severidad
    const severityFiltersHTML = SEVERITY_LEVELS.map(level => 
        '<div class="filter-option">' +
        '<input type="checkbox" id="filter-sev-' + level.id + '" data-severity="' + level.id + '">' +
        '<div style="width: 12px; height: 12px; border-radius: 50%; background: ' + level.color + ';"></div>' +
        '<span style="font-size: 0.875rem;">' + level.name + '</span>' +
        '</div>'
    ).join('');
    document.getElementById('severityFilters').innerHTML = severityFiltersHTML;

    // Event listeners para crime types
    document.querySelectorAll('.crime-type-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.crime-type-btn').forEach(b => b.classList.remove('selected'));
            this.classList.add('selected');
            selectedCrimeType = this.getAttribute('data-type');
        });
    });

    // Severity slider
    document.getElementById('severityInput').addEventListener('input', function() {
        const level = SEVERITY_LEVELS[this.value - 1];
        document.getElementById('severityLabel').textContent = level.name;
    });

    // Location buttons
    document.getElementById('useMyLocation').addEventListener('click', function() {
        document.querySelectorAll('.location-actions button').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        getUserLocation();
    });

    document.getElementById('selectOnMap').addEventListener('click', function() {
        document.querySelectorAll('.location-actions button').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        initLocationPicker();
    });

    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const view = this.getAttribute('data-view');
            
            document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');

            document.getElementById('map').style.display = 'none';
            document.querySelectorAll('.content-view').forEach(v => v.classList.remove('active'));
            document.getElementById('filtersSidebar').style.display = 'none';
            document.getElementById('reportBtn').style.display = 'none';

            if (view === 'map') {
                document.getElementById('map').style.display = 'block';
                document.getElementById('filtersSidebar').style.display = 'block';
                document.getElementById('reportBtn').style.display = 'flex';
                setTimeout(() => map.invalidateSize(), 100);
            } else {
                document.getElementById(view + 'View').classList.add('active');
            }
        });
    });

    // Report modal
    document.getElementById('reportBtn').addEventListener('click', function() {
        document.getElementById('reportModal').classList.add('active');
        initLocationPicker();
    });

    document.getElementById('heroReportBtn').addEventListener('click', function() {
        document.getElementById('reportBtn').click();
    });

    document.getElementById('closeModal').addEventListener('click', function() {
        document.getElementById('reportModal').classList.remove('active');
    });

    document.getElementById('reportModal').addEventListener('click', function(e) {
        if (e.target === this) {
            this.classList.remove('active');
        }
    });

    // Report form submission
    document.getElementById('reportForm').addEventListener('submit', function(e) {
        e.preventDefault();
        
        if (!selectedCrimeType) {
            alert('Por favor selecciona un tipo de crimen');
            return;
        }

        const severity = parseInt(document.getElementById('severityInput').value);
        const zona = document.getElementById('zonaInput').value;
        const description = document.getElementById('descriptionInput').value;

        if (!zona || !description) {
            alert('Por favor completa todos los campos');
            return;
        }

        const type = CRIME_TYPES.find(t => t.id === selectedCrimeType);
        const newAlert = {
            id: alerts.length,
            type: selectedCrimeType,
            typeName: type.name,
            typeIcon: type.icon,
            typeColor: type.color,
            severity: severity,
            severityName: SEVERITY_LEVELS[severity - 1].name,
            severityColor: SEVERITY_LEVELS[severity - 1].color,
            zona: zona,
            description: description,
            lat: selectedLocation.lat,
            lng: selectedLocation.lng,
            timestamp: Date.now(),
            verified: false,
            reports: 1,
            status: 'pending',
            reportedBy: 'Usuario' + Math.floor(Math.random() * 1000)
        };

        alerts.unshift(newAlert);

        document.getElementById('reportModal').classList.remove('active');
        document.getElementById('reportForm').reset();
        selectedCrimeType = '';
        document.querySelectorAll('.crime-type-btn').forEach(b => b.classList.remove('selected'));

        alert('¡Reporte enviado! Será revisado por nuestro equipo de moderación antes de publicarse.');
    });

    // Filters
    document.querySelectorAll('#typeFilters input').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            const type = this.getAttribute('data-type');
            if (this.checked) {
                filters.types.push(type);
            } else {
                filters.types = filters.types.filter(t => t !== type);
            }
            updateMap();
        });
    });

    document.querySelectorAll('#severityFilters input').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            const severity = parseInt(this.getAttribute('data-severity'));
            if (this.checked) {
                filters.severity.push(severity);
            } else {
                filters.severity = filters.severity.filter(s => s !== severity);
            }
            updateMap();
        });
    });

    document.getElementById('clearFilters').addEventListener('click', function() {
        filters = { types: [], severity: [] };
        document.querySelectorAll('#typeFilters input, #severityFilters input').forEach(cb => {
            cb.checked = false;
        });
        updateMap();
    });
}

// ============================================
// INICIALIZACIÓN AL CARGAR
// ============================================
window.addEventListener('load', function() {
    initMap();
    initUI();
    initSafeRoute();
    setTimeout(animateCounters, 500);
});