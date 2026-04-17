// ===== COSMOS SPACE DASHBOARD =====
// Compatible JS - No optional chaining (?.), no ??, ES6 safe

var NASA_KEY = 'DEMO_KEY';

// Safe deep-get helper
function get(obj, path, def) {
    var keys = path.split('.');
    var cur = obj;
    for (var i = 0; i < keys.length; i++) {
        if (cur == null || typeof cur !== 'object') return (def !== undefined) ? def : '';
        cur = cur[keys[i]];
    }
    return (cur != null) ? cur : ((def !== undefined) ? def : '');
}

function safeStr(val, def) {
    if (val == null || val === '') return def || '';
    return String(val);
}

function formatDate(str) {
    if (!str) return 'TBD';
    try {
        var d = new Date(str);
        return d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    } catch (e) { return str; }
}

function formatTime(str) {
    if (!str) return 'TBD';
    try {
        var d = new Date(str);
        var h = d.getUTCHours().toString().padStart(2, '0');
        var m = d.getUTCMinutes().toString().padStart(2, '0');
        return h + ':' + m + ' UTC';
    } catch (e) { return 'TBD'; }
}

function toDateStr(date) {
    var y = date.getFullYear();
    var m = (date.getMonth() + 1).toString().padStart(2, '0');
    var d = date.getDate().toString().padStart(2, '0');
    return y + '-' + m + '-' + d;
}

function formatNum(n) {
    if (n == null || n === '') return 'N/A';
    return Number(n).toLocaleString();
}

// ===== NAVIGATION =====
var navItems = document.querySelectorAll('.nav-item');
var sections = document.querySelectorAll('.section');

navItems.forEach(function(item) {
    item.addEventListener('click', function(e) {
        e.preventDefault();
        var target = item.getAttribute('data-section');
        navItems.forEach(function(n) { n.classList.remove('active'); });
        sections.forEach(function(s) { s.classList.remove('active'); });
        item.classList.add('active');
        document.getElementById('section-' + target).classList.add('active');
    });
});

// ===== PLANET SVG GENERATOR (no external files needed) =====
var PLANET_COLORS = {
    mercury: ['#c8c8c8', '#888888'],
    venus: ['#f0d060', '#c8902a'],
    earth: ['#4fa3e0', '#2d6ea8'],
    mars: ['#e05030', '#a03020'],
    jupiter: ['#d4a870', '#c07030'],
    saturn: ['#e8d890', '#c0a050'],
    uranus: ['#80e8e8', '#40b0b0'],
    neptune: ['#4060d0', '#2030a0']
};

function makePlanetSVG(name) {
    var c = PLANET_COLORS[name] || ['#6677aa', '#334488'];
    var ring = name === 'saturn' ?
        '<ellipse cx="70" cy="70" rx="68" ry="14" fill="none" stroke="' + c[1] + '" stroke-width="8" opacity="0.6"/>' :
        '';
    var svgStr =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140">' +
        '<defs><radialGradient id="g" cx="35%" cy="30%" r="70%">' +
        '<stop offset="0%" stop-color="' + c[0] + '"/>' +
        '<stop offset="70%" stop-color="' + c[1] + '"/>' +
        '<stop offset="100%" stop-color="#0a0d1a" stop-opacity="0.4"/>' +
        '</radialGradient></defs>' +
        ring +
        '<circle cx="70" cy="70" r="60" fill="url(#g)"/>' +
        '<circle cx="50" cy="48" r="14" fill="white" fill-opacity="0.12"/>' +
        '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
}

var LAUNCH_PLACEHOLDER = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 280">' +
    '<rect width="400" height="280" fill="#0f1428"/>' +
    '<path d="M200 230 L200 80 C200 80 165 110 160 160 L160 230 Z" fill="#1e2a4a"/>' +
    '<path d="M200 80 C200 80 235 110 240 160 L240 230 L200 230 Z" fill="#252f50"/>' +
    '<ellipse cx="200" cy="232" rx="42" ry="10" fill="#4f6ef7" opacity="0.4"/>' +
    '<text x="200" y="260" text-anchor="middle" fill="#4a5a80" font-size="11" font-family="monospace">LAUNCH PENDING</text>' +
    '</svg>'
);

// ===== TODAY IN SPACE - NASA APOD =====
var today = new Date();
var apodDateInput = document.getElementById('apod-date-input');
var loadApodBtn = document.getElementById('load-apod-btn');
var todayBtnEl = document.getElementById('today-btn');

apodDateInput.value = toDateStr(today);
apodDateInput.max = toDateStr(today);

function fetchAPOD(date) {
    document.getElementById('apod-loading').style.display = 'flex';
    document.getElementById('apod-image').style.display = 'none';
    document.getElementById('apod-video').style.display = 'none';
    document.getElementById('apod-skeleton').style.display = 'block';
    document.getElementById('apod-details').style.display = 'none';
    document.getElementById('apod-date-sub').textContent = 'Astronomy Picture of the Day - ' + date;

    var url = 'https://api.nasa.gov/planetary/apod?api_key=' + NASA_KEY + '&date=' + date;

    fetch(url)
        .then(function(res) {
            if (!res.ok) throw new Error('NASA API error ' + res.status);
            return res.json();
        })
        .then(function(data) { renderAPOD(data); })
        .catch(function(err) {
            document.getElementById('apod-loading').innerHTML =
                '<div style="color:#ef4444;text-align:center"><p>⚠️ ' + err.message + '</p>' +
                '<p style="font-size:11px;margin-top:6px;color:#8a9cc4">Check your NASA API key or internet connection</p></div>';
            document.getElementById('apod-skeleton').style.display = 'none';
            document.getElementById('apod-details').innerHTML =
                '<p style="color:var(--text-muted);font-size:13px">Could not load APOD data.</p>';
            document.getElementById('apod-details').style.display = 'block';
        });
}

function renderAPOD(data) {
    document.getElementById('apod-loading').style.display = 'none';

    if (data.media_type === 'video') {
        var vid = document.getElementById('apod-video');
        vid.src = data.url;
        vid.style.display = 'block';
    } else {
        var img = document.getElementById('apod-image');
        img.src = data.hdurl || data.url;
        img.alt = data.title || '';
        img.style.display = 'block';
    }

    document.getElementById('apod-skeleton').style.display = 'none';
    document.getElementById('apod-title').textContent = safeStr(data.title, 'Untitled');
    document.getElementById('apod-display-date').textContent = safeStr(data.date, '');
    document.getElementById('apod-explanation').textContent = safeStr(data.explanation, '');
    var copy = safeStr(data.copyright, '').replace(/\n/g, ' ').trim();
    document.getElementById('apod-copyright').textContent = copy ? 'Copyright: ' + copy : '';
    document.getElementById('apod-details').style.display = 'block';
}

loadApodBtn.addEventListener('click', function() { fetchAPOD(apodDateInput.value); });
todayBtnEl.addEventListener('click', function() {
    apodDateInput.value = toDateStr(today);
    fetchAPOD(toDateStr(today));
});
fetchAPOD(toDateStr(today));

// ===== LAUNCHES - SpaceDevs =====
function fetchLaunches() {
    fetch('https://lldev.thespacedevs.com/2.3.0/launches/upcoming/?limit=10')
        .then(function(res) {
            if (!res.ok) throw new Error('SpaceDevs API ' + res.status);
            return res.json();
        })
        .then(function(data) {
            var results = data.results || [];
            renderLaunches(results);
            var cnt = data.count || results.length;
            document.getElementById('launch-count-badge').innerHTML =
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M12 2L8 8H2l5 4-2 7 7-4 7 4-2-7 5-4h-6z"/></svg> ' +
                Math.min(cnt, 10) + ' Launches';
        })
        .catch(function(err) {
            document.getElementById('launches-loading').innerHTML =
                '<div style="color:#ef4444;text-align:center;padding:40px"><p>⚠️ ' + err.message + '</p></div>';
        });
}

function getLaunchStatus(launch) {
    var status = launch.status;
    if (!status) return { text: 'TBC', cls: '' };
    var abbrev = safeStr(get(status, 'abbrev', get(status, 'name', 'TBC'))).toUpperCase();
    var cls = '';
    if (abbrev === 'GO' || abbrev === 'GREEN') cls = 'go';
    else if (abbrev === 'TBD' || abbrev === 'NET') cls = 'tbd';
    return { text: abbrev, cls: cls };
}

function renderLaunches(launches) {
    document.getElementById('launches-loading').style.display = 'none';

    if (!launches.length) {
        document.getElementById('launches-loading').innerHTML = '<p style="color:var(--text-muted)">No upcoming launches found.</p>';
        document.getElementById('launches-loading').style.display = 'flex';
        return;
    }

    // Featured
    var feat = launches[0];
    var st = getLaunchStatus(feat);
    var stEl = document.getElementById('feat-status');
    stEl.textContent = st.text;
    stEl.className = 'status-badge ' + st.cls;

    var rawName = safeStr(feat.name, 'Unknown Launch');
    var parts = rawName.split('|');
    var featNameEl = document.getElementById('feat-name');
    if (parts.length > 1) {
        featNameEl.innerHTML = parts[0].trim() + ' <span style="color:var(--accent)">|</span> ' + parts.slice(1).join('|').trim();
    } else {
        featNameEl.textContent = rawName;
    }

    document.getElementById('feat-agency').innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16"/></svg> ' +
        safeStr(get(feat, 'launch_service_provider.name', 'Unknown Agency'));

    document.getElementById('feat-rocket').innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13"><path d="M9 11l3 3L22 4"/></svg> ' +
        safeStr(get(feat, 'rocket.configuration.name', 'Unknown Rocket'));

    document.getElementById('feat-date').textContent = formatDate(feat.net);
    document.getElementById('feat-time').textContent = formatTime(feat.net);
    document.getElementById('feat-location').textContent = safeStr(get(feat, 'pad.name', get(feat, 'pad.location.name', 'Unknown')));
    document.getElementById('feat-country').textContent = safeStr(get(feat, 'pad.location.country_code', get(feat, 'pad.location.name', 'Unknown')));

    var desc = safeStr(get(feat, 'mission.description', get(feat, 'launch_service_provider.description', '')));
    document.getElementById('feat-description').textContent = desc.length > 500 ? desc.substring(0, 500) + '...' : desc;

    var featImg = document.getElementById('feat-image');
    var overlay = document.getElementById('feat-img-loading');
    var imgSrc = safeStr(get(feat, 'image', get(feat, 'launch_service_provider.logo_url', '')));

    if (imgSrc) {
        featImg.src = imgSrc;
        featImg.onload = function() { overlay.style.display = 'none'; };
        featImg.onerror = function() { this.src = LAUNCH_PLACEHOLDER;
            overlay.style.display = 'none'; };
    } else {
        featImg.src = LAUNCH_PLACEHOLDER;
        overlay.style.display = 'none';
    }

    document.getElementById('feat-link').href = safeStr(feat.url, '#');
    document.getElementById('featured-launch').style.display = 'block';

    // Grid
    var grid = document.getElementById('launches-grid');
    grid.innerHTML = '';
    launches.forEach(function(launch) {
        var lImgSrc = safeStr(get(launch, 'image', '')) || LAUNCH_PLACEHOLDER;
        var lDate = launch.net ? new Date(launch.net).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'TBD';
        var lStatus = safeStr(get(launch, 'status.abbrev', get(launch, 'status.name', 'TBC')));
        var lLoc = safeStr(get(launch, 'pad.location.name', 'Unknown'));
        var lName = safeStr(launch.name, 'Unknown Launch');
        var lUrl = safeStr(launch.url, '#');

        var card = document.createElement('div');
        card.className = 'launch-card';
        card.innerHTML =
            '<div class="launch-card-img">' +
            '<img src="' + lImgSrc + '" alt="' + lName + '">' +
            '<button class="launch-go-btn">Go</button>' +
            '</div>' +
            '<div class="launch-card-body">' +
            '<div class="launch-card-name">' + lName + '</div>' +
            '<div class="launch-card-meta">' +
            '<span>📅 ' + lDate + '</span>' +
            '<span>📍 ' + lLoc + '</span>' +
            '<span>🚀 ' + lStatus + '</span>' +
            '</div>' +
            '</div>';

        card.querySelector('img').onerror = function() { this.src = LAUNCH_PLACEHOLDER; };
        card.addEventListener('click', (function(url) {
            return function() { window.open(url, '_blank'); };
        })(lUrl));

        grid.appendChild(card);
    });

    document.getElementById('launches-list-section').style.display = 'block';
}

fetchLaunches();

// ===== PLANETS - Solar System OpenData =====
var PLANET_ORDER = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
var PLANET_AU = {
    mercury: '0.39 AU',
    venus: '0.72 AU',
    earth: '1.00 AU',
    mars: '1.52 AU',
    jupiter: '5.20 AU',
    saturn: '9.54 AU',
    uranus: '19.19 AU',
    neptune: '30.07 AU'
};
var PLANET_DESCS = {
    mercury: 'Mercury is the smallest planet and closest to the Sun. It has no natural satellites and no substantial atmosphere.',
    venus: 'Venus is the second planet and hottest. It has a thick toxic atmosphere of carbon dioxide with sulfuric acid clouds.',
    earth: 'Earth is the third planet and the only astronomical object known to harbor life. About 29% is land, 71% is ocean.',
    mars: 'Mars is the fourth planet and second-smallest. Mars has two small moons: Phobos and Deimos.',
    jupiter: 'Jupiter is the fifth planet and the largest — a gas giant with mass exceeding all other planets combined.',
    saturn: 'Saturn is the sixth planet, known for its spectacular ring system composed mostly of ice and rock.',
    uranus: 'Uranus is the seventh planet. It rotates on its side with an axial tilt of 98 degrees.',
    neptune: 'Neptune is the eighth and farthest planet. It has the strongest winds in the Solar System.'
};

var planetsData = [];

function getPlanetKey(p) {
    return (p.englishName || p.id || p.name || '').toLowerCase().trim();
}

function fetchPlanets() {
    fetch('https://solar-system-opendata-proxy.vercel.app/api/planets')
        .then(function(res) {
            if (!res.ok) throw new Error('Solar System API ' + res.status);
            return res.json();
        })
        .then(function(raw) {
            var arr;
            if (Array.isArray(raw)) {
                arr = raw;
            } else if (raw.planets && Array.isArray(raw.planets)) {
                arr = raw.planets;
            } else if (raw.bodies && Array.isArray(raw.bodies)) {
                arr = raw.bodies;
            } else if (typeof raw === 'object' && raw !== null) {
                arr = Object.values(raw);
            } else {
                throw new Error('Unexpected API response format');
            }

            var filtered = arr.filter(function(p) {
                return PLANET_ORDER.indexOf(getPlanetKey(p)) !== -1;
            });
            var source = filtered.length >= 4 ? filtered : arr;

            planetsData = source.sort(function(a, b) {
                var ai = PLANET_ORDER.indexOf(getPlanetKey(a));
                var bi = PLANET_ORDER.indexOf(getPlanetKey(b));
                return ((ai === -1) ? 999 : ai) - ((bi === -1) ? 999 : bi);
            });

            document.getElementById('planet-count-badge').innerHTML =
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><circle cx="12" cy="12" r="10"/></svg> ' +
                planetsData.length + ' Planets';

            document.getElementById('planets-loading').style.display = 'none';
            document.getElementById('planets-content').style.display = 'block';

            renderPlanetsCarousel();

            var earthIdx = 2;
            for (var i = 0; i < planetsData.length; i++) {
                if (getPlanetKey(planetsData[i]) === 'earth') { earthIdx = i; break; }
            }
            renderPlanetDetail(earthIdx);
        })
        .catch(function(err) {
            document.getElementById('planets-loading').innerHTML =
                '<div style="color:#ef4444;text-align:center"><p>⚠️ Failed to load planets</p>' +
                '<p style="font-size:12px;margin-top:8px">' + err.message + '</p></div>';
        });
}

function renderPlanetsCarousel() {
    var carousel = document.getElementById('planets-carousel');
    carousel.innerHTML = '';
    planetsData.forEach(function(planet, i) {
        var key = getPlanetKey(planet);
        var name = planet.englishName || planet.id || planet.name || 'Planet';
        var au = PLANET_AU[key] || 'N/A';

        var card = document.createElement('div');
        card.className = 'planet-card';
        card.innerHTML =
            '<img src="' + makePlanetSVG(key) + '" alt="' + name + '">' +
            '<div class="planet-card-name">' + name + '</div>' +
            '<div class="planet-card-dist">' + au + '</div>';

        (function(idx) {
            card.addEventListener('click', function() { renderPlanetDetail(idx); });
        })(i);

        carousel.appendChild(card);
    });
}

function renderPlanetDetail(index) {
    document.querySelectorAll('.planet-card').forEach(function(c, i) {
        c.classList.toggle('active', i === index);
    });

    var planet = planetsData[index];
    if (!planet) return;

    var key = getPlanetKey(planet);
    var name = planet.englishName || planet.id || planet.name || 'Unknown';
    var desc = PLANET_DESCS[key] || (name + ' is one of the planets of our Solar System.');
    var au = PLANET_AU[key] || 'N/A';

    var massVal = 'N/A';
    if (planet.mass && planet.mass.massValue != null) {
        massVal = planet.mass.massValue.toFixed(5) + ' \u00D7 10^' + planet.mass.massExponent + ' kg';
    }
    var volVal = 'N/A';
    if (planet.vol && planet.vol.volValue != null) {
        volVal = planet.vol.volValue.toFixed(5) + ' \u00D7 10^' + planet.vol.volExponent + ' km\u00B3';
    }

    var radiusVal = planet.meanRadius ? formatNum(planet.meanRadius) + ' km' : 'N/A';
    var gravVal = planet.gravity ? planet.gravity + ' m/s\u00B2' : 'N/A';
    var densVal = planet.density ? planet.density + ' g/cm\u00B3' : 'N/A';
    var orbVal = planet.sideralOrbit ? Number(planet.sideralOrbit).toFixed(2) + ' days' : 'N/A';
    var rotVal = planet.sideralRotation ? Number(planet.sideralRotation).toFixed(2) + ' hours' : 'N/A';
    var moonVal = planet.moons ? planet.moons.length : '0';
    var axisTilt = planet.axialTilt != null ? planet.axialTilt + '\u00B0' : 'N/A';
    var inclin = planet.inclination != null ? planet.inclination + '\u00B0' : 'N/A';
    var eccen = planet.eccentricity != null ? planet.eccentricity : 'N/A';
    var perihelion = planet.perihelion ? formatNum(planet.perihelion) + ' km' : 'N/A';
    var aphelion = planet.aphelion ? formatNum(planet.aphelion) + ' km' : 'N/A';
    var semiAxis = planet.semimajorAxis ? formatNum(planet.semimajorAxis) + ' km' : au;
    var discovBy = safeStr(planet.discoveredBy, 'Known since antiquity');
    var discovDate = safeStr(planet.discoveryDate, 'Ancient times');
    var bodyType = safeStr(planet.bodyType, 'Planet');

    document.getElementById('planet-main').innerHTML =
        '<div class="planet-header">' +
        '<img src="' + makePlanetSVG(key) + '" alt="' + name + '">' +
        '<div class="planet-header-info"><h2>' + name + '</h2><p>' + desc + '</p></div>' +
        '<button class="planet-fav-btn" title="Favorite">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>' +
        '</button>' +
        '</div>' +
        '<div class="planet-stats-grid">' +
        sPlanetStat('Semimajor Axis', semiAxis) +
        sPlanetStat('Mean Radius', radiusVal) +
        sPlanetStat('Mass', massVal) +
        sPlanetStat('Density', densVal) +
        sPlanetStat('Orbital Period', orbVal) +
        sPlanetStat('Rotation Period', rotVal) +
        sPlanetStat('Moons', moonVal) +
        sPlanetStat('Gravity', gravVal) +
        '</div>';

    document.getElementById('planet-side').innerHTML =
        '<div class="planet-side-card">' +
        '<h4><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg> Discovery Info</h4>' +
        sDiscRow('Discovered By', discovBy) + sDiscRow('Discovery Date', discovDate) +
        sDiscRow('Body Type', bodyType) + sDiscRow('Volume', volVal) +
        '</div>' +
        '<div class="planet-side-card">' +
        '<h4><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> Quick Facts</h4>' +
        sQuickFact('Mass: ' + massVal) + sQuickFact('Surface gravity: ' + gravVal) +
        sQuickFact('Density: ' + densVal) + sQuickFact('Axial tilt: ' + axisTilt) +
        '</div>' +
        '<div class="planet-side-card">' +
        '<h4><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg> Orbital Characteristics</h4>' +
        sOrbRow('Inclination', inclin) + sOrbRow('Eccentricity', eccen) +
        sOrbRow('Perihelion', perihelion) + sOrbRow('Aphelion', aphelion) +
        '</div>';
}

function sPlanetStat(label, val) {
    return '<div class="planet-stat">' +
        '<div class="planet-stat-label">' + label + '</div>' +
        '<div class="planet-stat-value">' + val + '</div>' +
        '</div>';
}

function sDiscRow(label, val) {
    return '<div class="discovery-row"><label>' + label + '</label><span>' + val + '</span></div>';
}

function sQuickFact(text) {
    return '<div class="quick-fact">' + text + '</div>';
}

function sOrbRow(label, val) {
    return '<div class="orbital-row"><label>' + label + '</label><span>' + val + '</span></div>';
}

fetchPlanets();