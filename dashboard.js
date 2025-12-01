/**
 * Smart Classroom Monitoring System
 * * ThingSpeak Integration with Mixed Real-Time and Simulated Data
 */

// --- 🎯 THINGSPEAK CONFIGURATION ---
const THINGSPEAK_CONFIG = {
    // Your ThingSpeak Channel Credentials
    channelID: '3188217', // Your provided Channel ID
    readAPIKey: 'AV4RBX6XK3QCNBGB', // Your provided Read API Key

    // Integration Settings
    realTimeRoom: 'Room 101', // The room that will display LIVE data
    updateInterval: 15000, // 15 seconds (Matches ThingSpeak free tier update limit)
    
    // Field Mappings (IMPORTANT: Change 'field1', 'field2' to match your sensor data)
    // ThingSpeak returns data keys like 'field1', 'field2', etc.
    fields: {
        pir: 'field1',      // PIR sensor (Occupancy/Motion)
        ldr: 'field2',      // LDR sensor (Light Level - Raw value, e.g., 0-1023)
        distance: 'field3'  // Distance sensor (Ultrasonic)
    }
};
// -----------------------------------


// Get current time to determine day/night logic
function getCurrentHour() {
    return new Date().getHours();
}

// Determine if it's day time (8 AM - 6 PM) or night time
function isDayTime() {
    const hour = getCurrentHour();
    return hour >= 8 && hour < 18;
}

// Smart lighting logic based on time, PIR, and LDR
function calculateLightStatus(pir, ldr, distance) {
    // Convert LDR raw value to a simplified status: 1 (BRIGHT) or 0 (DARK)
    // Assuming LDR threshold: values < 300 are considered DARK. Adjust this value if needed.
    const ldrStatus = ldr < 300 ? 0 : 1; 

    if (isDayTime()) {
        if (pir === 1) {
            return {
                lightStatus: 'ON',
                peoplePresent: 'YES',
                showDistance: true
            };
        } else {
            return {
                lightStatus: 'OFF',
                peoplePresent: 'NO',
                showDistance: false
            };
        }
    } else {
        // Night Time: Lights ON only if it's DARK (ldrStatus=0) AND motion is detected (pir=1)
        if (ldrStatus === 0 && pir === 1) {
            return {
                lightStatus: 'ON',
                peoplePresent: 'YES',
                showDistance: true
            };
        } else {
            return {
                lightStatus: 'OFF',
                peoplePresent: 'NO',
                showDistance: false
            };
        }
    }
}

// Generate realistic distance based on motion
function generateDistance(hasMotion) {
    if (hasMotion) {
        return Math.floor(Math.random() * 100) + 50;
    } else {
        return Math.floor(Math.random() * 100) + 200;
    }
}

// Sample data (ADDED isRealTime flag to Room 101)
let roomData = [
    { room: 'Room 101', type: 'classroom', isRealTime: true, lastUpdate: 'Wed, Dec 01, 2024', pir: 1, ldr: 1, distance: 52, lightStatus: 'ON', peoplePresent: 'YES', updateTime: '14:23:15' },
    { room: 'Room 102', type: 'classroom', isRealTime: false, lastUpdate: 'Wed, Dec 01, 2024', pir: 0, ldr: 1, distance: 245, lightStatus: 'OFF', peoplePresent: 'NO', updateTime: '14:23:10' },
    { room: 'Lab A1', type: 'lab', isRealTime: false, lastUpdate: 'Wed, Dec 01, 2024', pir: 1, ldr: 1, distance: 78, lightStatus: 'ON', peoplePresent: 'YES', updateTime: '14:23:18' },
    { room: 'Room 103', type: 'classroom', isRealTime: false, lastUpdate: 'Wed, Dec 01, 2024', pir: 0, ldr: 1, distance: 198, lightStatus: 'OFF', peoplePresent: 'NO', updateTime: '14:23:05' },
    { room: 'Lab B2', type: 'lab', isRealTime: false, lastUpdate: 'Wed, Dec 01, 2024', pir: 1, ldr: 1, distance: 63, lightStatus: 'ON', peoplePresent: 'YES', updateTime: '14:23:20' },
    { room: 'Room 104', type: 'classroom', isRealTime: false, lastUpdate: 'Wed, Dec 01, 2024', pir: 1, ldr: 1, distance: 89, lightStatus: 'ON', peoplePresent: 'YES', updateTime: '14:23:12' },
    { room: 'Room 105', type: 'classroom', isRealTime: false, lastUpdate: 'Wed, Dec 01, 2024', pir: 0, ldr: 1, distance: 267, lightStatus: 'OFF', peoplePresent: 'NO', updateTime: '14:23:08' },
    { room: 'Lab C3', type: 'lab', isRealTime: false, lastUpdate: 'Wed, Dec 01, 2024', pir: 1, ldr: 1, distance: 54, lightStatus: 'ON', peoplePresent: 'YES', updateTime: '14:23:22' },
    { room: 'Room 106', type: 'classroom', isRealTime: false, lastUpdate: 'Wed, Dec 01, 2024', pir: 0, ldr: 1, distance: 312, lightStatus: 'OFF', peoplePresent: 'NO', updateTime: '14:23:02' },
    { room: 'Room 107', type: 'classroom', isRealTime: false, lastUpdate: 'Wed, Dec 01, 2024', pir: 1, ldr: 1, distance: 71, lightStatus: 'ON', peoplePresent: 'YES', updateTime: '14:23:25' }
];

// Groups storage
let groups = [];

// Current filter
let currentFilter = 'all';
let filteredData = [...roomData];


// --- 🌐 THINGSPEAK DATA FETCHING FUNCTION ---
async function fetchThingSpeakData() {
    const { channelID, readAPIKey, fields, realTimeRoom } = THINGSPEAK_CONFIG;
    // Requesting the last entry only
    const url = `https://api.thingspeak.com/channels/${channelID}/feeds/last.json?api_key=${readAPIKey}`;

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        
        // Find the room configured for real-time data
        const realTimeRoomObject = roomData.find(room => room.room === realTimeRoom);
        
        if (realTimeRoomObject) {
            // Parse and map ThingSpeak data to the room object
            // Use parseInt for sensor readings
            const pirValue = parseInt(data[fields.pir]) || 0; // PIR is usually 0 or 1
            const ldrValue = parseInt(data[fields.ldr]) || 0; // LDR is typically a larger number
            const distanceValue = parseInt(data[fields.distance]) || 0;

            realTimeRoomObject.pir = pirValue;
            realTimeRoomObject.ldr = ldrValue;
            realTimeRoomObject.distance = distanceValue;

            // Apply smart lighting logic to the real data
            const logic = calculateLightStatus(pirValue, ldrValue, distanceValue);

            realTimeRoomObject.lightStatus = logic.lightStatus;
            realTimeRoomObject.peoplePresent = logic.peoplePresent;
            realTimeRoomObject.updateTime = new Date().toLocaleTimeString('en-US', { hour12: false });
            realTimeRoomObject.lastUpdate = new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: '2-digit', year: 'numeric' });
            
            // Trigger a re-render to update dashboard and analytics
            applyFilter(); 
        }
    } catch (error) {
        console.error(`⚠️ Error fetching ThingSpeak data for ${realTimeRoom}:`, error.message);
    }
}


// PRINT FUNCTION (UNCHANGED)
function printReport() {
    // ... (rest of printReport function)
    const printWindow = window.open('', '_blank');
    
    const currentDate = new Date().toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
    
    const currentTime = new Date().toLocaleTimeString('en-US');
    
    let printContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Smart Classroom Report</title>
            <style>
                body { 
                    font-family: Arial, sans-serif; 
                    margin: 20px;
                }
                .header {
                    text-align: center;
                    margin-bottom: 30px;
                    border-bottom: 3px solid #0066cc;
                    padding-bottom: 15px;
                }
                .header h1 {
                    color: #0066cc;
                    margin: 0;
                }
                .meta-info {
                    margin: 20px 0;
                    background: #f5f5f5;
                    padding: 15px;
                }
                table { 
                    width: 100%; 
                    border-collapse: collapse; 
                    margin-top: 20px;
                }
                th, td { 
                    border: 1px solid #ddd; 
                    padding: 10px; 
                    text-align: left;
                }
                th { 
                    background: #0066cc; 
                    color: white;
                    font-weight: bold;
                }
                tr:nth-child(even) {
                    background: #f9f9f9;
                }
                .status-on { 
                    color: #ff8800; 
                    font-weight: bold;
                }
                .status-off { 
                    color: #999; 
                    font-weight: bold;
                }
                .footer {
                    margin-top: 30px;
                    text-align: center;
                    font-size: 12px;
                    color: #666;
                }
                @media print {
                    .no-print { display: none; }
                }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>🏫 Smart Classroom Monitoring Report</h1>
                <p>Real-time Sensor Data Dashboard</p>
            </div>
            
            <div class="meta-info">
                <p><strong>Report Generated:</strong> ${currentDate} at ${currentTime}</p>
                <p><strong>Filter Applied:</strong> ${document.getElementById('filterSelect').selectedOptions[0].text}</p>
                <p><strong>Total Rooms:</strong> ${filteredData.length}</p>
                <p><strong>Lights ON:</strong> ${filteredData.filter(r => r.lightStatus === 'ON').length}</p>
                <p><strong>Lights OFF:</strong> ${filteredData.filter(r => r.lightStatus === 'OFF').length}</p>
            </div>
            
            <table>
                <thead>
                    <tr>
                        <th>Room Number</th>
                        <th>PIR Motion</th>
                        <th>LDR Light</th>
                        <th>Distance (cm)</th>
                        <th>Light Status</th>
                        <th>People Present</th>
                        <th>Update Time</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    filteredData.forEach(row => {
        const distanceText = row.pir === 1 ? row.distance + ' cm' : 'N/A';
        const lightClass = row.lightStatus === 'ON' ? 'status-on' : 'status-off';
        
        printContent += `
            <tr>
                <td><strong>${row.room}</strong></td>
                <td>${row.pir === 1 ? '✓ DETECTED' : '✗ CLEAR'}</td>
                <td>${row.ldr === 1 ? 'BRIGHT' : 'DARK'}</td>
                <td>${distanceText}</td>
                <td class="${lightClass}">${row.lightStatus}</td>
                <td>${row.peoplePresent}</td>
                <td>${row.updateTime}</td>
            </tr>
        `;
    });
    
    printContent += `
                </tbody>
            </table>
            
            <div class="footer">
                <p>Smart Classroom IoT Project © 2024 | Nanjing Normal University Elementary School</p>
            </div>
            
            <div class="no-print" style="text-align: center; margin-top: 20px;">
                <button onclick="window.print()" style="background: #0066cc; color: white; border: none; padding: 10px 30px; font-size: 16px; cursor: pointer;">
                    🖨️ Print This Report
                </button>
                <button onclick="window.close()" style="background: #999; color: white; border: none; padding: 10px 30px; font-size: 16px; cursor: pointer; margin-left: 10px;">
                    Close
                </button>
            </div>
        </body>
        </html>
    `;
    
    printWindow.document.write(printContent);
    printWindow.document.close();
}


// DOWNLOAD CSV FUNCTION (UNCHANGED)
function downloadCSV() {
    // ... (rest of downloadCSV function)
    // Create CSV content
    let csv = 'Room Number,Last Update,PIR Motion,LDR Light,Distance (cm),Light Status,People Present,Update Time\n';
    
    filteredData.forEach(row => {
        const distanceText = row.pir === 1 ? row.distance : 'N/A';
        const pirText = row.pir === 1 ? 'DETECTED' : 'CLEAR';
        const ldrText = row.ldr === 1 ? 'BRIGHT' : 'DARK';
        
        csv += `"${row.room}","${row.lastUpdate}","${pirText}","${ldrText}","${distanceText}","${row.lightStatus}","${row.peoplePresent}","${row.updateTime}"\n`;
    });
    
    // Create download link
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    a.href = url;
    a.download = `smart-classroom-report-${timestamp}.csv`;
    
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    // Show success message
    alert('✓ CSV file downloaded successfully!');
}

// Apply filter based on dropdown selection
function applyFilter() {
    // ... (rest of applyFilter function)
    const filterValue = document.getElementById('filterSelect').value;
    currentFilter = filterValue;
    
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    
    filteredData = roomData.filter(row => {
        const matchesSearch = row.room.toLowerCase().includes(searchTerm);
        if (!matchesSearch) return false;
        
        switch(filterValue) {
            case 'all':
                return true;
            case 'classrooms':
                return row.type === 'classroom';
            case 'labs':
                return row.type === 'lab';
            case 'lights-on':
                return row.lightStatus === 'ON';
            case 'lights-off':
                return row.lightStatus === 'OFF';
            default:
                return true;
        }
    });
    
    populateTable(filteredData);
    // CRITICAL: Call updateAnalytics here to ensure the Analytics tab uses the latest data
    const analyticsView = document.getElementById('analyticsView');
    if (analyticsView && analyticsView.style.display !== 'none') {
        updateAnalytics();
    }

    console.log(`Filter applied: ${filterValue} (${filteredData.length} rooms shown)`);
}

// Search/Filter function
function filterRooms() {
    applyFilter();
}

// Populate table with data (MODIFIED TO HIGHLIGHT LIVE ROOM)
function populateTable(data) {
    const tbody = document.getElementById('dataTableBody');
    tbody.innerHTML = '';
    
    if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; padding: 30px; color: #999;">No rooms found matching your filter</td></tr>';
        return;
    }
    
    data.forEach((row, index) => {
        const tr = document.createElement('tr');
        
        // **HIGHLIGHTING CHANGE:** Apply a class to the row if it's the real-time room
        if (row.isRealTime) {
            tr.classList.add('real-time-room');
        }
        
        const logic = calculateLightStatus(row.pir, row.ldr, row.distance);
        row.lightStatus = logic.lightStatus;
        row.peoplePresent = logic.peoplePresent;
        
        const pirStatus = row.pir === 1 ? 'DETECTED' : 'CLEAR';
        const pirClass = row.pir === 1 ? 'detected' : 'clear';
        const lightClass = row.lightStatus === 'ON' ? 'on' : 'off';
        const peopleClass = row.peoplePresent === 'YES' ? 'yes' : 'no';
        const ldrLevel = row.ldr === 1 ? 'BRIGHT' : 'DARK';
        const ldrBadgeClass = row.ldr === 1 ? 'green' : '';
        
        let distanceDisplay;
        if (logic.showDistance && row.pir === 1) {
            distanceDisplay = `<strong>${row.distance} cm</strong>`;
        } else {
            distanceDisplay = `<span style="color: #999;">N/A</span>`;
        }
        
        const isDay = isDayTime();
        let ldrInfo;
        if (isDay) {
            ldrInfo = `LDR: ${ldrLevel} <span style="color: #999; font-size: 11px;">(Day)</span>`;
        } else {
            ldrInfo = `LDR: ${ldrLevel} <span style="color: #999; font-size: 11px;">(Night)</span>`;
        }
        
        // **HIGHLIGHTING CHANGE:** Add a LIVE badge to the room name
        const roomNameDisplay = row.isRealTime ? 
                                `<strong>${row.room}</strong> <span class="live-badge">🔴 LIVE</span>` : 
                                `<strong>${row.room}</strong>`;
        
        tr.innerHTML = `
            <td class="checkbox-col">
                <input type="checkbox" class="row-checkbox" data-room="${row.room}">
            </td>
            <td>
                <span class="audio-icon">🔊</span>
                ${roomNameDisplay}
            </td>
            <td>${row.lastUpdate}</td>
            <td>
                <span class="level-badge ${pirClass === 'detected' ? '' : 'green'}">${row.pir}</span>
                <span class="status-badge ${pirClass}">${pirStatus}</span>
            </td>
            <td>
                <span class="level-badge ${ldrBadgeClass}">${row.ldr}</span>
                ${ldrInfo}
            </td>
            <td>${distanceDisplay}</td>
            <td>
                <span class="status-badge ${lightClass}">${row.lightStatus}</span>
            </td>
            <td>
                <span class="status-badge ${peopleClass}">${row.peoplePresent}</span>
            </td>
            <td class="time-text">⏰ ${row.updateTime}</td>
        `;
        
        tbody.appendChild(tr);
    });
}

// Sort table (UNCHANGED)
let sortDirection = 1;
function sortTable(columnIndex) {
    // ... (rest of sortTable function)
    filteredData.sort((a, b) => {
        if (a.room < b.room) return -1 * sortDirection;
        if (a.room > b.room) return 1 * sortDirection;
        return 0;
    });
    sortDirection *= -1;
    populateTable(filteredData);
}

// Select all checkboxes (UNCHANGED)
function toggleSelectAll() {
    const selectAll = document.getElementById('selectAll');
    const checkboxes = document.querySelectorAll('.row-checkbox');
    checkboxes.forEach(checkbox => {
        checkbox.checked = selectAll.checked;
    });
}

// Modal functions (UNCHANGED)
function openGroupModal() {
    document.getElementById('groupModal').classList.add('active');
    populateRoomList();
    populateGroupsList();
}

function closeGroupModal() {
    document.getElementById('groupModal').classList.remove('active');
}

function populateRoomList() {
    const roomList = document.getElementById('roomList');
    roomList.innerHTML = '';
    
    roomData.forEach(room => {
        const roomItem = document.createElement('div');
        roomItem.className = 'room-item';
        roomItem.innerHTML = `
            <span><strong>${room.room}</strong> (${room.type})</span>
            <button class="delete-btn" onclick="deleteRoom('${room.room}')">Delete</button>
        `;
        roomList.appendChild(roomItem);
    });
}

function addNewRoom() {
    const roomName = document.getElementById('newRoomName').value.trim();
    
    if (!roomName) {
        alert('Please enter a room name');
        return;
    }
    
    if (roomData.find(r => r.room.toLowerCase() === roomName.toLowerCase())) {
        alert('Room already exists!');
        return;
    }
    
    const type = roomName.toLowerCase().includes('lab') ? 'lab' : 'classroom';
    
    const newRoom = {
        room: roomName,
        type: type,
        isRealTime: false, // New rooms are dummy data by default
        lastUpdate: new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: '2-digit', year: 'numeric' }),
        pir: 0,
        ldr: 1,
        distance: 250,
        lightStatus: 'OFF',
        peoplePresent: 'NO',
        updateTime: new Date().toLocaleTimeString('en-US', { hour12: false })
    };
    
    roomData.push(newRoom);
    document.getElementById('newRoomName').value = '';
    populateRoomList();
    applyFilter();
    
    alert(`✓ ${roomName} added successfully!`);
}

function deleteRoom(roomName) {
    if (!confirm(`Are you sure you want to delete ${roomName}?`)) {
        return;
    }
    
    roomData = roomData.filter(r => r.room !== roomName);
    populateRoomList();
    applyFilter();
    
    alert(`✓ ${roomName} deleted successfully!`);
}

function createGroup() {
    const groupName = document.getElementById('groupName').value.trim();
    
    if (!groupName) {
        alert('Please enter a group name');
        return;
    }
    
    const selectedRooms = [];
    document.querySelectorAll('.row-checkbox:checked').forEach(cb => {
        selectedRooms.push(cb.dataset.room);
    });
    
    if (selectedRooms.length === 0) {
        alert('Please select at least one room');
        return;
    }
    
    groups.push({
        name: groupName,
        rooms: selectedRooms
    });
    
    document.getElementById('groupName').value = '';
    populateGroupsList();
    
    alert(`✓ Group "${groupName}" created with ${selectedRooms.length} rooms!`);
}

function populateGroupsList() {
    const groupsList = document.getElementById('groupsList');
    
    if (groups.length === 0) {
        groupsList.innerHTML = '<p style="color: #999; text-align: center; padding: 20px;">No groups created yet</p>';
        return;
    }
    
    groupsList.innerHTML = '';
    
    groups.forEach((group, index) => {
        const groupItem = document.createElement('div');
        groupItem.className = 'group-item';
        groupItem.innerHTML = `
            <div class="group-info">
                <div class="group-name">📁 ${group.name}</div>
                <div class="group-rooms">${group.rooms.join(', ')}</div>
            </div>
            <button class="delete-btn" onclick="deleteGroup(${index})">Delete</button>
        `;
        groupsList.appendChild(groupItem);
    });
}

function deleteGroup(index) {
    if (!confirm(`Delete group "${groups[index].name}"?`)) {
        return;
    }
    
    groups.splice(index, 1);
    populateGroupsList();
}

// Simulate real-time updates (MODIFIED TO SKIP LIVE ROOM)
function simulateRealTimeUpdate() {
    // Only update rooms that are NOT connected to ThingSpeak
    const dummyRooms = roomData.filter(r => !r.isRealTime);
    
    if (dummyRooms.length === 0) return;

    const randomIndex = Math.floor(Math.random() * dummyRooms.length);
    const roomToUpdate = dummyRooms[randomIndex];
    const isDay = isDayTime();

    // Find the original index to update the global roomData array
    const originalIndex = roomData.findIndex(r => r.room === roomToUpdate.room);
    
    roomData[originalIndex].pir = Math.random() > 0.6 ? 1 : 0;
    
    if (isDay) {
        // Simulate LDR value (1 for Bright, 0 for Dark)
        roomData[originalIndex].ldr = Math.random() > 0.2 ? 1 : 0;
    } else {
        roomData[originalIndex].ldr = Math.random() > 0.8 ? 1 : 0;
    }
    
    roomData[originalIndex].distance = generateDistance(roomData[originalIndex].pir);
    
    const logic = calculateLightStatus(
        roomData[originalIndex].pir, 
        roomData[originalIndex].ldr, 
        roomData[originalIndex].distance
    );
    
    roomData[originalIndex].lightStatus = logic.lightStatus;
    roomData[originalIndex].peoplePresent = logic.peoplePresent;
    roomData[originalIndex].updateTime = new Date().toLocaleTimeString('en-US', { hour12: false });
    
    applyFilter();
}

// Tab Switching Function (UNCHANGED)
function showTab(tabName) {
    // Update active tab
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    event.target.closest('.nav-tab').classList.add('active');
    
    // Show/hide views
    if (tabName === 'dashboard') {
        document.getElementById('dashboardView').style.display = 'block';
        document.getElementById('analyticsView').style.display = 'none';
        document.getElementById('controlBar').style.display = 'flex';
    } else if (tabName === 'analytics') {
        document.getElementById('dashboardView').style.display = 'none';
        document.getElementById('analyticsView').style.display = 'block';
        document.getElementById('controlBar').style.display = 'none';
        updateAnalytics(); // CRITICAL: Ensure analytics updates when the tab is switched to
    }
}

// Update Analytics Dashboard (UNCHANGED - it correctly uses 'roomData')
function updateAnalytics() {
    const currentData = roomData; // This array now contains the latest ThingSpeak data for Room 101
    
    // Overall Statistics
    const totalRooms = currentData.length;
    const lightsOn = currentData.filter(r => r.lightStatus === 'ON').length;
    const lightsOff = totalRooms - lightsOn;
    const occupied = currentData.filter(r => r.peoplePresent === 'YES').length;
    
    document.getElementById('totalRooms').textContent = totalRooms;
    document.getElementById('lightsOn').textContent = lightsOn;
    document.getElementById('lightsOff').textContent = lightsOff;
    document.getElementById('occupied').textContent = occupied;
    
    // Energy Efficiency
    const waste = currentData.filter(r => r.lightStatus === 'ON' && r.peoplePresent === 'NO').length;
    const efficient = currentData.filter(r => {
        if (r.peoplePresent === 'YES' && r.lightStatus === 'ON') return true;
        if (r.peoplePresent === 'NO' && r.lightStatus === 'OFF') return true;
        return false;
    }).length;
    const efficiencyRate = totalRooms > 0 ? Math.round((efficient / totalRooms) * 100) : 0;
    
    document.getElementById('energyWaste').textContent = waste;
    document.getElementById('efficient').textContent = efficient;
    document.getElementById('efficiencyRate').textContent = efficiencyRate + '%';
    
    // Motion Detection (using 'pir' property from your data)
    const motionDetected = currentData.filter(r => r.pir === 1).length;
    const motionClear = currentData.filter(r => r.pir === 0).length;
    
    document.getElementById('motionDetected').textContent = motionDetected;
    document.getElementById('motionClear').textContent = motionClear;
    
    // Light Sensor (using 'ldr' property from your data)
    // Note: The original LDR value in the array is now the LDR value from ThingSpeak for Room 101.
    const brightRooms = currentData.filter(r => r.ldr === 1).length;
    const darkRooms = currentData.filter(r => r.ldr === 0).length;
    
    document.getElementById('brightRooms').textContent = brightRooms;
    document.getElementById('darkRooms').textContent = darkRooms;
    
    // Room-wise Occupancy Cards (using 'room' property)
    const roomListHtml = currentData.map(roomItem => {
        const isOccupied = roomItem.peoplePresent === 'YES';
        const distanceText = roomItem.pir === 1 ? roomItem.distance + ' cm' : 'N/A';
        // Add live indicator for analytics cards as well
        const liveIndicator = roomItem.isRealTime ? ' <span class="live-indicator">🔴 LIVE</span>' : '';
        
        return `
            <div class="room-card ${isOccupied ? 'occupied' : 'empty'} ${roomItem.isRealTime ? 'real-time-card' : ''}">
                <div class="room-card-header">
                    <span class="room-name">${roomItem.room}${liveIndicator}</span>
                    <span class="room-status">${isOccupied ? '👥' : '🚫'}</span>
                </div>
                <div class="room-details">
                    <div>💡 Light: <strong>${roomItem.lightStatus}</strong></div>
                    <div>🎯 Motion: <strong>${roomItem.pir === 1 ? 'DETECTED' : 'CLEAR'}</strong></div>
                    <div>📏 Distance: <strong>${distanceText}</strong></div>
                    <div>⏰ ${roomItem.updateTime}</div>
                </div>
            </div>
        `;
    }).join('');
    
    document.getElementById('roomOccupancyList').innerHTML = roomListHtml || '<p>No data available</p>';
    
    // Top Active Rooms (sorted by distance - closer = more active)
    const activeRooms = currentData
        .filter(r => r.peoplePresent === 'YES')
        .sort((a, b) => {
            const distA = a.distance || 999;
            const distB = b.distance || 999;
            return distA - distB;
        })
        .slice(0, 5);
    
    const topRoomsHtml = activeRooms.map((roomItem, index) => {
        const distanceText = roomItem.pir === 1 ? roomItem.distance + ' cm' : 'N/A';
        const liveIndicator = roomItem.isRealTime ? ' (LIVE)' : '';

        return `
            <div class="top-room-item">
                <div>
                    <span class="top-room-badge">#${index + 1}</span>
                    <span class="top-room-name">${roomItem.room}${liveIndicator}</span>
                </div>
                <div class="top-room-stats">
                    <span>💡 ${roomItem.lightStatus}</span>
                    <span>📏 ${distanceText}</span>
                    <span>⏰ ${roomItem.updateTime}</span>
                </div>
            </div>
        `;
    }).join('');
    
    document.getElementById('topRoomsList').innerHTML = topRoomsHtml || '<p>No active rooms at the moment</p>';
    
    console.log('📊 Analytics updated.');
}

// Initialize (MODIFIED TO START THINGSPEAK FETCHING)
window.addEventListener('DOMContentLoaded', () => {
    roomData.forEach(room => {
        const logic = calculateLightStatus(room.pir, room.ldr, room.distance);
        room.lightStatus = logic.lightStatus;
        room.peoplePresent = logic.peoplePresent;
        if (!logic.showDistance) {
            room.distance = generateDistance(false);
        }
    });
    
    populateTable(roomData);
    
    console.log(`=== SMART CLASSROOM SYSTEM INITIALIZED ===`);
    console.log(`Current Time: ${getCurrentHour()}:00`);
    console.log(`Mode: ${isDayTime() ? 'DAY MODE' : 'NIGHT MODE'}`);
    console.log(`Total Rooms: ${roomData.length}`);
    console.log(`Real-Time Room: ${THINGSPEAK_CONFIG.realTimeRoom} (Updating every 15s)`);
    console.log(`==========================================`);
    
    // Start DUMMY data simulation every 3 seconds
    setInterval(simulateRealTimeUpdate, 3000);
    
    // Start THINGSPEAK data fetching at the specified interval (15s)
    setInterval(fetchThingSpeakData, THINGSPEAK_CONFIG.updateInterval);

    // Initial fetch to populate the live room immediately
    fetchThingSpeakData();
    
    // Auto-update analytics when on analytics tab (now called within applyFilter for better sync)
    // The existing interval for analytics will be removed as applyFilter/fetchThingSpeakData handles the updates.
});

// Close modal on outside click (UNCHANGED)
window.onclick = function(event) {
    const modal = document.getElementById('groupModal');
    if (event.target === modal) {
        closeGroupModal();
    }
}