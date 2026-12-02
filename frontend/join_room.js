/**
 * join_room.js — guest joins an existing party.
 *
 * Uses the shared request layer (Un1queApi). Load order on the page:
 *   config.js → api.js → join_room.js
 */

async function joinParty() {
    const partyCode = document.getElementById('partyCode').value.trim();
    const guestName = document.getElementById('guestName').value.trim();
    const messageDiv = document.getElementById('message');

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
        const data = await Un1queApi.post(
            `/api/parties/${encodeURIComponent(partyCode)}/join`,
            { name: guestName }
        );

        if (data.attendee && data.attendee.id) {
            // Check if this is the organizer rejoining their own party
            const isOrganizer = data.party.organizer_name === guestName;
            
            // Pass the party context
            sessionStorage.setItem('partyCode', data.party.code);
            sessionStorage.setItem('attendeeId', data.attendee.id);
            
            if (isOrganizer) {
                // Organizer rejoining: go back to room page
                sessionStorage.setItem('organizerName', guestName);
                window.location.href = 'room.html';
            } else {
                // Guest joining: go to costume-check page
                sessionStorage.setItem('guestName', guestName);
                window.location.href = 'costume_check.html';
            }
        } else {
            messageDiv.innerHTML = `<span style="color: #d9534f;">❌ Error: ${data.message || 'Unknown error'}</span>`;
        }
    } catch (error) {
        const msg = error.status === 404
            ? 'Party not found — double-check the code.'
            : error.message;
        messageDiv.innerHTML = `<span style="color: #d9534f;">❌ ${msg}</span>`;
    }
}
