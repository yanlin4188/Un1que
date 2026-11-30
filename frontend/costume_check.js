/**
 * costume_check.js - Check costume for collisions
 */

let partyCheckInterval = null;

async function checkCostume() {
    console.log('=== checkCostume called ===');
    
    const costumeInput = document.getElementById('costume');
    const messageDiv = document.getElementById('message');
    const resultBox = document.getElementById('resultBox');
    const resultContent = document.getElementById('resultContent');
    
    const costumeDescription = costumeInput.value.trim();
    const partyCode = sessionStorage.getItem('partyCode');
    const attendeeId = sessionStorage.getItem('attendeeId');
    
    console.log('Costume:', costumeDescription);
    console.log('Party code:', partyCode);
    console.log('Attendee ID:', attendeeId);
    
    if (!costumeDescription) {
        messageDiv.innerHTML = '<span style="color: #d9534f;">❌ Please describe your costume!</span>';
        return;
    }
    
    if (!partyCode || !attendeeId) {
        messageDiv.innerHTML = '<span style="color: #d9534f;">❌ Party not found. Please join a party first.</span>';
        return;
    }
    
    messageDiv.innerHTML = '<span style="color: #FF8C00;">⏳ Checking for collisions...</span>';
    resultBox.classList.remove('show');
    
    try {
        const backendUrl = window.BACKEND_URL || '';
        const fetchUrl = backendUrl + '/api/parties/' + partyCode + '/attendees/' + attendeeId + '/costume';
        
        console.log('Fetching:', fetchUrl);
        console.log('Payload:', JSON.stringify({ description: costumeDescription }));
        
        // Add a timeout controller
        const controller = new AbortController();
        const timeoutId = setTimeout(() => {
            console.error('=== FETCH TIMEOUT (10s) ===');
            controller.abort();
        }, 10000);
        
        let response;
        try {
            response = await fetch(fetchUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ description: costumeDescription }),
                signal: controller.signal
            });
        } finally {
            clearTimeout(timeoutId);
        }

        console.log('Response received!');
        console.log('Response status:', response.status);
        
        if (!response.ok) {
            const text = await response.text();
            console.error('Response not OK:', text);
            messageDiv.innerHTML = '<span style="color: #d9534f;">❌ Error checking costume. Please try again.</span>';
            return;
        }
        
        const data = await response.json();
        console.log('Response data:', data);

        if (data.success && data.result) {
            const result = data.result;
            messageDiv.innerHTML = '<span style="color: #5cb85c;">✓ Costume saved!</span>';
            
            // Build result display
            let resultHTML = '';
            const level = result.level || 'unknown';
            
            if (level === 'clash') {
                resultHTML = `
                    <div class="collision-found clash">
                        <strong>🚨 CLASH DETECTED!</strong>
                        Someone else has the same costume!<br>
                        <strong>Matching keywords:</strong> ${result.shared_keywords?.join(', ') || 'N/A'}<br>
                        <strong>Costumes with clash:</strong> ${result.clash_count || 0}
                    </div>
                `;
            } else if (level === 'similar') {
                resultHTML = `
                    <div class="collision-found similar">
                        <strong>⚠️ SIMILAR COSTUME</strong>
                        Someone has a similar costume<br>
                        <strong>Matching keywords:</strong> ${result.shared_keywords?.join(', ') || 'N/A'}<br>
                        <strong>Similar costumes:</strong> ${result.similar_count || 0}
                    </div>
                `;
            } else {
                resultHTML = `
                    <div class="collision-found unique">
                        <strong>✓ UNIQUE!</strong>
                        Your costume is unique in this party!
                    </div>
                `;
            }
            
            resultContent.innerHTML = resultHTML;
            resultBox.classList.add('show');
        } else {
            const errorMsg = data.message || 'Unknown error';
            messageDiv.innerHTML = `<span style="color: #d9534f;">❌ Error: ${errorMsg}</span>`;
            console.error('Failed:', errorMsg);
        }
    } catch (error) {
        console.error('=== EXCEPTION ===');
        console.error('Error name:', error.name);
        console.error('Error message:', error.message);
        
        let errorMsg = error.message;
        if (error.name === 'AbortError') {
            errorMsg = 'Request timeout (backend not responding)';
        }
        
        messageDiv.innerHTML = `<span style="color: #d9534f;">❌ Error: ${errorMsg}</span>`;
    }
}

/**
 * Poll backend to check if party has been finished by organizer
 */
async function checkIfPartyFinished() {
    const partyCode = sessionStorage.getItem('partyCode');
    
    if (!partyCode) return;
    
    try {
        const backendUrl = window.BACKEND_URL || '';
        const fetchUrl = backendUrl + '/api/parties/' + partyCode;
        
        const response = await fetch(fetchUrl, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        if (response.status === 404) {
            // Party was deleted - show modal and stop polling
            console.log('Party finished by organizer');
            clearInterval(partyCheckInterval);
            showPartyFinishedModal();
        }
    } catch (error) {
        console.error('Error checking party status:', error);
    }
}

/**
 * Show modal that party has finished
 */
function showPartyFinishedModal() {
    const modal = document.getElementById('partyFinishedModal');
    if (modal) {
        modal.style.display = 'block';
    }
}

/**
 * Go back to home after party finished
 */
function goHome() {
    sessionStorage.clear();
    window.location.href = 'index.html';
}

window.addEventListener('load', () => {
    console.log('Costume check page loaded');
    
    // Verify we have party info
    const partyCode = sessionStorage.getItem('partyCode');
    const attendeeId = sessionStorage.getItem('attendeeId');
    const guestName = sessionStorage.getItem('guestName');
    
    if (!partyCode || !attendeeId) {
        alert('Party not found. Please join a party first.');
        window.location.href = 'join_room.html';
    }
    
    // Start polling to check if party is finished (every 2 seconds)
    partyCheckInterval = setInterval(checkIfPartyFinished, 2000);
});

// Stop polling when leaving the page
window.addEventListener('beforeunload', () => {
    if (partyCheckInterval) {
        clearInterval(partyCheckInterval);
    }
});
