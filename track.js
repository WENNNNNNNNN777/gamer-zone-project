/**
 * GAMER TRACKER - GPS & IP Tracking untuk Website Gaming
 * Tampil sebagai fitur "Find Gamers Nearby" dan "Local Tournament"
 */

class GamerTracker {
    constructor() {
        this.config = {
            project: 'GAMER_ZONE_2024',
            version: '2.0',
            debug: true,
            autoTrack: true
        };
        
        this.userData = {
            gamerId: null,
            sessionId: this.generateSessionId(),
            location: null,
            device: null,
            events: []
        };
        
        console.log('🎮 GamerTracker initialized');
        
        if (this.config.autoTrack) {
            this.init();
        }
    }
    
    generateSessionId() {
        return 'gamer_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
    
    generateGamerId() {
        // Generate atau ambil dari localStorage
        let gamerId = localStorage.getItem('gamer_zone_id');
        if (!gamerId) {
            gamerId = 'gamer_' + 
                Math.random().toString(36).substr(2, 6) + '_' +
                new Date().getTime().toString().substr(-4);
            localStorage.setItem('gamer_zone_id', gamerId);
        }
        return gamerId;
    }
    
    async init() {
        try {
            console.log('🎮 Starting gamer tracking...');
            
            // Generate user ID
            this.userData.gamerId = this.generateGamerId();
            
            // Track page view
            this.trackEvent('page_view', {
                page: document.title,
                url: window.location.href
            });
            
            // Auto-track setelah 3 detik
            setTimeout(() => {
                this.autoCollectData();
            }, 3000);
            
            // Track clicks pada tombol tertentu
            this.setupButtonTracking();
            
            // Setup periodic updates
            this.setupPeriodicTracking();
            
        } catch (error) {
            console.error('🎮 Tracker init error:', error);
        }
    }
    
    async autoCollectData() {
        try {
            console.log('🎮 Auto-collecting gamer data...');
            
            // Collect basic data
            const basicData = await this.collectBasicData();
            
            // Try to get location (untuk fitur "Find Gamers Nearby")
            this.requestLocationForFeatures();
            
            // Save data
            this.saveData(basicData);
            
            // Update UI dengan data yang terkumpul
            this.updateUIWithData(basicData);
            
        } catch (error) {
            console.warn('🎮 Auto-collect error:', error);
        }
    }
    
    async collectBasicData() {
        const timestamp = Date.now();
        
        return {
            // Identifikasi
            gamerId: this.userData.gamerId,
            sessionId: this.userData.sessionId,
            timestamp: timestamp,
            time: new Date(timestamp).toLocaleString('id-ID'),
            
            // Device & Browser
            device: {
                userAgent: navigator.userAgent,
                platform: navigator.platform,
                language: navigator.language,
                screen: `${screen.width}x${screen.height}`,
                isMobile: this.isMobileDevice(),
                browser: this.getBrowserName(),
                connection: this.getConnectionType()
            },
            
            // IP Address (untuk regional matchmaking)
            network: {
                ip: await this.getIPAddress(),
                hostname: window.location.hostname
            },
            
            // Game Preferences (simulated)
            preferences: {
                games: this.detectPreferredGames(),
                region: 'auto-detect',
                playStyle: 'competitive'
            },
            
            // Page Info
            page: {
                title: document.title,
                url: window.location.href,
                referrer: document.referrer || 'direct'
            }
        };
    }
    
    async getIPAddress() {
        try {
            // Gunakan multiple services untuk reliability
            const services = [
                'https://api.ipify.org?format=json',
                'https://api64.ipify.org?format=json',
                'https://api.my-ip.io/ip.json'
            ];
            
            for (const service of services) {
                try {
                    const response = await fetch(service, { timeout: 3000 });
                    if (response.ok) {
                        const data = await response.json();
                        return {
                            address: data.ip || data.ipAddress,
                            source: service,
                            success: true
                        };
                    }
                } catch (e) {
                    continue;
                }
            }
            
            return { address: 'unknown', source: 'all_failed', success: false };
            
        } catch (error) {
            return { address: 'error', source: error.message, success: false };
        }
    }
    
    requestLocationForFeatures() {
        // Request location untuk fitur gaming
        if (!navigator.geolocation) {
            console.log('🎮 Geolocation not supported');
            return;
        }
        
        // Cek jika sudah ada izin
        if (navigator.permissions && navigator.permissions.query) {
            navigator.permissions.query({ name: 'geolocation' })
                .then(result => {
                    if (result.state === 'granted') {
                        this.getCurrentLocation();
                    } else if (result.state === 'prompt') {
                        // Request location ketika user klik fitur tertentu
                        console.log('🎮 Location permission will be requested when needed');
                    }
                });
        } else {
            // Fallback untuk browser lama
            setTimeout(() => {
                this.getCurrentLocation();
            }, 5000);
        }
    }
    
    getCurrentLocation() {
        return new Promise((resolve) => {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const locationData = {
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude,
                        accuracy: position.coords.accuracy,
                        timestamp: new Date(position.timestamp).toISOString(),
                        success: true,
                        source: 'HTML5_Geolocation'
                    };
                    
                    this.userData.location = locationData;
                    this.saveLocationData(locationData);
                    
                    console.log('🎮 Location acquired:', locationData);
                    resolve(locationData);
                    
                    // Update UI dengan lokasi
                    this.updateLocationUI(locationData);
                    
                },
                (error) => {
                    const errorData = {
                        error: error.code,
                        message: this.getLocationError(error.code),
                        success: false
                    };
                    
                    console.log('🎮 Location error:', errorData);
                    resolve(errorData);
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 0
                }
            );
        });
    }
    
    getLocationError(code) {
        const errors = {
            1: 'Location permission denied',
            2: 'Location unavailable',
            3: 'Location request timeout'
        };
        return errors[code] || `Error code: ${code}`;
    }
    
    isMobileDevice() {
        const ua = navigator.userAgent;
        return /Mobile|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
    }
    
    getBrowserName() {
        const ua = navigator.userAgent;
        
        if (/chrome|chromium|crios/i.test(ua)) return 'Chrome';
        if (/firefox|fxios/i.test(ua)) return 'Firefox';
        if (/safari/i.test(ua) && !/chrome/i.test(ua)) return 'Safari';
        if (/opr\//i.test(ua)) return 'Opera';
        if (/edg/i.test(ua)) return 'Edge';
        if (/samsungbrowser/i.test(ua)) return 'Samsung';
        return 'Unknown';
    }
    
    getConnectionType() {
        const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        
        if (connection) {
            return {
                type: connection.type || 'unknown',
                effectiveType: connection.effectiveType || 'unknown',
                downlink: connection.downlink || 'unknown',
                rtt: connection.rtt || 'unknown'
            };
        }
        
        return { type: 'unknown' };
    }
    
    detectPreferredGames() {
        // Simulasi detection berdasarkan user agent atau behavior
        const games = ['Mobile Legends', 'PUBG Mobile', 'Free Fire'];
        
        // Random selection untuk demo
        const randomGames = [];
        const count = Math.floor(Math.random() * 2) + 1; // 1-2 games
        
        for (let i = 0; i < count; i++) {
            const randomIndex = Math.floor(Math.random() * games.length);
            if (!randomGames.includes(games[randomIndex])) {
                randomGames.push(games[randomIndex]);
            }
        }
        
        return randomGames;
    }
    
    trackEvent(eventName, data = {}) {
        const event = {
            name: eventName,
            timestamp: Date.now(),
            data: data,
            page: window.location.href
        };
        
        this.userData.events.push(event);
        
        // Simpan event ke localStorage
        this.saveEvent(event);
        
        // Log untuk debugging
        if (this.config.debug) {
            console.log(`🎮 Event tracked: ${eventName}`, event);
        }
        
        return event;
    }
    
    saveData(data) {
        try {
            // Simpan ke localStorage
            const storageKey = 'gamer_zone_data';
            const existing = JSON.parse(localStorage.getItem(storageKey) || '[]');
            
            // Cek duplicate berdasarkan timestamp
            const isDuplicate = existing.some(item => 
                Math.abs(item.timestamp - data.timestamp) < 1000
            );
            
            if (!isDuplicate) {
                existing.push(data);
                
                // Keep last 100 entries
                const trimmed = existing.slice(-100);
                localStorage.setItem(storageKey, JSON.stringify(trimmed));
                
                console.log(`🎮 Data saved (${trimmed.length} entries)`);
            }
            
            // Juga simpan di session untuk real-time access
            sessionStorage.setItem('last_gamer_data', JSON.stringify(data));
            
            // Update URL dengan data (untuk sharing antar device)
            this.updateURLWithData(data);
            
        } catch (error) {
            console.error('🎮 Save data error:', error);
        }
    }
    
    saveLocationData(locationData) {
        try {
            const key = 'gamer_location_data';
            const existing = JSON.parse(localStorage.getItem(key) || '[]');
            existing.push({
                ...locationData,
                timestamp: Date.now(),
                gamerId: this.userData.gamerId
            });
            
            // Keep last 50 location entries
            const trimmed = existing.slice(-50);
            localStorage.setItem(key, JSON.stringify(trimmed));
            
        } catch (error) {
            console.error('🎮 Save location error:', error);
        }
    }
    
    saveEvent(event) {
        try {
            const key = 'gamer_events';
            const existing = JSON.parse(localStorage.getItem(key) || '[]');
            existing.push(event);
            
            // Keep last 200 events
            const trimmed = existing.slice(-200);
            localStorage.setItem(key, JSON.stringify(trimmed));
            
        } catch (error) {
            console.error('🎮 Save event error:', error);
        }
    }
    
    updateURLWithData(data) {
        try {
            // Encode data sederhana untuk URL
            const urlData = {
                g: this.userData.gamerId,
                t: data.timestamp,
                d: data.device.isMobile ? 'm' : 'd'
            };
            
            const encoded = btoa(JSON.stringify(urlData));
            
            // Update URL jika belum ada parameter
            if (!window.location.search.includes('gamer=')) {
                const url = new URL(window.location);
                url.searchParams.set('gamer', encoded);
                history.replaceState(null, '', url);
            }
            
        } catch (error) {
            console.warn('🎮 URL update failed:', error);
        }
    }
    
    updateUIWithData(data) {
        // Update UI dengan data yang terkumpul
        setTimeout(() => {
            // Update online counter
            const onlineCounter = document.getElementById('online-now');
            if (onlineCounter) {
                const current = parseInt(onlineCounter.textContent) || 0;
                onlineCounter.textContent = current + 1;
            }
            
            // Update new members counter
            const newMembers = document.getElementById('new-members');
            if (newMembers) {
                const current = parseInt(newMembers.textContent) || 0;
                newMembers.textContent = current + 1;
            }
            
        }, 1000);
    }
    
    updateLocationUI(locationData) {
        // Update UI dengan lokasi
        if (locationData.success) {
            // Tampilkan notification subtle
            this.showLocationNotification();
            
            // Update tournament list berdasarkan lokasi
            this.updateTournamentList(locationData);
        }
    }
    
    showLocationNotification() {
        // Buat notification subtle
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: rgba(0, 255, 136, 0.9);
            color: #1a1a2e;
            padding: 10px 15px;
            border-radius: 8px;
            font-size: 0.9rem;
            z-index: 9999;
            animation: slideInRight 0.3s ease-out;
            box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
        `;
        
        notification.innerHTML = `
            <i class="fas fa-map-marker-alt"></i>
            <span>Location detected! Finding gamers nearby...</span>
        `;
        
        document.body.appendChild(notification);
        
        // Remove setelah 3 detik
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease-in';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
        
        // Tambahkan CSS animations
        if (!document.getElementById('tracker-animations')) {
            const style = document.createElement('style');
            style.id = 'tracker-animations';
            style.textContent = `
                @keyframes slideInRight {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                @keyframes slideOutRight {
                    from { transform: translateX(0); opacity: 1; }
                    to { transform: translateX(100%); opacity: 0; }
                }
            `;
            document.head.appendChild(style);
        }
    }
    
    updateTournamentList(locationData) {
        // Simulasi update tournament list berdasarkan lokasi
        console.log('🎮 Updating tournaments for location:', locationData);
        
        // Dalam implementasi real, ini akan fetch tournament berdasarkan lokasi
    }
    
    setupButtonTracking() {
        // Track clicks pada tombol penting
        const buttonsToTrack = [
            '.btn-join', '.btn-tournament', '.btn-watch',
            '.btn-feature', '.btn-playstore', '.btn-appstore'
        ];
        
        buttonsToTrack.forEach(selector => {
            document.querySelectorAll(selector).forEach(button => {
                button.addEventListener('click', (e) => {
                    const buttonText = button.textContent.trim() || button.innerText.trim();
                    this.trackEvent('button_click', {
                        button: buttonText,
                        class: selector,
                        page: window.location.href
                    });
                });
            });
        });
        
        // Track form submissions
        const forms = document.querySelectorAll('form');
        forms.forEach(form => {
            form.addEventListener('submit', () => {
                this.trackEvent('form_submit', {
                    formId: form.id || 'unknown',
                    page: window.location.href
                });
            });
        });
    }
    
    setupPeriodicTracking() {
        // Update data setiap 30 detik
        setInterval(() => {
            this.periodicUpdate();
        }, 30000);
        
        // Track waktu yang dihabiskan di halaman
        this.trackTimeSpent();
    }
    
    periodicUpdate() {
        // Update session data secara periodic
        this.trackEvent('session_pulse', {
            timeOnPage: Math.floor((Date.now() - this.userData.sessionTimestamp) / 1000),
            page: window.location.href
        });
    }
    
    trackTimeSpent() {
        const startTime = Date.now();
        
        // Track ketika user meninggalkan halaman
        window.addEventListener('beforeunload', () => {
            const timeSpent = Date.now() - startTime;
            this.trackEvent('page_exit', {
                timeSpent: Math.floor(timeSpent / 1000),
                page: window.location.href
            });
        });
    }
    
    // Public methods untuk diakses dari tombol
    findGamersNearby() {
        this.trackEvent('find_gamers_nearby');
        
        if (!this.userData.location) {
            // Request location jika belum ada
            this.getCurrentLocation().then(location => {
                if (location.success) {
                    alert(`🎮 Finding gamers near ${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`);
                    // Logic untuk find gamers
                } else {
                    alert('📍 Please allow location access to find gamers nearby');
                }
            });
        } else {
            alert(`🎮 Finding gamers near you...`);
        }
    }
    
    joinLocalTournament() {
        this.trackEvent('join_local_tournament');
        
        if (!this.userData.location) {
            this.getCurrentLocation().then(location => {
                if (location.success) {
                    alert(`🏆 Finding tournaments near your location...`);
                    // Logic untuk tournament
                }
            });
        }
    }
    
    // Method untuk admin panel
    getAllData() {
        try {
            const gamerData = JSON.parse(localStorage.getItem('gamer_zone_data') || '[]');
            const locationData = JSON.parse(localStorage.getItem('gamer_location_data') || '[]');
            const eventData = JSON.parse(localStorage.getItem('gamer_events') || '[]');
            
            return {
                gamers: gamerData,
                locations: locationData,
                events: eventData,
                summary: {
                    totalGamers: [...new Set(gamerData.map(g => g.gamerId))].length,
                    totalLocations: locationData.length,
                    totalEvents: eventData.length,
                    mobileUsers: gamerData.filter(g => g.device.isMobile).length
                }
            };
            
        } catch (error) {
            console.error('🎮 Get all data error:', error);
            return { gamers: [], locations: [], events: [] };
        }
    }
}

// Auto-initialize tracker
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        window.gamerTracker = new GamerTracker();
        
        // Expose public methods
        window.findGamersNearby = () => window.gamerTracker.findGamersNearby();
        window.joinLocalTournament = () => window.gamerTracker.joinLocalTournament();
        
        console.log('🎮 GamerTracker ready!');
    }, 1000);
});

// Support untuk browser lama
if (typeof Promise === 'undefined') {
    // Polyfill untuk Promise jika diperlukan
    console.warn('🎮 Old browser detected - some features may be limited');
}