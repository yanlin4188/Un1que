/**
 * join_room.js - Guest joins party
 */

async function joinParty() {
    console.log('=== joinParty called ===');
    
    const codeInput = document.getElementById('partyCode');
    const nameInput = document.getElementById('guestName');
    const messageDiv = document.getElementById('message');
    
    const partyCode = codeInput.value.trim();
    const guestName = nameInput.value.trim();
    
    console.log('Party code:', partyCode);
    console.log('Guest name:', guestName);
    
    if (!partyCode) {
        messageDiv.innerHTML = '<span style="color: #d9534f;">❌ Please enter a party code!</span>';
        return;
    }
    
    if (!guestName) {
        messageDiv.innerHTML = '<span style="color: #d9534f;">❌ Please enter your name!</span>';
        return;
    }
    
    messageDiv.innerHTML = '<span style="color: #FF8C00;">⏳ Joining party...</span>';
    
    try {
        const backendUrl = window.BACKEND_URL || '';
        const fetchUrl = backendUrl + '/api/parties/' + partyCode + '/join';
        
        console.log('Fetching:', fetchUrl);
        console.log('Payload:', JSON.stringify({ name: guestName }));
        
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
                body: JSON.stringify({ name: guestName }),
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
            messageDiv.innerHTML = `<span style="color: #d9534f;">❌ Party not found or already full!</span>`;
            return;
        }
        
        const data = await response.json();
        console.log('Response data:', data);

        if (data.success && data.attendee && data.attendee.id) {
            const attendeeId = data.attendee.id;
            console.log('✓ Joined party! Attendee ID:', attendeeId);
            
            // Store in sessionStorage for next page
            sessionStorage.setItem('partyCode', partyCode);
            sessionStorage.setItem('attendeeId', attendeeId);
            sessionStorage.setItem('guestName', guestName);
            
            // Redirect to costume check page
            window.location.href = 'costume_check.html';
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

window.addEventListener('load', () => {
    console.log('Join party page loaded');
});
