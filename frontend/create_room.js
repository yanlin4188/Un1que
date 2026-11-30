/**
 * create_room.js - Party creation for organizer
 */

async function createParty() {
    console.log('=== createParty called ===');
    
    const nameInput = document.getElementById('organizerName');
    const organizerName = nameInput.value.trim();
    const messageDiv = document.getElementById('message');
    
    console.log('Organizer name:', organizerName);
    
    if (!organizerName) {
        messageDiv.innerHTML = '<span style="color: #d9534f;">❌ Please enter your name!</span>';
        return;
    }
    
    messageDiv.innerHTML = '<span style="color: #FF8C00;">⏳ Creating party...</span>';
    
    try {
        const payload = {
            title: "Costume Party",
            organizer_name: organizerName,
            location: "",
            starts_at: null
        };

        const backendUrl = window.BACKEND_URL || '';
        console.log('Backend URL:', backendUrl);
        const fetchUrl = backendUrl + '/api/parties';
        console.log('Fetching:', fetchUrl);
        console.log('Payload:', JSON.stringify(payload));
        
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
                body: JSON.stringify(payload),
                signal: controller.signal
            });
        } finally {
            clearTimeout(timeoutId);
        }

        console.log('Response received!');
        console.log('Response status:', response.status);
        console.log('Response ok:', response.ok);
        
        if (!response.ok) {
            console.error('Response not OK');
            const text = await response.text();
            console.error('Response text:', text);
            messageDiv.innerHTML = `<span style="color: #d9534f;">❌ Server error: ${response.status}</span>`;
            return;
        }
        
        const contentType = response.headers.get("content-type");
        console.log('Content-Type:', contentType);
        
        if (!contentType || !contentType.includes("application/json")) {
            console.error('Response is not JSON:', contentType);
            const text = await response.text();
            console.error('Response text:', text);
            messageDiv.innerHTML = '<span style="color: #d9534f;">❌ Server error - invalid response</span>';
            return;
        }
        
        const data = await response.json();
        console.log('Response data:', data);

        if (data.success && data.party && data.party.code) {
            const partyCode = data.party.code;
            console.log('✓ Party created! Code:', partyCode);
            
            // Redirect to success page with the code
            window.location.href = `party_created.html?code=${partyCode}`;
        } else {
            const errorMsg = data.message || 'Unknown error';
            messageDiv.innerHTML = `<span style="color: #d9534f;">❌ Error: ${errorMsg}</span>`;
            console.error('Failed:', errorMsg);
        }
    } catch (error) {
        console.error('=== EXCEPTION ===');
        console.error('Error name:', error.name);
        console.error('Error message:', error.message);
        console.error('Stack:', error.stack);
        
        let errorMsg = error.message;
        if (error.name === 'AbortError') {
            errorMsg = 'Request timeout (backend not responding)';
        }
        
        messageDiv.innerHTML = `<span style="color: #d9534f;">❌ Error: ${errorMsg}</span>`;
    }
}

window.addEventListener('load', () => {
    console.log('Create party page loaded');
});
