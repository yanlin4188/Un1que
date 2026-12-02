/**
 * create_room.js — organizer creates a party.
 *
 * Uses the shared request layer (Un1queApi). Load order on the page:
 *   config.js → api.js → create_room.js
 */

async function createParty() {
    const organizerName = document.getElementById('organizerName').value.trim();
    const messageDiv = document.getElementById('message');

    if (!organizerName) {
        messageDiv.innerHTML = '<span style="color: #d9534f;">❌ Please enter your name!</span>';
        return;
    }

    messageDiv.innerHTML = '<span style="color: #FF8C00;">⏳ Creating party...</span>';

    try {
        const data = await Un1queApi.post('/api/parties', {
            title: 'Costume Party',
            organizer_name: organizerName,
            location: '',
            starts_at: null,
        });

        if (data.party && data.party.code) {
            // Store party info in sessionStorage for the room page
            sessionStorage.setItem('partyCode', data.party.code);
            sessionStorage.setItem('finishCode', data.party.finish_code);
            sessionStorage.setItem('attendeeId', data.attendee.id);
            sessionStorage.setItem('organizerName', organizerName);
            
            // Go directly to room page
            window.location.href = `room.html`;
        } else {
            messageDiv.innerHTML = `<span style="color: #d9534f;">❌ Error: ${data.message || 'Unknown error'}</span>`;
        }
    } catch (error) {
        messageDiv.innerHTML = `<span style="color: #d9534f;">❌ Error: ${error.message}</span>`;
    }
}
